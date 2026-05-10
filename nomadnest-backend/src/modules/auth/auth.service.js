const bcrypt = require('bcryptjs')
const crypto = require('crypto')
const User = require('../users/user.model')
const OTP = require('./auth.model')
const { generateToken } = require('../../utils/tokenHelper')
const { sendOTPEmail, sendPasswordResetEmail } = require('../../utils/emailService')
const { assertInstitutionEmail, normalizeEmail } = require('../../utils/institutionEmail')
const { buildSafeUser } = require('../../utils/authPayload')

const generateOTP = () => crypto.randomInt(100000, 999999).toString()

const createOTPRecord = async ({ email, otp, type }) => OTP.create({
  email,
  otp: await bcrypt.hash(otp, 10),
  type,
  expiresAt: new Date(Date.now() + 10 * 60 * 1000)
})

const issueEmailOTP = async ({ email, name, type, subject, heading, intro }) => {
  const otp = generateOTP()
  await createOTPRecord({ email, otp, type })
  await sendOTPEmail(email, otp, name, { subject, heading, intro })
  return otp
}

const register = async ({
  name,
  email,
  password,
  university = '',
  course = '',
  yearOfStudy = '',
  graduationYear = '',
}) => {
  const normalizedEmail = await assertInstitutionEmail(email, {
    submitUnknownForReview: true,
    university,
    name,
    source: 'register',
  })
  const existingUser = await User.findOne({ email: normalizedEmail })
  if (existingUser) throw Object.assign(new Error('Email already registered'), { statusCode: 400 })

  const passwordHash = await bcrypt.hash(password, 12)
  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash,
    university: university.trim(),
    course: course.trim(),
    yearOfStudy: yearOfStudy.trim(),
    bio: graduationYear ? `Expected graduation year: ${graduationYear}` : '',
  })

  await issueEmailOTP({
    email: normalizedEmail,
    name,
    type: 'emailVerification',
    subject: 'Verify your NomadNest account',
    heading: `Welcome to NomadNest, ${name}!`,
    intro: 'Your OTP verification code is:'
  })
  return { userId: user._id, email: user.email }
}

const verifyOTP = async ({ email, otp }) => {
  const normalizedEmail = normalizeEmail(email)
  const otpRecord = await OTP.findOne({
    email: normalizedEmail,
    type: 'emailVerification',
    isUsed: false,
    expiresAt: { $gt: new Date() }
  }).sort({ createdAt: -1 })

  if (!otpRecord) throw Object.assign(new Error('OTP expired or invalid'), { statusCode: 400 })

  const isMatch = await bcrypt.compare(otp, otpRecord.otp)
  if (!isMatch) throw Object.assign(new Error('Incorrect OTP'), { statusCode: 400 })

  otpRecord.isUsed = true
  await otpRecord.save()

  const user = await User.findOneAndUpdate(
    { email: normalizedEmail },
    { verificationLevel: 'emailVerified' },
    { new: true }
  )

  const token = generateToken(user._id)
  return { token, user: buildSafeUser(user) }
}

const login = async ({ email, password }) => {
  const normalizedEmail = normalizeEmail(email)
  const user = await User.findOne({ email: normalizedEmail })
  if (!user) throw Object.assign(new Error('Invalid email or password'), { statusCode: 401 })
  if (user.isBanned) throw Object.assign(new Error('Your account has been banned'), { statusCode: 403 })

  const isMatch = await bcrypt.compare(password, user.passwordHash)
  if (!isMatch) throw Object.assign(new Error('Invalid email or password'), { statusCode: 401 })

  if (user.verificationLevel === 'unverified') {
    await issueEmailOTP({
      email: normalizedEmail,
      name: user.name,
      type: 'emailVerification',
      subject: 'Verify your NomadNest account',
      heading: `Welcome to NomadNest, ${user.name}!`,
      intro: 'Your OTP verification code is:'
    })
    throw Object.assign(new Error('Email not verified. A new OTP has been sent.'), { statusCode: 403 })
  }

  if (user.twoFactorEnabled) {
    await issueEmailOTP({
      email: normalizedEmail,
      name: user.name,
      type: 'loginTwoFactor',
      subject: 'Your NomadNest login code',
      heading: 'Two-factor authentication required',
      intro: 'Use this one-time code to finish logging in:'
    })

    return {
      requiresOTP: true,
      otpType: 'loginTwoFactor',
      email: normalizedEmail,
      user: buildSafeUser(user),
    }
  }

  const token = generateToken(user._id)
  return { token, user: buildSafeUser(user) }
}

