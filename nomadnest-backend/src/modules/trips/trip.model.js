const mongoose = require('mongoose')

const tripSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  origin: { type: String, required: true, trim: true },
  destination: { type: String, required: true, trim: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  purpose: {
    type: String,
    enum: ['internship', 'fieldVisit', 'fellowship', 'homeVisit', 'casualTrip', 'studyExchange', 'gapYear'],
    required: true
  },
  modeOfTravel: {
    type: String,
    enum: ['flight', 'train', 'bus', 'car', 'bike', 'mixed'],
    default: 'mixed'
  },
  description: { type: String, default: '' },
  checkpoints: { type: [String], default: [] },
  groupSize: { type: Number, default: 1, min: 1, max: 8 },
  groupMembers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  merged: { type: Boolean, default: false },
  visibility: {
    type: String,
    enum: ['public', 'connectionsOnly', 'private'],
    default: 'public'
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'cancelled'],
    default: 'active'
  },
  alertsEnabled: { type: Boolean, default: true },
  tripStartAlertSent: { type: Boolean, default: false },
  tripEndAlertSent: { type: Boolean, default: false }
}, { timestamps: true })

module.exports = mongoose.model('Trip', tripSchema)
