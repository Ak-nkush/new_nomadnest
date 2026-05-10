const nodemailer = require('nodemailer')

/** Lazily built so env is loaded (dotenv must run before any module that imports this is first evaluated). */
let transporter = null

const getTransporter = () => {
  if (transporter) return transporter

  const host = process.env.EMAIL_HOST || 'smtp.gmail.com'
  const port = parseInt(process.env.EMAIL_PORT || '587', 10)
  const user = process.env.EMAIL_USER
  const pass = process.env.EMAIL_PASS

  if (!user || !pass) {
    throw Object.assign(
      new Error('Email is not configured. Set EMAIL_USER and EMAIL_PASS in your environment.'),
      { statusCode: 503 }
    )
  }

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
    // Port 587: STARTTLS
    requireTLS: port === 587,
  })

  return transporter
}

const sendOTPEmail = async (email, otp, name, options = {}) => {
  const {
    subject = 'Verify your NomadNest account',
    heading = `Welcome to NomadNest, ${name}!`,
    intro = 'Your OTP verification code is:'
  } = options

  await getTransporter().sendMail({
    from: `"NomadNest" <${process.env.EMAIL_USER}>`,
    to: email,
    subject,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto;">
        <h2 style="color: #2D6A4F;">${heading}</h2>
        <p>${intro}</p>
        <div style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #E76F51; margin: 20px 0;">
          ${otp}
        </div>
        <p>This code expires in <strong>10 minutes</strong>.</p>
        <p>If you did not register on NomadNest, please ignore this email.</p>
      </div>
    `,
  })
}

const sendPasswordResetEmail = async (email, otp, name) => {
  await getTransporter().sendMail({
    from: `"NomadNest" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Reset your NomadNest password',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto;">
        <h2 style="color: #2D6A4F;">Password Reset Request</h2>
        <p>Hi ${name}, your password reset OTP is:</p>
        <div style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #E76F51; margin: 20px 0;">
          ${otp}
        </div>
        <p>This code expires in <strong>10 minutes</strong>.</p>
        <p>If you did not request this, please ignore this email.</p>
      </div>
    `,
  })
}

const sendSafetyAlertEmail = async ({ toEmail, toName, userName, checkInTime, destination }) => {
  await getTransporter().sendMail({
    from: `"NomadNest Safety" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: `Safety Alert: ${userName} missed their check-in`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto;">
        <h2 style="color: #E76F51;">⚠️ Safety Alert from NomadNest</h2>
        <p>Hi ${toName},</p>
        <p><strong>${userName}</strong> was supposed to check in at
        <strong>${new Date(checkInTime).toLocaleString()}</strong> during their trip to
        <strong>${destination}</strong>, but has not done so.</p>
        <p>Please try to contact them directly. If you cannot reach them, consider contacting local authorities.</p>
        <p style="color: #999; font-size: 12px;">This is an automated safety alert from NomadNest.</p>
      </div>
    `,
  })
}

const sendTripStatusEmail = async ({ toEmail, toName, userName, destination, eventType, tripDate }) => {
  const isStart = eventType === 'tripStart'
  await getTransporter().sendMail({
    from: `"NomadNest Safety" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: isStart
      ? `${userName} has started their trip`
      : `${userName} has completed their trip`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto;">
        <h2 style="color: #2D6A4F;">NomadNest Trip Update</h2>
        <p>Hi ${toName},</p>
        <p><strong>${userName}</strong> has ${isStart ? 'started' : 'completed'} their trip to
        <strong>${destination}</strong>.</p>
        <p>${isStart ? 'Trip start time' : 'Trip end time'}:
        <strong>${new Date(tripDate).toLocaleString()}</strong></p>
        <p style="color: #999; font-size: 12px;">This is an automated safety update from NomadNest.</p>
      </div>
    `,
  })
}


const sendUrgentEmergencyEmail = async ({
  toEmail,
  toName,
  userName,
  destination,
  origin,
  triggeredAt = new Date(),
  customMessage = '',
}) => {
  await getTransporter().sendMail({
    from: `"NomadNest Emergency" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: `URGENT: ${userName} triggered an emergency alert`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto;">
        <h2 style="color: #B91C1C;">🚨 Emergency Alert from NomadNest</h2>
        <p>Hi ${toName},</p>
        <p><strong>${userName}</strong> has triggered the in-app emergency alert and may be in danger.</p>
        <p><strong>Route:</strong> ${origin || 'Unknown origin'} → ${destination || 'Unknown destination'}</p>
        <p><strong>Alert time:</strong> ${new Date(triggeredAt).toLocaleString()}</p>
        ${customMessage ? `<p><strong>Message from traveller:</strong> ${customMessage}</p>` : ''}
        <p>Please contact them immediately. If you cannot reach them, consider contacting local authorities or emergency services.</p>
        <p style="color: #999; font-size: 12px;">This urgent alert was sent directly from NomadNest at the traveller's request.</p>
      </div>
    `,
  })
}

const sendVerificationExpiryEmail = async (email, name) => {
  await getTransporter().sendMail({
    from: `"NomadNest" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Your NomadNest verification has expired — action required',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto;">
        <h2 style="color: #2D6A4F;">Verification Renewal Required</h2>
        <p>Hi ${name},</p>
        <p>Your student ID verification on NomadNest has expired after 1 year.</p>
        <p>To continue being shown as a verified traveller, please upload a new student ID from your profile settings.</p>
        <a href="${process.env.CLIENT_URL}/settings/verification"
           style="display:inline-block;margin-top:16px;padding:12px 24px;background:#2D6A4F;color:#fff;border-radius:6px;text-decoration:none;">
          Re-verify Now
        </a>
        <p style="color:#999;font-size:12px;margin-top:24px;">
          Until re-verified, your profile will show as email-verified only.
        </p>
      </div>
    `,
  })
}

module.exports = {
  sendOTPEmail,
  sendPasswordResetEmail,
  sendSafetyAlertEmail,
  sendTripStatusEmail,
  sendUrgentEmergencyEmail,
  sendVerificationExpiryEmail,
}
