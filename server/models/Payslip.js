const mongoose = require('mongoose');

const payslipSchema = new mongoose.Schema(
  {
    payslipNumber: { type: String, default: '' },
    payrollId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payroll', required: true },
    employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    month: { type: Number, required: true },
    year: { type: Number, required: true },
    basicPay: { type: Number, required: true },
    hra: { type: Number, default: 0 },
    conveyanceAllowance: { type: Number, default: 0 },
    medicalAllowance: { type: Number, default: 0 },
    specialAllowance: { type: Number, default: 0 },
    allowances: { type: Number, default: 0 },
    overtimeHours: { type: Number, default: 0 },
    overtimePay: { type: Number, default: 0 },
    grossSalary: { type: Number, required: true },
    pfDeduction: { type: Number, default: 0 },
    taxDeduction: { type: Number, default: 0 },
    unpaidLeaveDays: { type: Number, default: 0 },
    leaveDeduction: { type: Number, default: 0 },
    otherDeductions: { type: Number, default: 0 },
    netSalary: { type: Number, required: true },
    paymentStatus: { type: String, enum: ['Pending', 'Paid'], default: 'Pending' },
    paidDate: { type: Date, default: null },
  },
  { timestamps: true, collection: 'payslips' }
);

module.exports = mongoose.model('Payslip', payslipSchema);
