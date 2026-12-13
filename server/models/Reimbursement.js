const mongoose = require('mongoose');

const reimbursementSchema = new mongoose.Schema(
  {
    employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    title: { type: String, required: true },
    category: {
      type: String,
      enum: ['Travel', 'Meals', 'Equipment', 'Medical', 'Internet', 'Other'],
      default: 'Travel',
    },
    amount: { type: Number, required: true },
    expenseDate: { type: Date, default: Date.now },
    receiptRef: { type: String, default: '' },
    notes: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Reimbursed', 'Rejected'],
      default: 'Pending',
    },
  },
  { timestamps: true, collection: 'reimbursements' }
);

module.exports = mongoose.model('Reimbursement', reimbursementSchema);
