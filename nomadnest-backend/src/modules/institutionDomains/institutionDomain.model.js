const mongoose = require('mongoose')

const institutionDomainSchema = new mongoose.Schema({
  domain: { type: String, required: true, unique: true, trim: true, lowercase: true },
  institutionName: { type: String, required: true, trim: true },
  status: {
    type: String,
    enum: ['approved', 'rejected'],
    default: 'approved',
  },
  notes: { type: String, default: '' },
  source: { type: String, default: 'manual' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
  reviewedAt: { type: Date, default: null },
}, { timestamps: true })

module.exports = mongoose.model('InstitutionDomain', institutionDomainSchema)
