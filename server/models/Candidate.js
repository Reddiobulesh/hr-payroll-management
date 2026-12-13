const mongoose = require('mongoose');

const candidateSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, default: '' },
    position: { type: String, required: true },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
    experienceYears: { type: Number, default: 0 },
    expectedSalary: { type: Number, default: 0 },
    source: {
      type: String,
      enum: ['LinkedIn', 'Referral', 'Job Portal', 'Direct'],
      default: 'LinkedIn',
    },
    stage: {
      type: String,
      enum: ['Applied', 'Screening', 'Interview', 'Offer', 'Hired', 'Rejected'],
      default: 'Applied',
    },
    interviewDate: { type: Date, default: null },
    rating: { type: Number, min: 1, max: 5, default: 4 },
    avatarUrl: { type: String, default: '' },
    notes: { type: String, default: '' },
  },
  { timestamps: true, collection: 'candidates' }
);

module.exports = mongoose.model('Candidate', candidateSchema);
