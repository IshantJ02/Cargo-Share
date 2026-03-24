const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  trader: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  container: { type: mongoose.Schema.Types.ObjectId, ref: 'Container', required: true },

  // Space reservation
  bookedSpace: { type: Number, required: true, min: 1 },
  gridCells: [{ row: Number, col: Number }], // which grid cells are occupied

  // Shipment details
  shipmentDetails: {
    description: { type: String },
    weight: { type: Number },
    volume: { type: Number },
    hsCode: { type: String },
    specialInstructions: { type: String },
    pickupAddress: { type: String },
    deliveryAddress: { type: String }
  },

  // Pricing
  amount: { type: Number, required: true },
  pricePerUnit: { type: Number }, // price locked at booking time
  currency: { type: String, default: 'INR' },

  // Payment
  paymentStatus: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'refunded'],
    default: 'pending'
  },
  paymentId: { type: String },
  razorpayOrderId: { type: String },
  razorpayPaymentId: { type: String },
  razorpaySignature: { type: String },

  // Booking lock
  status: {
    type: String,
    enum: ['locked', 'confirmed', 'cancelled', 'expired', 'completed'],
    default: 'locked'
  },
  lockedUntil: { type: Date },

  // Tracking
  trackingNumber: { type: String },
  estimatedDelivery: { type: Date },

  invoiceUrl: { type: String },
  notes: { type: String }
}, { timestamps: true });

// Index for lock expiry cron job
bookingSchema.index({ status: 1, lockedUntil: 1 });
bookingSchema.index({ trader: 1, status: 1 });
bookingSchema.index({ container: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
