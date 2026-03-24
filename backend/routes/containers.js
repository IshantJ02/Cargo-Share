const express = require('express');
const { body, query, validationResult } = require('express-validator');
const Container = require('../models/Container');
const { auth, authorize, requireApprovedLSP } = require('../middleware/auth');
const { calculateDynamicPrice } = require('../utils/pricing');
const { scoreContainer, normalizeScores } = require('../utils/recommendation');

const router = express.Router();

// @route   GET /api/containers
// @desc    List containers with filters
router.get('/', async (req, res, next) => {
  try {
    const {
      transportMode, minPrice, maxPrice, status,
      source, destination, sortBy, page = 1, limit = 20
    } = req.query;

    const filter = { status: status || 'active' };

    if (transportMode) filter.transportMode = transportMode;
    if (minPrice || maxPrice) {
      filter.pricePerUnit = {};
      if (minPrice) filter.pricePerUnit.$gte = Number(minPrice);
      if (maxPrice) filter.pricePerUnit.$lte = Number(maxPrice);
    }
    if (source) filter['route.source.name'] = { $regex: source, $options: 'i' };
    if (destination) filter['route.destination.name'] = { $regex: destination, $options: 'i' };

    // Only show containers with available space
    filter.availableSpace = { $gt: 0 };

    let sortOption = { departureTime: 1 };
    if (sortBy === 'price') sortOption = { pricePerUnit: 1 };
    if (sortBy === 'space') sortOption = { availableSpace: -1 };
    if (sortBy === 'newest') sortOption = { createdAt: -1 };

    const skip = (Number(page) - 1) * Number(limit);

    const [containers, total] = await Promise.all([
      Container.find(filter)
        .populate('provider', 'name companyDetails rating verified verificationBadge')
        .sort(sortOption)
        .skip(skip)
        .limit(Number(limit)),
      Container.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        containers,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/containers/nearby
// @desc    Find containers near a location using 2dsphere
router.get('/nearby', async (req, res, next) => {
  try {
    const { lat, lng, radius = 100 } = req.query; // radius in km

    if (!lat || !lng) {
      return res.status(400).json({ success: false, error: { code: 'MISSING_COORDS', message: 'lat and lng are required.' } });
    }

    const containers = await Container.find({
      'route.source.coordinates': {
        $nearSphere: {
          $geometry: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
          $maxDistance: Number(radius) * 1000 // convert to meters
        }
      },
      status: 'active',
      availableSpace: { $gt: 0 }
    })
    .populate('provider', 'name companyDetails rating verified verificationBadge')
    .limit(50);

    res.json({ success: true, data: { containers } });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/containers/recommended
// @desc    AI-recommended containers with Haversine scoring
router.get('/recommended', async (req, res, next) => {
  try {
    const { lat, lng, weight, date } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ success: false, error: { code: 'MISSING_COORDS', message: 'lat and lng are required.' } });
    }

    let containers = await Container.find({
      status: 'active',
      availableSpace: { $gt: 0 }
    }).populate('provider', 'name companyDetails rating verified verificationBadge').lean();

    // Normalize price and time scores
    containers = normalizeScores(containers, date);

    // Score each container
    const scored = containers.map(c => {
      const scoring = scoreContainer(c, Number(lat), Number(lng), date);
      return { ...c, scoring };
    });

    // Sort by score, take top 5
    scored.sort((a, b) => b.scoring.score - a.scoring.score);
    const top5 = scored.slice(0, 5);

    res.json({ success: true, data: { recommendations: top5 } });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/containers/:id
// @desc    Get container detail with full grid
router.get('/:id', async (req, res, next) => {
  try {
    const container = await Container.findById(req.params.id)
      .populate('provider', 'name companyDetails rating verified verificationBadge phone email')
      .populate('bookings');

    if (!container) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Container not found.' } });
    }

    res.json({ success: true, data: { container } });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/containers
// @desc    LSP creates a container
router.post('/', [
  auth, authorize('lsp', 'admin'), requireApprovedLSP,
  body('route.source.name').notEmpty(),
  body('route.source.coordinates.coordinates').isArray({ min: 2, max: 2 }),
  body('route.destination.name').notEmpty(),
  body('route.destination.coordinates.coordinates').isArray({ min: 2, max: 2 }),
  body('departureTime').isISO8601(),
  body('containerType').isIn(['20ft', '40ft', '40ft-hc', 'reefer', 'open-top', 'flat-rack']),
  body('transportMode').isIn(['road', 'rail', 'air', 'ship']),
  body('totalCapacity').isInt({ min: 1, max: 100 }),
  body('basePrice').isFloat({ min: 0 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: errors.array().map(e => `${e.path}: ${e.msg}`).join(', ') } });
    }

    const data = req.body;
    data.provider = req.user._id;
    data.availableSpace = data.totalCapacity;
    data.pricePerUnit = data.basePrice;

    // Auto-generate 10×10 grid
    data.grid = {
      rows: 10,
      cols: 10,
      cells: Array(10).fill(null).map(() => Array(10).fill('available'))
    };

    // Mark cells beyond totalCapacity as 'unavailable' if capacity < 100
    if (data.totalCapacity < 100) {
      let count = 0;
      for (let r = 9; r >= 0; r--) {
        for (let c = 9; c >= 0; c--) {
          if (count >= (100 - data.totalCapacity)) break;
          data.grid.cells[r][c] = 'unavailable';
          count++;
        }
        if (count >= (100 - data.totalCapacity)) break;
      }
    }

    const container = await Container.create(data);
    await container.populate('provider', 'name companyDetails');

    res.status(201).json({ success: true, data: { container } });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/containers/:id
router.put('/:id', [auth, authorize('lsp', 'admin')], async (req, res, next) => {
  try {
    const container = await Container.findById(req.params.id);
    if (!container) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Container not found.' } });
    }

    // Only owner or admin can update
    if (container.provider.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Not authorized.' } });
    }

    const allowedUpdates = ['departureTime', 'arrivalTime', 'description', 'status', 'images', 'tags', 'maxWeight'];
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) container[field] = req.body[field];
    });

    await container.save();
    res.json({ success: true, data: { container } });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/containers/:id
router.delete('/:id', [auth, authorize('lsp', 'admin')], async (req, res, next) => {
  try {
    const container = await Container.findById(req.params.id);
    if (!container) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Container not found.' } });
    }

    if (container.provider.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Not authorized.' } });
    }

    container.status = 'cancelled';
    await container.save();

    res.json({ success: true, data: { message: 'Container cancelled.' } });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
