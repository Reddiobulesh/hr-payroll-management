const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
  {
    employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null },
    title: { type: String, required: true },
    category: {
      type: String,
      enum: ['Contract', 'ID Proof', 'Tax Form', 'Offer Letter', 'Policy', 'Payslip Archive'],
      default: 'Contract',
    },
    fileName: { type: String, required: true },
    fileSize: { type: String, default: '240 KB' },
    mimeType: { type: String, default: 'text/plain' },
    fileContent: { type: String, default: '' },
    dataUrl: { type: String, default: '' },
    uploadedBy: { type: String, default: 'HR Admin' },
    expiryDate: { type: Date, default: null },
    status: {
      type: String,
      enum: ['Verified', 'Pending', 'Expired'],
      default: 'Verified',
    },
  },
  { timestamps: true, collection: 'documents' }
);

module.exports = mongoose.model('Document', documentSchema);
