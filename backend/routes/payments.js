const express = require('express');
const crypto = require('crypto');
const Booking = require('../models/Booking');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/payments/create-order
// @desc    Create Razorpay order for a booking
router.post('/create-order', [auth, authorize('trader')], async (req, res, next) => {
  try {
    const { bookingId } = req.body;

    const booking = await Booking.findById(bookingId).populate('container', 'route containerType');
    if (!booking) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Booking not found.' } });
    }

    if (booking.trader.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Not your booking.' } });
    }

    if (booking.status !== 'locked') {
      return res.status(400).json({ success: false, error: { code: 'INVALID_STATUS', message: 'Booking must be in locked state.' } });
    }

    // Check lock expiry
    if (booking.lockedUntil < new Date()) {
      return res.status(400).json({ success: false, error: { code: 'LOCK_EXPIRED', message: 'Lock expired. Please rebook.' } });
    }

    // Create Razorpay order (test mode — mock if no valid keys)
    let order;
    try {
      const Razorpay = require('razorpay');
      const razorpay = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET
      });

      order = await razorpay.orders.create({
        amount: Math.round(booking.amount * 100), // in paise
        currency: booking.currency || 'INR',
        receipt: `booking_${booking._id}`,
        notes: {
          bookingId: booking._id.toString(),
          traderId: req.user._id.toString()
        }
      });
    } catch (razorpayError) {
      // Fallback mock order for development
      order = {
        id: `order_mock_${Date.now()}`,
        amount: Math.round(booking.amount * 100),
        currency: 'INR',
        status: 'created'
      };
    }

    booking.razorpayOrderId = order.id;
    await booking.save();

    res.json({
      success: true,
      data: {
        order,
        booking: {
          id: booking._id,
          amount: booking.amount,
          lockExpiresAt: booking.lockedUntil
        },
        razorpayKeyId: process.env.RAZORPAY_KEY_ID
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/payments/verify
// @desc    Verify Razorpay payment signature
router.post('/verify', [auth], async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, bookingId } = req.body;

    // Verify signature
    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    const isValid = expectedSignature === razorpay_signature;

    if (!isValid) {
      // For mock mode, allow verification
      if (!razorpay_order_id.startsWith('order_mock_')) {
        return res.status(400).json({ success: false, error: { code: 'INVALID_SIGNATURE', message: 'Payment verification failed.' } });
      }
    }

    // Update booking
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Booking not found.' } });
    }

    booking.razorpayPaymentId = razorpay_payment_id;
    booking.razorpaySignature = razorpay_signature;
    booking.paymentStatus = 'completed';
    booking.status = 'confirmed';
    booking.lockedUntil = undefined;
    await booking.save();

    res.json({ success: true, data: { booking, message: 'Payment verified, booking confirmed!' } });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/payments/invoice/:bookingId
// @desc    Generate invoice data
router.get('/invoice/:bookingId', [auth], async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.bookingId)
      .populate('trader', 'name email phone')
      .populate({
        path: 'container',
        select: 'route containerType transportMode departureTime',
        populate: { path: 'provider', select: 'name companyDetails email' }
      });

    if (!booking) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Booking not found.' } });
    }

    // Only trader or provider can view
    const isTrader = booking.trader._id.toString() === req.user._id.toString();
    const isProvider = booking.container.provider._id.toString() === req.user._id.toString();
    if (!isTrader && !isProvider && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Not authorized.' } });
    }

    const invoice = {
      invoiceNumber: `INV-${booking._id.toString().slice(-8).toUpperCase()}`,
      date: booking.createdAt,
      trader: booking.trader,
      provider: booking.container.provider,
      container: {
        type: booking.container.containerType,
        route: booking.container.route,
        transport: booking.container.transportMode,
        departure: booking.container.departureTime
      },
      lineItems: [{
        description: `Cargo space (${booking.bookedSpace} units)`,
        quantity: booking.bookedSpace,
        unitPrice: booking.pricePerUnit,
        total: booking.amount
      }],
      subtotal: booking.amount,
      tax: Math.round(booking.amount * 0.18 * 100) / 100, // 18% GST
      total: Math.round(booking.amount * 1.18 * 100) / 100,
      paymentStatus: booking.paymentStatus,
      paymentId: booking.razorpayPaymentId
    };

    res.json({ success: true, data: { invoice } });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
