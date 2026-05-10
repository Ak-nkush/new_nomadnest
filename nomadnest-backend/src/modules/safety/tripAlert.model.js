const mongoose = require('mongoose')

const tripAlertSchema = new mongoose.Schema({
  userId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User',  required: true },
  tripId:  { type: mongoose.Schema.Types.ObjectId, ref: 'Trip',  required: true },

  // Matches the docs spec: tripStart | tripEnd | overdueWarning.
  // Existing check-in alerts are `overdueWarning` (missed check-in deadline).
  // `tripStart` and `tripEnd` are reserved for future proactive notifications
  // sent when a trip's startDate / endDate is reached.
  alertType: {
    type: String,
    enum: ['tripStart', 'tripEnd', 'overdueWarning'],
    default: 'overdueWarning',
    required: true,
  },

  emergencyContactName:  { type: String, required: true },
  emergencyContactPhone: { type: String, required: true },
  emergencyContactEmail: { type: String, default: null },

  checkInTime: { type: Date, required: true },
  isCheckedIn: { type: Boolean, default: false },
  alertSent:   { type: Boolean, default: false },
}, { timestamps: true })

module.exports = mongoose.model('TripAlert', tripAlertSchema)