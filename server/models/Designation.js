const mongoose = require('mongoose');

const designationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
    level: {
      type: String,
      enum: ['Junior', 'Mid', 'Senior', 'Lead', 'Manager', 'Executive'],
      default: 'Mid',
    },
    minSalary: { type: Number, default: 400000 },
    maxSalary: { type: Number, default: 1200000 },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  { timestamps: true, collection: 'designations' }
);

module.exports = mongoose.model('Designation', designationSchema);
