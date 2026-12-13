const mongoose = require('mongoose');

const workUpdateSchema = new mongoose.Schema(
  {
    employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    date: { type: Date, default: Date.now },
    title: { type: String, required: true, trim: true },
    tasksCompleted: { type: String, required: true },
    blockers: { type: String, default: 'None' },
    hoursSpent: { type: Number, default: 8 },
    progressPercent: { type: Number, default: 100, min: 0, max: 100 },
    status: {
      type: String,
      enum: ['In Progress', 'Submitted', 'Reviewed'],
      default: 'Submitted',
    },
    reviewedBy: { type: String, default: '' },
  },
  { timestamps: true, collection: 'workUpdates' }
);

module.exports = mongoose.model('WorkUpdate', workUpdateSchema);
