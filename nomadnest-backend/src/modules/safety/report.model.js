const mongoose = require('mongoose')

const reportSchema = new mongoose.Schema({
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  reportedUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  reason: {
    type: String,
    enum: ['harassment', 'fake profile', 'inappropriate content', 'spam', 'other'],
    required: true
  },
  description: { type: String, maxlength: 1000, default: '' },
  status: {
    type: String,
    enum: ['pending', 'underReview', 'reviewed', 'resolved', 'dismissed'],
    default: 'pending'
  },
  actionTaken: {
    type: String,
    enum: ['warned', 'suspended', 'banned', 'reviewRemoved', 'noAction'],
    default: null,
  },
  adminNote: { type: String, default: null }
}, { timestamps: true })

module.exports = mongoose.model('Report', reportSchema)
