const mongoose = require('mongoose');

const salaryStructureSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    basicPercent: { type: Number, default: 45 },
    hraPercent: { type: Number, default: 20 },
    conveyanceAllowance: { type: Number, default: 2000 },
    medicalAllowance: { type: Number, default: 1500 },
    specialAllowancePercent: { type: Number, default: 25 },
    pfDeductionPercent: { type: Number, default: 12 },
    professionalTax: { type: Number, default: 200 },
    tdsPercent: { type: Number, default: 10 },
    description: { type: String, default: '' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  { timestamps: true, collection: 'salaryStructures' }
);

module.exports = mongoose.model('SalaryStructure', salaryStructureSchema);
