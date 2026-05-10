const mongoose = require('mongoose')

const requesterSchema = new mongoose.Schema({
  name: { type: String, default: '', trim: true },
  email: { type: String, default: '', trim: true, lowercase: true },
  university: { type: String, default: '', trim: true },
  requestedAt: { type: Date, default: Date.now },
}, { _id: false })

const institutionDomainReviewSchema = new mongoose.Schema({
  domain: { type: String, required: true, unique: true, trim: true, lowercase: true },
  sampleEmail: { type: String, default: '', trim: true, lowercase: true },
  claimedInstitutionName: { type: String, default: '', trim: true },
  requestCount: { type: Number, default: 1 },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  },
  source: { type: String, default: 'register' },
  requesters: { type: [requesterSchema], default: [] },
  adminNotes: { type: String, default: '' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
  reviewedAt: { type: Date, default: null },
}, { timestamps: true })

module.exports = mongoose.model('InstitutionDomainReview', institutionDomainReviewSchema)
