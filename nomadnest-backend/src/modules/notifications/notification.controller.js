const { asyncHandler } = require('../../middleware/errorMiddleware')
const { enqueueSMS } = require('../../utils/notificationService')

const sendTestSMS = asyncHandler(async (req, res) => {
  const { phoneNumber, message } = req.body

  if (!phoneNumber) {
    res.status(400)
    throw new Error('phoneNumber is required')
  }

  enqueueSMS({
    to: phoneNumber,
    message: message || 'NomadNest test SMS: your Twilio integration is working.',
  })

  res.status(202).json({
    success: true,
    message: 'Test SMS queued successfully',
  })
})

module.exports = {
  sendTestSMS,
}
