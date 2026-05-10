const { asyncHandler } = require('../../middleware/errorMiddleware')
const safetyService = require('./safety.service')

const blockUser = asyncHandler(async (req, res) => {
  const result = await safetyService.blockUser(req.user._id, req.params.userId)
  res.status(201).json({ success: true, message: 'User blocked successfully', data: result })
})

const unblockUser = asyncHandler(async (req, res) => {
  const result = await safetyService.unblockUser(req.user._id, req.params.userId)
  res.status(200).json({ success: true, ...result })
})

const getBlockedUsers = asyncHandler(async (req, res) => {
  const users = await safetyService.getBlockedUsers(req.user._id)
  res.status(200).json({ success: true, data: users })
})

const reportUser = asyncHandler(async (req, res) => {
  const report = await safetyService.reportUser(req.user._id, {
    reportedUserId: req.params.userId || req.body.reportedUserId,
    reason: req.body.reason,
    description: req.body.description,
  })

  res.status(201).json({ success: true, message: 'Report submitted successfully', data: report })
})

const getMyReports = asyncHandler(async (req, res) => {
  const reports = await safetyService.getMyReports(req.user._id)
  res.status(200).json({ success: true, data: reports })
})

const createTripAlert = asyncHandler(async (req, res) => {
  const alert = await safetyService.createTripAlert(req.user._id, req.body)
  res.status(201).json({ success: true, message: 'Trip alert set successfully', data: alert })
})

const checkIn = asyncHandler(async (req, res) => {
  const result = await safetyService.checkIn(req.user._id, req.params.alertId)
  res.status(200).json({ success: true, ...result })
})

const getMyAlerts = asyncHandler(async (req, res) => {
  const alerts = await safetyService.getMyAlerts(req.user._id)
  res.status(200).json({ success: true, data: alerts })
})

const triggerUrgentEmergencyAlert = asyncHandler(async (req, res) => {
  const result = await safetyService.triggerUrgentEmergencyAlert(req.user._id, req.body)
  res.status(200).json({ success: true, ...result })
})

const deleteTripAlert = asyncHandler(async (req, res) => {
  const result = await safetyService.deleteTripAlert(req.user._id, req.params.alertId)
  res.status(200).json({ success: true, ...result })
})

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
}
