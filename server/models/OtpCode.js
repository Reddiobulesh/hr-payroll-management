const mongoose = require('mongoose');

const otpCodeSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    otpCode: { type: String, required: true },
    purpose: {
      type: String,
      enum: ['register', 'reset'],
      default: 'register',
    },
    role: {
      type: String,
      enum: ['Super Admin', 'HR Admin', 'Employee'],
      default: 'Employee',
    },
    name: { type: String, required: true, trim: true },
    phone: { type: String, default: '' },
    passwordHash: { type: String, default: '' },
    expiresAt: { type: Date, required: true },
    verified: { type: Boolean, default: false },
  },
  { timestamps: true, collection: 'otpCodes' }
);

module.exports = mongoose.model('OtpCode', otpCodeSchema);
