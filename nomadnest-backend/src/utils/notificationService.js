// SMS setup guide:
// 1. Install the Twilio SDK: npm install twilio
// 2. Add TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER to your .env
// 3. Ensure each user has a valid phone number before enabling SMS notifications
// 4. Use enqueueSMSIfEnabled(...) from controllers/services so API responses are never blocked

const twilio = require('twilio')
const User = require('../modules/users/user.model')

const smsQueue = []
let queueScheduled = false

const SMS_TYPES = {
  newMatch: 'newMatch',
  newConnectionRequest: 'newConnectionRequest',
  newMessage: 'newMessage',
  tripMergeRequest: 'tripMergeRequest',
  tripStart: 'tripStart',
  tripEnd: 'tripEnd',
  overdueAlert: 'overdueAlert',
}

const SMS_SETTING_MAP = {
  [SMS_TYPES.newMatch]: 'newMatch',
  [SMS_TYPES.newConnectionRequest]: 'newConnectionRequest',
  [SMS_TYPES.newMessage]: 'newMessage',
  [SMS_TYPES.tripMergeRequest]: 'tripMergeRequest',
  [SMS_TYPES.tripStart]: 'tripStartSMS',
  [SMS_TYPES.tripEnd]: 'tripEndSMS',
  [SMS_TYPES.overdueAlert]: 'overdueSMS',
}

const getTwilioClient = () => {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN } = process.env

  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN) {
    return null
  }

  return twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
}

const getSMSPreferences = (user) => ({
  newMatch: Boolean(user?.notificationSettings?.sms?.newMatch),
  newConnectionRequest: Boolean(user?.notificationSettings?.sms?.newConnectionRequest),
  newMessage: Boolean(user?.notificationSettings?.sms?.newMessage),
  tripMergeRequest: Boolean(user?.notificationSettings?.sms?.tripMergeRequest),
  tripStartSMS: Boolean(user?.notificationSettings?.tripStartSMS),
  tripEndSMS: Boolean(user?.notificationSettings?.tripEndSMS),
  overdueSMS: Boolean(user?.notificationSettings?.overdueSMS),
})

const sendSMS = async (to, message) => {
  const client = getTwilioClient()
  const from = process.env.TWILIO_PHONE_NUMBER

  if (!client) {
    throw new Error('Twilio client is not configured')
  }

  if (!from) {
    throw new Error('TWILIO_PHONE_NUMBER is not configured')
  }

  if (!to) {
    throw new Error('Recipient phone number is required')
  }

  return client.messages.create({
    to,
    from,
    body: message,
  })
}

const sendSMSIfEnabled = async (userId, type, message) => {
  const user = await User.findById(userId).select('name phone notificationSettings')

  if (!user || !user.phone) {
    return { skipped: true, reason: 'missing-phone' }
  }

  const settingKey = SMS_SETTING_MAP[type]
  if (!settingKey) {
    return { skipped: true, reason: 'unsupported-type' }
  }

  const preferences = getSMSPreferences(user)
  if (!preferences[settingKey]) {
    return { skipped: true, reason: 'disabled' }
  }

  await sendSMS(user.phone, message)
  return { skipped: false }
}

const queueConditionalSMS = (userId, type, message) => {
  enqueueSMSIfEnabled({ userId, type, message })
}

const queueDirectSMS = (to, message) => {
  enqueueSMS({ to, message })
}

const flushQueue = async () => {
  queueScheduled = false

  while (smsQueue.length > 0) {
    const task = smsQueue.shift()

    try {
      if (task.mode === 'direct') {
        await sendSMS(task.to, task.message)
      } else {
        await sendSMSIfEnabled(task.userId, task.type, task.message)
      }
    } catch (error) {
      console.error('SMS queue job failed:', error.message)
    }
  }
}

const scheduleQueue = () => {
  if (queueScheduled) return
  queueScheduled = true
  setImmediate(flushQueue)
}

const enqueueSMS = ({ to, message }) => {
  smsQueue.push({ mode: 'direct', to, message })
  scheduleQueue()
}

const enqueueSMSIfEnabled = ({ userId, type, message }) => {
  smsQueue.push({ mode: 'conditional', userId, type, message })
  scheduleQueue()
}

module.exports = {
  SMS_TYPES,
  sendSMS,
  sendSMSIfEnabled,
  enqueueSMS,
  enqueueSMSIfEnabled,
  queueConditionalSMS,
  queueDirectSMS,
  getSMSPreferences,
}