const verifyLoginOTP = async ({ email, otp }) => {
  const normalizedEmail = normalizeEmail(email)
  const otpRecord = await OTP.findOne({
    email: normalizedEmail,
    type: 'loginTwoFactor',
    isUsed: false,
    expiresAt: { $gt: new Date() }
  }).sort({ createdAt: -1 })

  if (!otpRecord) throw Object.assign(new Error('OTP expired or invalid'), { statusCode: 400 })

  const isMatch = await bcrypt.compare(otp, otpRecord.otp)
  if (!isMatch) throw Object.assign(new Error('Incorrect OTP'), { statusCode: 400 })

  otpRecord.isUsed = true
  await otpRecord.save()

  const user = await User.findOne({ email: normalizedEmail })
  if (!user) throw Object.assign(new Error('User not found'), { statusCode: 404 })
  if (user.isBanned) throw Object.assign(new Error('Your account has been banned'), { statusCode: 403 })
  if (!user.twoFactorEnabled) {
    throw Object.assign(new Error('Two-factor authentication is not enabled for this account'), { statusCode: 400 })
  }

  const token = generateToken(user._id)
  return { token, user: buildSafeUser(user) }
}

const forgotPassword = async ({ email }) => {
  const normalizedEmail = normalizeEmail(email)
  const user = await User.findOne({ email: normalizedEmail })
  if (!user) throw Object.assign(new Error('No account found with this email'), { statusCode: 404 })

  const otp = generateOTP()
  await OTP.create({
    email: normalizedEmail,
    otp: await bcrypt.hash(otp, 10),
    type: 'passwordReset',
    expiresAt: new Date(Date.now() + 10 * 60 * 1000)
  })

  await sendPasswordResetEmail(normalizedEmail, otp, user.name)
  return { message: 'Password reset OTP sent to your email' }
}

const resetPassword = async ({ email, otp, newPassword }) => {
  const normalizedEmail = normalizeEmail(email)
  const otpRecord = await OTP.findOne({
    email: normalizedEmail,
    type: 'passwordReset',
    isUsed: false,
    expiresAt: { $gt: new Date() }
  }).sort({ createdAt: -1 })

  if (!otpRecord) throw Object.assign(new Error('OTP expired or invalid'), { statusCode: 400 })

  const isMatch = await bcrypt.compare(otp, otpRecord.otp)
  if (!isMatch) throw Object.assign(new Error('Incorrect OTP'), { statusCode: 400 })

  otpRecord.isUsed = true
  await otpRecord.save()

  const passwordHash = await bcrypt.hash(newPassword, 12)
  await User.findOneAndUpdate({ email: normalizedEmail }, { passwordHash })

  return { message: 'Password reset successful' }
}

const resendOTP = async ({ email, type }) => {
  const normalizedEmail = normalizeEmail(email)
  const user = await User.findOne({ email: normalizedEmail })
  if (!user) throw Object.assign(new Error('No account found with this email'), { statusCode: 404 })

  if (!['emailVerification', 'passwordReset', 'loginTwoFactor'].includes(type)) {
    throw Object.assign(new Error('Unsupported OTP type'), { statusCode: 400 })
  }

  if (type === 'passwordReset') {
    const otp = generateOTP()
    await OTP.create({
      email: normalizedEmail,
      otp: await bcrypt.hash(otp, 10),
      type,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000)
    })
    await sendPasswordResetEmail(normalizedEmail, otp, user.name)
  } else if (type === 'loginTwoFactor') {
    if (!user.twoFactorEnabled) {
      throw Object.assign(new Error('Two-factor authentication is not enabled for this account'), { statusCode: 400 })
    }
    await issueEmailOTP({
      email: normalizedEmail,
      name: user.name,
      type,
      subject: 'Your NomadNest login code',
      heading: 'Two-factor authentication required',
      intro: 'Use this one-time code to finish logging in:'
    })
  } else {
    await issueEmailOTP({
      email: normalizedEmail,
      name: user.name,
      type,
      subject: 'Verify your NomadNest account',
      heading: `Welcome to NomadNest, ${user.name}!`,
      intro: 'Your OTP verification code is:'
    })
  }

  return { message: 'OTP resent successfully' }
}

module.exports = { register, verifyOTP, login, verifyLoginOTP, forgotPassword, resetPassword, resendOTP }
