const express = require('express');
const { body, validationResult } = require('express-validator');
const Booking = require('../models/Booking');
const Container = require('../models/Container');
const { auth, authorize } = require('../middleware/auth');
const { calculateDynamicPrice, calculateBookingCost } = require('../utils/pricing');
const { scheduleBackupRelease } = require('../utils/lockManager');

const router = express.Router();

// @route   POST /api/bookings
// @desc    Reserve space with 5-min lock (atomic, race-condition safe)
router.post('/', [
  auth, authorize('trader'),
  body('containerId').notEmpty().withMessage('Container ID is required'),
  body('bookedSpace').isInt({ min: 1, max: 100 }).withMessage('Booked space must be 1–100'),
  body('gridCells').isArray({ min: 1 }).withMessage('Grid cells selection is required')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: errors.array().map(e => e.msg).join(', ') } });
    }

    const { containerId, bookedSpace, gridCells, shipmentDetails } = req.body;

    // Atomic reservation — only succeeds if enough space
    const container = await Container.findOneAndUpdate(
      {
        _id: containerId,
        status: 'active',
        availableSpace: { $gte: bookedSpace }
      },
      {
        $inc: { availableSpace: -bookedSpace }
      },
      { new: true }
    );

    if (!container) {
      return res.status(409).json({
        success: false,
        error: { code: 'SPACE_UNAVAILABLE', message: 'Not enough space available. Another booking may have taken it.' }
      });
    }

    // Mark grid cells as locked
    for (const cell of gridCells) {
      if (container.grid.cells[cell.row] &&
          container.grid.cells[cell.row][cell.col] === 'available') {
        container.grid.cells[cell.row][cell.col] = 'locked';
      }
    }
    container.markModified('grid.cells');

    // Update dynamic price
    container.pricePerUnit = calculateDynamicPrice(
      container.basePrice,
      container.totalCapacity,
      container.availableSpace
    );
    await container.save();

    // Create booking with 5-min lock
    const lockDuration = 5 * 60 * 1000; // 5 minutes
    const amount = calculateBookingCost(container.pricePerUnit, bookedSpace);

    const booking = await Booking.create({
      trader: req.user._id,
      container: containerId,
      bookedSpace,
      gridCells,
      shipmentDetails,
      amount,
      pricePerUnit: container.pricePerUnit,
      status: 'locked',
      lockedUntil: new Date(Date.now() + lockDuration)
    });

    // Add booking to container
    container.bookings.push(booking._id);
    await container.save();

    // Schedule backup lock release
    scheduleBackupRelease(booking, lockDuration);

    // Emit real-time update via Socket.IO
    const io = req.app.get('io');
    if (io) {
      io.to(`container:${containerId}`).emit('container:updated', {
        containerId,
        availableSpace: container.availableSpace,
        grid: container.grid,
        pricePerUnit: container.pricePerUnit
      });
    }

    res.status(201).json({
      success: true,
      data: {
        booking,
        lockExpiresAt: booking.lockedUntil,
        message: `Space locked for 5 minutes. Complete payment to confirm.`
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/bookings
// @desc    Get user's bookings
router.get('/', auth, async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = {};

    // Traders see their own, LSPs see bookings for their containers
    if (req.user.role === 'trader') {
      filter.trader = req.user._id;
    } else if (req.user.role === 'lsp') {
      const containers = await Container.find({ provider: req.user._id }).select('_id');
      filter.container = { $in: containers.map(c => c._id) };
    }

    if (status) filter.status = status;

    const skip = (Number(page) - 1) * Number(limit);

    const [bookings, total] = await Promise.all([
      Booking.find(filter)
        .populate('container', 'route containerType transportMode departureTime pricePerUnit')
        .populate('trader', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Booking.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        bookings,
        pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) }
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/bookings/:id/confirm
// @desc    Confirm booking after payment
router.put('/:id/confirm', auth, async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Booking not found.' } });
    }

    if (booking.trader.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Not your booking.' } });
    }

    if (booking.status !== 'locked') {
      return res.status(400).json({ success: false, error: { code: 'INVALID_STATUS', message: `Cannot confirm booking with status: ${booking.status}` } });
    }

    // Check if lock expired
    if (booking.lockedUntil < new Date()) {
      return res.status(400).json({ success: false, error: { code: 'LOCK_EXPIRED', message: 'Booking lock has expired. Please rebook.' } });
    }

    // Mark as confirmed
    booking.status = 'confirmed';
    booking.paymentStatus = 'completed';
    booking.paymentId = req.body.paymentId;
    booking.razorpayPaymentId = req.body.razorpayPaymentId;
    booking.razorpaySignature = req.body.razorpaySignature;
    booking.lockedUntil = undefined;
    await booking.save();

    // Update grid cells from locked to booked
    const container = await Container.findById(booking.container);
    for (const cell of booking.gridCells) {
      if (container.grid.cells[cell.row]) {
        container.grid.cells[cell.row][cell.col] = 'booked';
      }
    }
    container.markModified('grid.cells');

    // Check if container is full
    if (container.availableSpace <= 0) {
      container.status = 'full';
    }
    await container.save();

    // Emit real-time update
    const io = req.app.get('io');
    if (io) {
      io.to(`container:${booking.container}`).emit('container:updated', {
        containerId: booking.container,
        availableSpace: container.availableSpace,
        grid: container.grid,
        pricePerUnit: container.pricePerUnit
      });
    }

    res.json({ success: true, data: { booking, message: 'Booking confirmed!' } });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/bookings/:id/cancel
// @desc    Cancel and release space (atomic)
router.put('/:id/cancel', auth, async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Booking not found.' } });
    }

    if (booking.trader.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Not authorized.' } });
    }

    if (['cancelled', 'expired'].includes(booking.status)) {
      return res.status(400).json({ success: false, error: { code: 'ALREADY_CANCELLED', message: 'Booking already cancelled/expired.' } });
    }

    // Atomic restore space
    const container = await Container.findOneAndUpdate(
      { _id: booking.container },
      { $inc: { availableSpace: booking.bookedSpace } },
      { new: true }
    );

    // Restore grid cells
    if (container) {
      for (const cell of booking.gridCells) {
        if (container.grid.cells[cell.row]) {
          container.grid.cells[cell.row][cell.col] = 'available';
        }
      }
      container.markModified('grid.cells');

      // Recalculate price
      container.pricePerUnit = calculateDynamicPrice(
        container.basePrice,
        container.totalCapacity,
        container.availableSpace
      );
      if (container.status === 'full') container.status = 'active';
      await container.save();

      // Emit real-time update
      const io = req.app.get('io');
      if (io) {
        io.to(`container:${booking.container}`).emit('container:updated', {
          containerId: booking.container,
          availableSpace: container.availableSpace,
          grid: container.grid,
          pricePerUnit: container.pricePerUnit
        });
      }
    }

    booking.status = 'cancelled';
    if (booking.paymentStatus === 'completed') {
      booking.paymentStatus = 'refunded';
    }
    await booking.save();

    res.json({ success: true, data: { booking, message: 'Booking cancelled, space released.' } });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
