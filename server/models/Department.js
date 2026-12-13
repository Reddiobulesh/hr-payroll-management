const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    headName: { type: String, default: '' },
    headEmployeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null },
    budget: { type: Number, default: 0 },
    location: { type: String, default: 'HQ - Floor 1' },
    description: { type: String, default: '' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  { timestamps: true, collection: 'departments' }
);

module.exports = mongoose.model('Department', departmentSchema);
