const express = require('express');
const User = require('../models/User');
const Container = require('../models/Container');
const Booking = require('../models/Booking');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// All admin routes require admin role
router.use(auth, authorize('admin'));

// @route   GET /api/admin/lsp-applications
// @desc    Get pending LSP applications
router.get('/lsp-applications', async (req, res, next) => {
  try {
    const { status = 'pending', page = 1, limit = 20 } = req.query;

    const filter = { role: 'lsp' };
    if (status !== 'all') filter.status = status;

    const skip = (Number(page) - 1) * Number(limit);

    const [applications, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      User.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        applications,
        pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) }
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/admin/lsp/:id/approve
router.put('/lsp/:id/approve', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.role !== 'lsp') {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'LSP not found.' } });
    }

    user.status = 'active';
    user.verified = true;
    user.verificationBadge = 'bronze';
    await user.save();

    res.json({ success: true, data: { user, message: 'LSP approved.' } });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/admin/lsp/:id/reject
router.put('/lsp/:id/reject', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.role !== 'lsp') {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'LSP not found.' } });
    }

    user.status = 'rejected';
    await user.save();

    res.json({ success: true, data: { user, message: 'LSP rejected.' } });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/admin/analytics
// @desc    Platform-wide analytics
router.get('/analytics', async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalTraders,
      totalLSPs,
      pendingLSPs,
      totalContainers,
      activeContainers,
      totalBookings,
      confirmedBookings,
      revenueResult
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'trader' }),
      User.countDocuments({ role: 'lsp' }),
      User.countDocuments({ role: 'lsp', status: 'pending' }),
      Container.countDocuments(),
      Container.countDocuments({ status: 'active' }),
      Booking.countDocuments(),
      Booking.countDocuments({ status: 'confirmed' }),
      Booking.aggregate([
        { $match: { paymentStatus: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ])
    ]);

    // Revenue by month (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyRevenue = await Booking.aggregate([
      { $match: { paymentStatus: 'completed', createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          revenue: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Top routes
    const topRoutes = await Booking.aggregate([
      { $match: { status: 'confirmed' } },
      { $lookup: { from: 'containers', localField: 'container', foreignField: '_id', as: 'containerData' } },
      { $unwind: '$containerData' },
      {
        $group: {
          _id: {
            source: '$containerData.route.source.name',
            destination: '$containerData.route.destination.name'
          },
          bookings: { $sum: 1 },
          revenue: { $sum: '$amount' }
        }
      },
      { $sort: { bookings: -1 } },
      { $limit: 5 }
    ]);

    res.json({
      success: true,
      data: {
        users: { total: totalUsers, traders: totalTraders, lsps: totalLSPs, pendingLSPs },
        containers: { total: totalContainers, active: activeContainers },
        bookings: { total: totalBookings, confirmed: confirmedBookings },
        revenue: {
          total: revenueResult[0]?.total || 0,
          monthly: monthlyRevenue
        },
        topRoutes
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/admin/users
router.get('/users', async (req, res, next) => {
  try {
    const { role, status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (status) filter.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      User.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: { users, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
