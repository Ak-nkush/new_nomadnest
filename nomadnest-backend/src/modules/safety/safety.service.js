const Report = require('./report.model')
const TripAlert = require('./tripAlert.model')
const User = require('../users/user.model')
const Trip = require('../trips/trip.model')
const { sendUrgentEmergencyEmail } = require('../../utils/emailService')

const BASIC_USER_FIELDS = 'name photo university verificationLevel email'

const normalizeReason = (reason) => {
  const map = {
    harassment: 'harassment',
    fakeProfile: 'fake profile',
    'fake profile': 'fake profile',
    inappropriateContent: 'inappropriate content',
    'inappropriate content': 'inappropriate content',
    spam: 'spam',
    other: 'other',
  }

  return map[reason] || reason
}

const blockUser = async (blockerId, blockedId) => {
  if (blockerId.toString() === blockedId.toString()) {
    throw Object.assign(new Error('You cannot block yourself'), { statusCode: 400 })
  }

  const [blocker, blockedUser] = await Promise.all([
    User.findById(blockerId).select('blockedUsers'),
    User.findById(blockedId).select(BASIC_USER_FIELDS),
  ])

  if (!blocker || !blockedUser) {
    throw Object.assign(new Error('User not found'), { statusCode: 404 })
  }

  const alreadyBlocked = blocker.blockedUsers?.some((id) => id.toString() === blockedId.toString())
  if (alreadyBlocked) {
    throw Object.assign(new Error('User already blocked'), { statusCode: 400 })
  }

  await Promise.all([
    User.updateOne({ _id: blockerId }, { $addToSet: { blockedUsers: blockedId } }),
    User.updateOne({ _id: blockedId }, { $addToSet: { blockedBy: blockerId } }),
  ])

  return blockedUser
}

const unblockUser = async (blockerId, blockedId) => {
  const blocker = await User.findById(blockerId).select('blockedUsers')
  if (!blocker) throw Object.assign(new Error('User not found'), { statusCode: 404 })

  const isBlocked = blocker.blockedUsers?.some((id) => id.toString() === blockedId.toString())
  if (!isBlocked) throw Object.assign(new Error('Block not found'), { statusCode: 404 })

  await Promise.all([
    User.updateOne({ _id: blockerId }, { $pull: { blockedUsers: blockedId } }),
    User.updateOne({ _id: blockedId }, { $pull: { blockedBy: blockerId } }),
  ])

  return { message: 'User unblocked successfully' }
}

const getBlockedUsers = async (userId) => {
  const user = await User.findById(userId)
    .populate('blockedUsers', BASIC_USER_FIELDS)
    .select('blockedUsers')

  if (!user) throw Object.assign(new Error('User not found'), { statusCode: 404 })
  return user.blockedUsers || []
}

const reportUser = async (reporterId, { reportedUserId, reason, description }) => {
  if (!reportedUserId) {
    throw Object.assign(new Error('reportedUserId is required'), { statusCode: 400 })
  }

  if (reporterId.toString() === reportedUserId.toString()) {
    throw Object.assign(new Error('You cannot report yourself'), { statusCode: 400 })
  }

  const normalizedReason = normalizeReason(reason)
  const allowedReasons = ['harassment', 'fake profile', 'inappropriate content', 'spam', 'other']
  if (!allowedReasons.includes(normalizedReason)) {
    throw Object.assign(new Error('Invalid report reason'), { statusCode: 400 })
  }

  const reportedUser = await User.findById(reportedUserId).select(BASIC_USER_FIELDS)
  if (!reportedUser) throw Object.assign(new Error('Reported user not found'), { statusCode: 404 })

  const report = await Report.create({
    reportedBy: reporterId,
    reportedUser: reportedUserId,
    reason: normalizedReason,
    description: description || '',
  })

  console.log('[ADMIN][SAFETY] New report filed', {
    reportId: report._id.toString(),
    reportedBy: reporterId.toString(),
    reportedUser: reportedUserId.toString(),
    reason: normalizedReason,
  })

  return report
}

const getMyReports = async (userId) => {
  const reports = await Report.find({ reportedBy: userId })
    .populate('reportedUser', 'name photo email university verificationLevel')
    .sort({ createdAt: -1 })

  return reports.map((report) => {
    const obj = report.toObject()
    return {
      ...obj,
      reporterId: obj.reportedBy,
      reportedUserId: obj.reportedUser,
    }
  })
}

const buildOverdueAlertPayload = (user, trip) => ({
  emergencyContactName: user.emergencyContact?.name?.trim(),
  emergencyContactPhone: user.emergencyContact?.phone?.trim(),
  emergencyContactEmail: user.emergencyContact?.email?.trim() || null,
  checkInTime: new Date(new Date(trip.endDate).getTime() + 24 * 60 * 60 * 1000),
})

