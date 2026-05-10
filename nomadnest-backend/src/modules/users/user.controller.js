const { asyncHandler } = require('../../middleware/errorMiddleware')
const userService = require('./user.service')
const { uploadToCloudinary } = require('../../config/cloudinary')

const getMyProfile = asyncHandler(async (req, res) => {
  const user = await userService.getProfile(req.user._id)
  res.status(200).json({ success: true, data: user })
})

const getPublicProfile = asyncHandler(async (req, res) => {
  const user = await userService.getPublicProfile(req.params.userId, req.user._id)
  res.status(200).json({ success: true, data: user })
})

const updateProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateProfile(req.user._id, req.body)
  res.status(200).json({ success: true, message: 'Profile updated successfully', data: user })
})

const updatePreferences = asyncHandler(async (req, res) => {
  const user = await userService.updatePreferences(req.user._id, req.body)
  res.status(200).json({ success: true, message: 'Preferences updated successfully', data: user })
})

const uploadProfilePhoto = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400)
    throw new Error('No file uploaded')
  }
  const result = await uploadToCloudinary(req.file.buffer, 'profile-photos', {
    transformation: [{ width: 500, height: 500, crop: 'fill' }]
  })
  const user = await userService.updateProfilePhoto(req.user._id, result.secure_url)
  res.status(200).json({ success: true, message: 'Profile photo updated', data: user })
})

const uploadStudentId = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400)
    throw new Error('No file uploaded')
  }
  const result = await uploadToCloudinary(req.file.buffer, 'student-ids')
  const user = await userService.uploadStudentId(req.user._id, result.secure_url)
  res.status(200).json({ success: true, message: 'Student ID uploaded, pending admin review', data: user })
})

const submitReverification = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400)
    throw new Error('No file uploaded')
  }
  const result = await uploadToCloudinary(req.file.buffer, 'student-ids')
  const user = await userService.submitReverification(req.user._id, result.secure_url)
  res.status(200).json({ success: true, message: 'Re-verification submitted, pending admin review', data: user })
})

const changePassword = asyncHandler(async (req, res) => {
  const data = await userService.changePassword(req.user._id, req.body)
  res.status(200).json({ success: true, ...data })
})

const requestEmailChange = asyncHandler(async (req, res) => {
  const data = await userService.requestEmailChange(req.user._id, req.body)
  res.status(200).json({ success: true, ...data })
})

const verifyEmailChange = asyncHandler(async (req, res) => {
  const user = await userService.verifyEmailChange(req.user._id, req.body)
  res.status(200).json({ success: true, message: 'Email updated successfully', data: user })
})

const setTwoFactor = asyncHandler(async (req, res) => {
  const user = await userService.setTwoFactor(req.user._id, req.body)
  res.status(200).json({ success: true, message: 'Two-factor preference updated', data: user })
})

const updateNotificationSettings = asyncHandler(async (req, res) => {
  const user = await userService.updateNotificationSettings(req.user._id, req.body)
  res.status(200).json({ success: true, message: 'Notification settings updated', data: user })
})

const deleteMyAccount = asyncHandler(async (req, res) => {
  const result = await userService.deleteMyAccount(req.user._id, req.body)
  res.status(200).json({ success: true, ...result })
})

module.exports = {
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
}
