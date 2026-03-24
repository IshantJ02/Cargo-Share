const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6 },
  role: { type: String, enum: ['trader', 'lsp', 'admin'], required: true },
  status: { type: String, enum: ['active', 'pending', 'rejected', 'suspended'], default: 'active' },
  phone: { type: String, trim: true },
  avatar: { type: String },

  // LSP-specific fields
  companyDetails: {
    companyName: { type: String },
    registrationNumber: { type: String },
    address: { type: String },
    website: { type: String },
    description: { type: String }
  },
  transportModes: [{ type: String, enum: ['road', 'rail', 'air', 'ship'] }],
  fleetDetails: {
    totalVehicles: { type: Number },
    totalContainers: { type: Number },
    operatingRegions: [String]
  },
  documents: [{
    name: { type: String },
    url: { type: String },
    uploadedAt: { type: Date, default: Date.now }
  }],

  // Ratings & verification
  rating: { type: Number, default: 0, min: 0, max: 5 },
  totalRatings: { type: Number, default: 0 },
  verified: { type: Boolean, default: false },
  verificationBadge: { type: String, enum: ['none', 'bronze', 'silver', 'gold'], default: 'none' },

  // OTP
  otp: { type: String },
  otpExpiry: { type: Date },
  emailVerified: { type: Boolean, default: false },

  lastLogin: { type: Date }
}, { timestamps: true });

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Auto-set status for LSP to pending
userSchema.pre('save', function(next) {
  if (this.isNew && this.role === 'lsp') {
    this.status = 'pending';
  }
  next();
});

userSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.password;
  delete obj.otp;
  delete obj.otpExpiry;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
