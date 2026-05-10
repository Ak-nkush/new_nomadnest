const express = require('express')
const router = express.Router()
const { register, verifyOTP, login, verifyLoginOTP, forgotPassword, resetPassword, resendOTP } = require('./auth.controller')

router.post('/register', register)
router.post('/verify-otp', verifyOTP)
router.post('/login', login)
router.post('/verify-login-otp', verifyLoginOTP)
router.post('/forgot-password', forgotPassword)
router.post('/reset-password', resetPassword)
router.post('/resend-otp', resendOTP)

module.exports = router