const syncTripAlertsForTrip = async (userId, tripInput) => {
  const trip = tripInput?._id ? tripInput : await Trip.findById(tripInput)
  if (!trip) return null

  const user = await User.findById(userId).select('emergencyContact')
  if (!user) return null

  const payload = buildOverdueAlertPayload(user, trip)
  const shouldHaveAlert = Boolean(
    trip.alertsEnabled &&
    trip.status === 'active' &&
    payload.emergencyContactName &&
    payload.emergencyContactPhone
  )

  const existing = await TripAlert.findOne({ userId, tripId: trip._id, alertType: 'overdueWarning' })

  if (!shouldHaveAlert) {
    if (existing) await existing.deleteOne()
    return null
  }

  if (existing) {
    existing.emergencyContactName = payload.emergencyContactName
    existing.emergencyContactPhone = payload.emergencyContactPhone
    existing.emergencyContactEmail = payload.emergencyContactEmail
    existing.checkInTime = payload.checkInTime
    existing.isCheckedIn = false
    existing.alertSent = false
    await existing.save()
    return existing
  }

  return TripAlert.create({
    userId,
    tripId: trip._id,
    alertType: 'overdueWarning',
    emergencyContactName: payload.emergencyContactName,
    emergencyContactPhone: payload.emergencyContactPhone,
    emergencyContactEmail: payload.emergencyContactEmail,
    checkInTime: payload.checkInTime,
  })
}

const deleteAlertsForTrip = async (tripId) => {
  await TripAlert.deleteMany({ tripId })
}

const createTripAlert = async (userId, { tripId, emergencyContactName, emergencyContactPhone, emergencyContactEmail, checkInTime }) => {
  const existing = await TripAlert.findOne({ userId, tripId, alertType: 'overdueWarning' })
  if (existing) {
    existing.emergencyContactName  = emergencyContactName
    existing.emergencyContactPhone = emergencyContactPhone
    existing.emergencyContactEmail = emergencyContactEmail || null
    existing.checkInTime           = new Date(checkInTime)
    existing.isCheckedIn           = false
    existing.alertSent             = false
    await existing.save()
    return existing
  }

  const alert = await TripAlert.create({
    userId,
    tripId,
    alertType: 'overdueWarning',
    emergencyContactName,
    emergencyContactPhone,
    emergencyContactEmail: emergencyContactEmail || null,
    checkInTime: new Date(checkInTime),
  })

  return alert
}

const checkIn = async (userId, alertId) => {
  const alert = await TripAlert.findOne({ _id: alertId, userId })
  if (!alert) throw Object.assign(new Error('Trip alert not found'), { statusCode: 404 })

  alert.isCheckedIn = true
  await alert.save()
  return { message: 'Check-in successful. Your emergency contact will not be notified.' }
}

const getMyAlerts = async (userId) => {
  const alerts = await TripAlert.find({ userId })
    .populate('tripId', 'destination startDate endDate')
    .sort({ checkInTime: 1 })
  return alerts
}

const triggerUrgentEmergencyAlert = async (userId, { tripId, message = '' }) => {
  if (!tripId) {
    throw Object.assign(new Error('tripId is required'), { statusCode: 400 })
  }

  const [user, trip] = await Promise.all([
    User.findById(userId).select('name email emergencyContact'),
    Trip.findOne({ _id: tripId, userId }).select('origin destination startDate endDate'),
  ])

  if (!user || !trip) {
    throw Object.assign(new Error('Trip not found'), { statusCode: 404 })
  }

  const emergencyName = user.emergencyContact?.name?.trim()
  const emergencyEmail = user.emergencyContact?.email?.trim()

  if (!emergencyName || !emergencyEmail) {
    throw Object.assign(
      new Error('Add an emergency contact name and email before sending an urgent alert'),
      { statusCode: 400 }
    )
  }

  await sendUrgentEmergencyEmail({
    toEmail: emergencyEmail,
    toName: emergencyName,
    userName: user.name,
    destination: trip.destination,
    origin: trip.origin,
    triggeredAt: new Date(),
    customMessage: message.trim(),
  })

  return { message: 'Urgent emergency email sent to your emergency contact' }
}

const deleteTripAlert = async (userId, alertId) => {
  const alert = await TripAlert.findOne({ _id: alertId, userId })
  if (!alert) throw Object.assign(new Error('Trip alert not found'), { statusCode: 404 })
  await alert.deleteOne()
  return { message: 'Trip alert removed successfully' }
}

module.exports = {
  blockUser,
  unblockUser,
  getBlockedUsers,
  reportUser,
  getMyReports,
  createTripAlert,
  checkIn,
  getMyAlerts,
  triggerUrgentEmergencyAlert,
  deleteTripAlert,
  syncTripAlertsForTrip,
  deleteAlertsForTrip,
}
