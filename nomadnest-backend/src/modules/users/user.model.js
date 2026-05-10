const mongoose = require('mongoose')

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, minlength: 60 },

  phone: { type: String, default: '' },
  photo: { type: String, default: null },
  gender: { type: String, enum: ['male', 'female'], default: null },
  bio: { type: String, maxlength: 300, default: '' },
  course: { type: String, default: '' },
  yearOfStudy: { type: String, default: '' },
  university: { type: String, default: '' },
  linkedIn: {
    type: String,
    default: null,
    validate: {
      validator: function (v) {
        if (!v) return true // null/empty is allowed
        return /^https:\/\/(www\.)?linkedin\.com\/(in|pub)\/[a-zA-Z0-9\-_%]{3,100}\/?$/.test(v)
      },
      message: 'LinkedIn URL must be a valid linkedin.com/in/ or linkedin.com/pub/ profile URL'
    }
  },
  blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  blockedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

  emergencyContact: {
    name: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    relation: { type: String, default: '' }
  },

  tripVisibility: {
    type: String,
    enum: ['public', 'connectionsOnly', 'private'],
    default: 'public',
  },

  verificationLevel: {
    type: String,
    enum: ['unverified', 'emailVerified', 'idVerified', 'fullyVerified'],
    default: 'unverified'
  },
  studentIdUrl: { type: String, default: null },
  studentIdStatus: {
    type: String,
    enum: ['notUploaded', 'pending', 'approved', 'rejected'],
    default: 'notUploaded'
  },
  studentIdSubmissionType: {
    type: String,
    enum: ['initial', 'reverification'],
    default: 'initial'
  },
  verificationRequestedAt: { type: Date, default: null },
  lastVerificationApprovedAt: { type: Date, default: null },

  preferences: {
    budget: { type: String, enum: ['budget', 'moderate', 'comfort', 'luxury'], default: 'moderate' },
    travelStyle: { type: String, enum: ['adventure', 'leisure', 'cultural', 'backpacking'], default: 'leisure' },
    accommodation: {
      type: String,
      enum: ['hostel', 'guesthouse', 'hotel', 'airbnb', 'dormitory', 'couchsurfing', 'anything', 'anyting'],
      default: 'anything'
    },
    personality: { type: String, enum: ['introvert', 'extrovert', 'ambivert'], default: 'ambivert' },
    interests: { type: [String], default: [] },
    languages: { type: [String], default: [] },
    genderPreference: { type: String, enum: ['any', 'male', 'female'], default: 'any' }
  },

  isBanned: { type: Boolean, default: false },
  banReason: { type: String, default: null },
  isProfileComplete: { type: Boolean, default: false },
  twoFactorEnabled: { type: Boolean, default: false },
  notificationSettings: {
    tripStartEmail: { type: Boolean, default: true },
    tripEndEmail: { type: Boolean, default: true },
    overdueEmail: { type: Boolean, default: true },
    tripStartSMS: { type: Boolean, default: false },
    tripEndSMS: { type: Boolean, default: false },
    overdueSMS: { type: Boolean, default: true },
    connectionRequests: { type: Boolean, default: true },
    newMessages: { type: Boolean, default: true },
    reviewReminders: { type: Boolean, default: true },
    platformUpdates: { type: Boolean, default: false },
    sms: {
      newMatch: { type: Boolean, default: false },
      newConnectionRequest: { type: Boolean, default: false },
      newMessage: { type: Boolean, default: false },
      tripMergeRequest: { type: Boolean, default: false }
    }
  },

  verificationExpiresAt: { type: Date, default: null }

}, { timestamps: true })

module.exports = mongoose.model('User', userSchema)
