const cron = require('node-cron')
const TripAlert = require('../modules/safety/tripAlert.model')
const Trip = require('../modules/trips/trip.model')
const { sendSafetyAlertEmail, sendTripStatusEmail, sendVerificationExpiryEmail } = require('./emailService')
const User = require('../modules/users/user.model')
const { queueDirectSMS } = require('./notificationService')

const startCronJobs = () => {
  // Runs every 15 minutes — checks for missed check-ins (alertType: overdueWarning)
  cron.schedule('*/15 * * * *', async () => {
    try {
      const now = new Date()

      const upcomingTrips = await Trip.find({
        alertsEnabled: true,
        status: 'active',
        $or: [
          { startDate: { $lte: now }, tripStartAlertSent: false },
          { endDate: { $lte: now }, tripEndAlertSent: false },
        ],
      }).populate('userId', 'name emergencyContact notificationSettings')

      for (const trip of upcomingTrips) {
        const user = trip.userId
        const contact = user?.emergencyContact
        if (!user || !contact?.name || !contact?.phone) continue

        const shouldSendStart = !trip.tripStartAlertSent && new Date(trip.startDate) <= now
        const shouldSendEnd = !trip.tripEndAlertSent && new Date(trip.endDate) <= now

        if (shouldSendStart) {
          if (contact.email && user.notificationSettings?.tripStartEmail) {
            try {
              await sendTripStatusEmail({
                toEmail: contact.email,
                toName: contact.name,
                userName: user.name,
                destination: trip.destination,
                eventType: 'tripStart',
                tripDate: trip.startDate,
              })
            } catch (error) {
              console.error(`[CRON] Failed trip-start email for trip ${trip._id}:`, error.message)
            }
          }
          if (user.notificationSettings?.tripStartSMS && contact.phone) {
            queueDirectSMS(contact.phone, `NomadNest: ${user.name} has started their trip to ${trip.destination}.`)
          }
          trip.tripStartAlertSent = true
        }

        if (shouldSendEnd) {
          if (contact.email && user.notificationSettings?.tripEndEmail) {
            try {
              await sendTripStatusEmail({
                toEmail: contact.email,
                toName: contact.name,
                userName: user.name,
                destination: trip.destination,
                eventType: 'tripEnd',
                tripDate: trip.endDate,
              })
            } catch (error) {
              console.error(`[CRON] Failed trip-end email for trip ${trip._id}:`, error.message)
            }
          }
          if (user.notificationSettings?.tripEndSMS && contact.phone) {
            queueDirectSMS(contact.phone, `NomadNest: ${user.name} has completed their trip to ${trip.destination}.`)
          }
          trip.tripEndAlertSent = true
        }

        await trip.save()
      }

      const missedAlerts = await TripAlert.find({
        alertType: 'overdueWarning',
        checkInTime: { $lte: now },
        isCheckedIn: false,
        alertSent: false,
      })
        .populate('userId', 'name email notificationSettings')
        .populate('tripId', 'destination startDate endDate')

      for (const alert of missedAlerts) {
        const user = alert.userId
        const trip = alert.tripId

        if (alert.emergencyContactEmail && user.notificationSettings?.overdueEmail) {
          try {
            await sendSafetyAlertEmail({
              toEmail:      alert.emergencyContactEmail,
              toName:       alert.emergencyContactName,
              userName:     user.name,
              checkInTime:  alert.checkInTime,
              destination:  trip?.destination || 'an unknown destination',
            })
          } catch (emailErr) {
            console.error(`[CRON] Failed to send overdueWarning email for alert ${alert._id}:`, emailErr.message)
            // Don't mark alertSent=true on email failure — will retry on next run
            continue
          }
        }
        if (alert.emergencyContactPhone && user.notificationSettings?.overdueSMS) {
          queueDirectSMS(
            alert.emergencyContactPhone,
            `NomadNest safety alert: ${user.name} missed their check-in for the ${trip?.destination || 'trip'} trip.`
          )
        }

        alert.alertSent = true
        await alert.save()

        console.log(`[CRON][overdueWarning] Safety alert sent — user: ${user.name} (${user.email}), alert: ${alert._id}`)
      }
    } catch (err) {
      console.error('[CRON] Trip alert job error:', err.message)
    }
  })


  // Runs daily at 2 AM — downgrades expired verifications and notifies users
  cron.schedule('0 2 * * *', async () => {
    try {
      const now = new Date()

      // Find users whose verification has expired and haven't been downgraded yet
      const expiredUsers = await User.find({
        verificationExpiresAt: { $lte: now },
        verificationLevel: { $in: ['idVerified', 'fullyVerified'] },
        studentIdStatus: 'approved',
      }).select('name email verificationLevel')

      for (const user of expiredUsers) {
        // Downgrade to emailVerified and reset ID status so they can re-upload
        await User.findByIdAndUpdate(user._id, {
          verificationLevel: 'emailVerified',
          studentIdStatus: 'notUploaded',
          studentIdSubmissionType: 'reverification',
          studentIdUrl: null,
          verificationRequestedAt: null,
          verificationExpiresAt: null,
        })

        try {
          await sendVerificationExpiryEmail(user.email, user.name)
        } catch (emailErr) {
          console.error(`[CRON] Failed to send expiry email to ${user.email}:`, emailErr.message)
        }

        console.log(`[CRON] Verification expired and downgraded for user: ${user.name} (${user.email})`)
      }

      if (expiredUsers.length > 0) {
        console.log(`[CRON] Annual re-verification: processed ${expiredUsers.length} expired user(s)`)
      }
    } catch (err) {
      console.error('[CRON] Annual re-verification job error:', err.message)
    }
  })

  console.log('Cron jobs started')
}

module.exports = { startCronJobs }
