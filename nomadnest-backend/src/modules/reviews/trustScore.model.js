const mongoose = require('mongoose')

const trustScoreSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  totalScore: { type: Number, default: 0, min: 0, max: 100 },
  breakdown: {
    profileCompleteness: { type: Number, default: 0 },
    emailVerified: { type: Number, default: 0 },
    photoUploaded: { type: Number, default: 0 },
    linkedInLinked: { type: Number, default: 0 },
    reviewsReceived: { type: Number, default: 0 },
    tripsCompleted: { type: Number, default: 0 }
  },
  badge: {
    type: String,
    enum: ['newMember', 'buildingTrust', 'trustedTraveller', 'verifiedCompanion'],
    default: 'newMember'
  },
  lastUpdated: { type: Date, default: Date.now }
}, { timestamps: true })

module.exports = mongoose.model('TrustScore', trustScoreSchema)