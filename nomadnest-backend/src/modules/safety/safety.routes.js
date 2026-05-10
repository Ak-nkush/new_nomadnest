const express = require('express')
const router = express.Router()
const { protect } = require('../../middleware/authMiddleware')
const {
  blockUser, unblockUser, getBlockedUsers,
  reportUser, getMyReports,
  createTripAlert, checkIn, getMyAlerts, triggerUrgentEmergencyAlert, deleteTripAlert,
} = require('./safety.controller')

// Block
router.post('/block/:userId', protect, blockUser)
router.delete('/block/:userId', protect, unblockUser)
router.get('/blocked', protect, getBlockedUsers)

// Report
router.post('/report/:userId', protect, reportUser)
router.post('/report', protect, reportUser)
router.get('/reports', protect, getMyReports)

// Trip Alerts
router.post('/alerts', protect, createTripAlert)
router.put('/alerts/:alertId/checkin', protect, checkIn)
router.post('/alerts/urgent', protect, triggerUrgentEmergencyAlert)
router.get('/alerts', protect, getMyAlerts)
router.delete('/alerts/:alertId', protect, deleteTripAlert)

module.exports = router
