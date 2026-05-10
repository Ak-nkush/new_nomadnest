const mongoose = require('mongoose')

const reviewSchema = new mongoose.Schema({
  tripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true },
  reviewerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  revieweeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  reliability: { type: Number, required: true, min: 1, max: 5 },
  communication: { type: Number, required: true, min: 1, max: 5 },
  safety: { type: Number, required: true, min: 1, max: 5 },
  friendliness: { type: Number, required: true, min: 1, max: 5 },
  overallRating: { type: Number, required: true, min: 1, max: 5 },
  text: { type: String, required: true, minlength: 50, maxlength: 500 },
  response: { type: String, maxlength: 500, default: null },
  isVisible: { type: Boolean, default: false },
  isReported: { type: Boolean, default: false }
}, { timestamps: true })

module.exports = mongoose.model('Review', reviewSchema)