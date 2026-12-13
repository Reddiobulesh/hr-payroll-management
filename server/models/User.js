const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: '' },
    bio: { type: String, default: '' },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['Super Admin', 'HR Admin', 'Employee'],
      default: 'Employee',
    },
    employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null },
    isEmailVerified: { type: Boolean, default: true },
    status: { type: String, enum: ['Active', 'Inactive', 'Suspended'], default: 'Active' },
    lastLogin: { type: Date, default: null },
    lastLogout: { type: Date, default: null },
    lastLoginSelfie: { type: String, default: '' },
  },
  { timestamps: true, collection: 'users' }
);

module.exports = mongoose.model('User', userSchema);
