const mongoose = require('mongoose');

const payrollSchema = new mongoose.Schema(
  {
    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true },
    periodLabel: { type: String, required: true },
    runDate: { type: Date, default: Date.now },
    totalEmployees: { type: Number, default: 0 },
    totalGross: { type: Number, default: 0 },
    totalDeductions: { type: Number, default: 0 },
    totalNetPay: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['Draft', 'Processing', 'Processed', 'Paid'],
      default: 'Draft',
    },
    processedBy: { type: String, default: 'System Admin' },
  },
  { timestamps: true, collection: 'payrolls' }
);

module.exports = mongoose.model('Payroll', payrollSchema);
