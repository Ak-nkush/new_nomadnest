const path = require('path')
require('dotenv').config({ path: path.join(__dirname, '..', '.env') })

const express = require('express')
const cors = require('cors')
const { errorHandler } = require('./middleware/errorMiddleware')

const authRoutes = require('./modules/auth/auth.routes')
const userRoutes = require('./modules/users/user.routes')
const tripRoutes = require('./modules/trips/trip.routes')
const connectionRoutes = require('./modules/connections/connection.routes')
const messageRoutes = require('./modules/messages/message.routes')
const reviewRoutes = require('./modules/reviews/review.routes')
const safetyRoutes = require('./modules/safety/safety.routes')
const adminRoutes = require('./modules/admin/admin.routes')
const notificationRoutes = require('./modules/notifications/notification.routes')

const app = express()

app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174', 'http://127.0.0.1:5173'],
  credentials: true
}))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/trips', tripRoutes)
app.use('/api/connections', connectionRoutes)
app.use('/api/messages', messageRoutes)
app.use('/api/reviews', reviewRoutes)
app.use('/api/safety', safetyRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/notifications', notificationRoutes)

app.get('/test-email', async (req, res) => {
  const { sendOTPEmail } = require('./utils/emailService')
  try {
    await sendOTPEmail('youremail@gmail.com', '123456', 'Test User')
    res.json({ success: true, message: 'Email sent!' })
  } catch (err) {
    res.json({ success: false, error: err.message })
  }
})

app.use(errorHandler)

module.exports = app
