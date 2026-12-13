const mongoose = require('mongoose');

const performanceReviewSchema = new mongoose.Schema(
  {
    employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    reviewerName: { type: String, required: true },
    cycle: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    kpiScore: { type: Number, default: 85, min: 0, max: 100 },
    goalsAchieved: { type: String, default: '' },
    strengths: { type: String, default: '' },
    improvements: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Draft', 'Submitted', 'Acknowledged'],
      default: 'Submitted',
    },
  },
  { timestamps: true, collection: 'performanceReviews' }
);

module.exports = mongoose.model('PerformanceReview', performanceReviewSchema);
