const mongoose = require('mongoose');

const holidaySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
    type: {
      type: String,
      enum: ['National', 'Company', 'Regional', 'Optional'],
      default: 'National',
    },
    location: { type: String, default: 'All Locations' },
    description: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Active', 'Inactive'],
      default: 'Active',
    },
  },
  { timestamps: true, collection: 'holidays' }
);

module.exports = mongoose.model('Holiday', holidaySchema);
