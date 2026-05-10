const express = require('express')
const { adminProtect } = require('../../middleware/authMiddleware')
const { sendTestSMS } = require('./notification.controller')

const router = express.Router()

router.post('/test-sms', adminProtect, sendTestSMS)

module.exports = router
