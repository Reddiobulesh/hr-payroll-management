const mongoose = require('mongoose');

const emailLogSchema = new mongoose.Schema(
  {
    to: { type: [String], required: true },
    subject: { type: String, required: true },
    category: {
      type: String,
      enum: ['OTP', 'Leave Request', 'Leave Decision', 'Salary Credited', 'Announcement', 'Work Update'],
      default: 'Announcement',
    },
    text: { type: String, required: true },
    html: { type: String, default: '' },
    deliveryMode: { type: String, enum: ['SMTP', 'Local Stream'], default: 'Local Stream' },
    status: { type: String, enum: ['Sent', 'Failed'], default: 'Sent' },
    errorMessage: { type: String, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, collection: 'emailLogs' }
);

module.exports = mongoose.model('EmailLog', emailLogSchema);
