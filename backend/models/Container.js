const mongoose = require('mongoose');

const containerSchema = new mongoose.Schema({
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

  // Route with GeoJSON for 2dsphere queries
  route: {
    source: {
      name: { type: String, required: true },
      coordinates: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], required: true } // [lng, lat]
      }
    },
    destination: {
      name: { type: String, required: true },
      coordinates: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], required: true } // [lng, lat]
      }
    }
  },

  departureTime: { type: Date, required: true },
  arrivalTime: { type: Date },
  containerType: {
    type: String,
    enum: ['20ft', '40ft', '40ft-hc', 'reefer', 'open-top', 'flat-rack'],
    required: true
  },
  transportMode: {
    type: String,
    enum: ['road', 'rail', 'air', 'ship'],
    required: true
  },

  // Capacity
  totalCapacity: { type: Number, required: true }, // in units (maps to grid cells)
  availableSpace: { type: Number, required: true },
  maxWeight: { type: Number }, // in kg
  availableWeight: { type: Number },

  // Pricing
  basePrice: { type: Number, required: true }, // base price per unit
  pricePerUnit: { type: Number, required: true }, // current dynamic price
  currency: { type: String, default: 'INR' },

  // 10x10 Grid visualization (100 units)
  grid: {
    rows: { type: Number, default: 10 },
    cols: { type: Number, default: 10 },
    cells: {
      type: [[String]], // 2D array: 'available', 'locked', 'booked'
      default: function() {
        return Array(10).fill(null).map(() => Array(10).fill('available'));
      }
    }
  },

  // Metadata
  status: {
    type: String,
    enum: ['active', 'full', 'departed', 'cancelled'],
    default: 'active'
  },
  bookings: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Booking' }],

  description: { type: String },
  images: [String],
  tags: [String]
}, { timestamps: true });

// 2dsphere indexes for geo queries
containerSchema.index({ 'route.source.coordinates': '2dsphere' });
containerSchema.index({ 'route.destination.coordinates': '2dsphere' });

// Compound index for common queries
containerSchema.index({ status: 1, transportMode: 1, departureTime: 1 });
containerSchema.index({ provider: 1, status: 1 });

// Virtual: occupancy rate
containerSchema.virtual('occupancyRate').get(function() {
  if (this.totalCapacity === 0) return 0;
  return ((this.totalCapacity - this.availableSpace) / this.totalCapacity * 100).toFixed(1);
});

containerSchema.set('toJSON', { virtuals: true });
containerSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Container', containerSchema);
