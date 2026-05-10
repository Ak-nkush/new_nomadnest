const { asyncHandler } = require('../../middleware/errorMiddleware')
const authService = require('./auth.service')

const register = asyncHandler(async (req, res) => {
  const data = await authService.register(req.body)
  res.status(201).json({ success: true, message: 'Registration successful. OTP sent to your email.', data })
})

const verifyOTP = asyncHandler(async (req, res) => {
  const data = await authService.verifyOTP(req.body)
  res.status(200).json({ success: true, message: 'Email verified successfully.', data })
})

const login = asyncHandler(async (req, res) => {
  const data = await authService.login(req.body)
  res.status(200).json({
    success: true,
    message: data?.requiresOTP ? 'Two-factor code sent to your email.' : 'Login successful.',
    data
  })
})

const verifyLoginOTP = asyncHandler(async (req, res) => {
  const data = await authService.verifyLoginOTP(req.body)
  res.status(200).json({ success: true, message: 'Login verified successfully.', data })
})

const forgotPassword = asyncHandler(async (req, res) => {
  const data = await authService.forgotPassword(req.body)
  res.status(200).json({ success: true, ...data })
})

const resetPassword = asyncHandler(async (req, res) => {
  const data = await authService.resetPassword(req.body)
  res.status(200).json({ success: true, ...data })
})

const resendOTP = asyncHandler(async (req, res) => {
  const data = await authService.resendOTP(req.body)
  res.status(200).json({ success: true, ...data })
})

module.exports = { register, verifyOTP, login, verifyLoginOTP, forgotPassword, resetPassword, resendOTP }
