const express = require('express')
const router = express.Router()
const { protect } = require('../../middleware/authMiddleware')
const { uploadProfilePhoto: uploadPhotoMiddleware, uploadStudentId: uploadIdMiddleware } = require('../../config/cloudinary')
const {
  getMyProfile,
  getPublicProfile,
  updateProfile,
  updatePreferences,
  uploadProfilePhoto,
  uploadStudentId,
  submitReverification,
  changePassword,
  requestEmailChange,
  verifyEmailChange,
  setTwoFactor,
  updateNotificationSettings,
  deleteMyAccount,
} = require('./user.controller')

router.get('/me', protect, getMyProfile)
router.put('/me', protect, updateProfile)
router.put('/me/preferences', protect, updatePreferences)
router.put('/me/password', protect, changePassword)
router.post('/me/email/request', protect, requestEmailChange)
router.post('/me/email/verify', protect, verifyEmailChange)
router.put('/me/security/2fa', protect, setTwoFactor)
router.put('/me/notifications', protect, updateNotificationSettings)
router.delete('/me', protect, deleteMyAccount)
router.post('/me/photo', protect, uploadPhotoMiddleware.single('photo'), uploadProfilePhoto)
router.post('/me/student-id', protect, uploadIdMiddleware.single('studentId'), uploadStudentId)
router.post('/me/reverification', protect, uploadIdMiddleware.single('studentId'), submitReverification)
router.get('/:userId', protect, getPublicProfile)

module.exports = router
