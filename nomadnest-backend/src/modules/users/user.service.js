const bcrypt = require('bcryptjs')
const crypto = require('crypto')
const mongoose = require('mongoose')
const User = require('./user.model')
const OTP = require('../auth/auth.model')
const { sendOTPEmail } = require('../../utils/emailService')
const Connection = require('../connections/connection.model')
const Trip = require('../trips/trip.model')
const TripAlert = require('../safety/tripAlert.model')
const Chat = require('../messages/chat.model')
const Message = require('../messages/message.model')
const Review = require('../reviews/review.model')
const TrustScore = require('../reviews/trustScore.model')
const Block = require('../safety/block.model')
const Report = require('../safety/report.model')
const { assertInstitutionEmail, normalizeEmail } = require('../../utils/institutionEmail')
const { destroyCloudinaryAsset } = require('../../config/cloudinary')

const generateOTP = () => crypto.randomInt(100000, 999999).toString()

const ACCOMMODATION_TO_DB = {
  couchSurf: 'couchsurfing',
  couchsurfing: 'couchsurfing',
  anyting: 'anything',
}

// Validates and normalises a LinkedIn profile URL.
// Accepts http/https, with or without www, /in/ or /pub/ paths.
// Returns the normalised https://www.linkedin.com/... form, or throws.
const LINKEDIN_REGEX = /^https?:\/\/(www\.)?linkedin\.com\/(in|pub)\/[a-zA-Z0-9\-_%]{3,100}\/?$/

const normaliseLinkedIn = (url) => {
  if (!url) return url
  if (!LINKEDIN_REGEX.test(url)) {
    throw Object.assign(
      new Error(
        'LinkedIn URL must be a valid profile URL, e.g. https://www.linkedin.com/in/yourname'
      ),
      { statusCode: 400 }
    )
  }
  // Normalise to https://www.linkedin.com/...
  return url
    .replace(/^http:\/\//, 'https://')
    .replace('https://linkedin.com/', 'https://www.linkedin.com/')
}

const checkAndUpdateProfileComplete = async (userId) => {
  const user = await User.findById(userId)
  if (!user) return null
  const complete = Boolean(user.name && user.university && user.course && user.emergencyContact?.name && user.emergencyContact?.phone)
  if (user.isProfileComplete !== complete) {
    user.isProfileComplete = complete
    await user.save()
  }
  return user
}

const recalculateTrustScore = async (userId) => {
  const user = await User.findById(userId)
  if (!user) return null

  const reviews = await Review.find({ revieweeId: userId, isVisible: true })
  const count = reviews.length
  const avgOverall = count > 0
    ? reviews.reduce((sum, r) => sum + (r.overallRating || 0), 0) / count
    : 0

  let profilePoints = 0
  if (user.photo) profilePoints += 10
  if (user.bio) profilePoints += 5
  if (user.linkedIn) profilePoints += 10
  if (user.verificationLevel !== 'unverified') profilePoints += 20
  if (user.emergencyContact?.name && user.emergencyContact?.phone) profilePoints += 15
  if (user.studentIdStatus === 'approved') profilePoints += 20

  const reviewPoints = Math.round((avgOverall / 5) * 20)
  const totalScore = Math.max(0, Math.min(100, profilePoints + reviewPoints + Math.min(20, count * 2)))

  const badge = totalScore >= 80 ? 'verifiedCompanion' : totalScore >= 60 ? 'trustedTraveller' : 'buildingTrust'

  await TrustScore.findOneAndUpdate(
    { userId },
    { totalScore, badge, lastCalculatedAt: new Date() },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  )
}

const getProfile = async (userId) => {
  const user = await User.findById(userId).select('-passwordHash')
  if (!user) throw Object.assign(new Error('User not found'), { statusCode: 404 })
  return user
}

const getPublicProfile = async (targetUserId) => {
  const user = await User.findById(targetUserId).select(
    'name photo bio course yearOfStudy university verificationLevel preferences.interests preferences.languages createdAt'
  )
  if (!user) throw Object.assign(new Error('User not found'), { statusCode: 404 })

  const TrustScore = require('../reviews/trustScore.model')
  const trustScore = await TrustScore.findOne({ userId: targetUserId }).select('totalScore badge')

  return { ...user.toObject(), trustScore: trustScore || { totalScore: 0, badge: 'newMember' } }
}

const updateProfile = async (userId, updates) => {
  const allowedFields = ['name', 'gender', 'bio', 'course', 'yearOfStudy', 'university', 'linkedIn', 'emergencyContact', 'tripVisibility']
  const filtered = {}
  allowedFields.forEach((field) => {
    if (updates[field] !== undefined) filtered[field] = updates[field]
  })

  // Validate and normalise LinkedIn URL before saving
  if (filtered.linkedIn !== undefined && filtered.linkedIn !== null && filtered.linkedIn !== '') {
    filtered.linkedIn = normaliseLinkedIn(filtered.linkedIn)
  }

  const user = await User.findByIdAndUpdate(userId, filtered, { new: true, runValidators: true }).select('-passwordHash')
  if (!user) throw Object.assign(new Error('User not found'), { statusCode: 404 })

  await checkAndUpdateProfileComplete(userId)
  await recalculateTrustScore(userId)
  return user
}

const updatePreferences = async (userId, updates) => {
  const allowed = ['budget', 'travelStyle', 'accommodation', 'personality', 'interests', 'languages', 'genderPreference']
  const preferenceUpdates = {}
  allowed.forEach((key) => {
    if (updates[key] === undefined) return

    const normalizedValue = key === 'accommodation'
      ? (ACCOMMODATION_TO_DB[updates[key]] || updates[key])
      : updates[key]

    preferenceUpdates[`preferences.${key}`] = normalizedValue
  })
  if (Object.keys(preferenceUpdates).length === 0) {
    return getProfile(userId)
  }
  const user = await User.findByIdAndUpdate(userId, { $set: preferenceUpdates }, { new: true, runValidators: true }).select('-passwordHash')
  if (!user) throw Object.assign(new Error('User not found'), { statusCode: 404 })
  return user
}

const updateProfilePhoto = async (userId, photoUrl) => {
  const user = await User.findByIdAndUpdate(userId, { photo: photoUrl }, { new: true }).select('-passwordHash')
  if (!user) throw Object.assign(new Error('User not found'), { statusCode: 404 })
  await recalculateTrustScore(userId)
  return user
}

const uploadStudentId = async (userId, studentIdUrl) => {
  const existingUser = await User.findById(userId).select('verificationLevel')
  if (!existingUser) throw Object.assign(new Error('User not found'), { statusCode: 404 })
  if (['idVerified', 'fullyVerified'].includes(existingUser.verificationLevel)) {
    throw Object.assign(new Error('Use the re-verification flow to renew an active verification'), { statusCode: 400 })
  }

  const user = await User.findByIdAndUpdate(
    userId,
    {
      studentIdUrl,
      studentIdStatus: 'pending',
      studentIdSubmissionType: 'initial',
      verificationRequestedAt: new Date(),
    },
    { new: true, runValidators: true }
  ).select('-passwordHash')
  if (!user) throw Object.assign(new Error('User not found'), { statusCode: 404 })
  return user
}

const submitReverification = async (userId, studentIdUrl) => {
  const user = await User.findById(userId)
  if (!user) throw Object.assign(new Error('User not found'), { statusCode: 404 })
  if (user.verificationLevel === 'unverified') {
    throw Object.assign(new Error('Verify your email before requesting annual re-verification'), { statusCode: 400 })
  }

  user.studentIdUrl = studentIdUrl
  user.studentIdStatus = 'pending'
  user.studentIdSubmissionType = 'reverification'
  user.verificationRequestedAt = new Date()
  await user.save()

  return user.toObject({ transform: (_, ret) => { delete ret.passwordHash; return ret } })
}

const changePassword = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findById(userId)
  if (!user) throw Object.assign(new Error('User not found'), { statusCode: 404 })
  const ok = await bcrypt.compare(currentPassword, user.passwordHash)
  if (!ok) throw Object.assign(new Error('Current password is incorrect'), { statusCode: 400 })
  user.passwordHash = await bcrypt.hash(newPassword, 12)
  await user.save()
  return { message: 'Password updated successfully' }
}

const requestEmailChange = async (userId, { newEmail }) => {
  const user = await User.findById(userId)
  if (!user) throw Object.assign(new Error('User not found'), { statusCode: 404 })
  const normalizedEmail = await assertInstitutionEmail(newEmail, {
    submitUnknownForReview: true,
    university: user.university,
    name: user.name,
    source: 'emailChange',
  })
  if (normalizedEmail === user.email.toLowerCase()) {
    throw Object.assign(new Error('New email must be different from current email'), { statusCode: 400 })
  }
  const existing = await User.findOne({ email: normalizedEmail })
  if (existing) throw Object.assign(new Error('Email already in use'), { statusCode: 400 })
  const otp = generateOTP()
  await OTP.create({
    email: normalizedEmail,
    otp: await bcrypt.hash(otp, 10),
    type: 'emailVerification',
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  })
  await sendOTPEmail(normalizedEmail, otp, user.name, {
    subject: 'Verify your updated NomadNest email',
    heading: 'Confirm your new institutional email',
    intro: 'Use this code to complete your email change:'
  })
  return { message: 'Verification code sent to new email' }
}

const verifyEmailChange = async (userId, { newEmail, otp }) => {
  const user = await User.findById(userId)
  if (!user) throw Object.assign(new Error('User not found'), { statusCode: 404 })
  const normalizedEmail = await assertInstitutionEmail(newEmail, {
    university: user.university,
    name: user.name,
    source: 'emailChange',
  })
  const otpRecord = await OTP.findOne({
    email: normalizedEmail,
    type: 'emailVerification',
    isUsed: false,
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 })
  if (!otpRecord) throw Object.assign(new Error('OTP expired or invalid'), { statusCode: 400 })
  const isMatch = await bcrypt.compare(otp, otpRecord.otp)
  if (!isMatch) throw Object.assign(new Error('Incorrect OTP'), { statusCode: 400 })
  otpRecord.isUsed = true
  await otpRecord.save()
  user.email = normalizedEmail
  await user.save()
  return user.toObject({ transform: (_, ret) => { delete ret.passwordHash; return ret } })
}

const setTwoFactor = async (userId, { enabled }) => {
  const user = await User.findByIdAndUpdate(userId, { twoFactorEnabled: Boolean(enabled) }, { new: true }).select('-passwordHash')
  if (!user) throw Object.assign(new Error('User not found'), { statusCode: 404 })
  return user
}

const updateNotificationSettings = async (userId, settings) => {
  const user = await User.findById(userId)
  if (!user) throw Object.assign(new Error('User not found'), { statusCode: 404 })
  const currentSettings = user.notificationSettings?.toObject?.() || {}
  user.notificationSettings = {
    ...currentSettings,
    ...settings,
    sms: {
      ...(currentSettings.sms || {}),
      ...(settings?.sms || {})
    }
  }
  await user.save()
  return user.toObject({ transform: (_, ret) => { delete ret.passwordHash; return ret } })
}

const removeUserFromSharedTrips = async (userId) => {
  const sharedTrips = await Trip.find({ userId: { $ne: userId }, groupMembers: userId })
  for (const trip of sharedTrips) {
    trip.groupMembers = (trip.groupMembers || []).filter((memberId) => memberId.toString() !== userId.toString())
    trip.groupSize = Math.max(1, 1 + trip.groupMembers.length)
    trip.merged = trip.groupMembers.length > 0
    await trip.save()
  }
}

const runWithOptionalTransaction = async (work) => {
  let session = null

  try {
    session = await mongoose.startSession()
    session.startTransaction()
    const result = await work(session)
    await session.commitTransaction()
    return result
  } catch (error) {
    if (session?.inTransaction()) {
      await session.abortTransaction()
    }

    const transactionUnsupported = /Transaction numbers are only allowed|replica set|Transaction is not supported/i.test(error.message || '')
    if (!transactionUnsupported) throw error

    return work(null)
  } finally {
    await session?.endSession()
  }
}

const deleteMyAccount = async (userId, { password }) => {
  const user = await User.findById(userId)
  if (!user) throw Object.assign(new Error('User not found'), { statusCode: 404 })
  const ok = await bcrypt.compare(password, user.passwordHash)
  if (!ok) throw Object.assign(new Error('Password is incorrect'), { statusCode: 400 })

  const userTrips = await Trip.find({ userId }).select('_id')
  const userTripIds = userTrips.map((trip) => trip._id)
  const chatsToDelete = await Chat.find({
    $or: [{ participants: userId }, { tripId: { $in: userTripIds } }]
  }).select('_id')
  const chatIds = chatsToDelete.map((chat) => chat._id)
  const imageMessages = await Message.find({
    $or: [{ senderId: userId }, { chatId: { $in: chatIds } }],
    imageUrl: { $nin: [null, ''] }
  }).select('imageUrl')

  const impactedReviews = await Review.find({
    $or: [
      { reviewerId: userId },
      { revieweeId: userId },
      { tripId: { $in: userTripIds } }
    ]
  }).select('reviewerId revieweeId')

  const impactedUserIds = new Set()
  impactedReviews.forEach((review) => {
    ;[review.reviewerId, review.revieweeId].forEach((id) => {
      if (id && id.toString() !== userId.toString()) impactedUserIds.add(id.toString())
    })
  })

  const assetUrls = [
    user.photo,
    user.studentIdUrl,
    ...imageMessages.map((message) => message.imageUrl).filter(Boolean),
  ].filter(Boolean)

  await runWithOptionalTransaction(async (session) => {
    const options = session ? { session } : undefined

    await Promise.all([
      TripAlert.deleteMany({ $or: [{ userId }, { tripId: { $in: userTripIds } }] }, options),
      Connection.deleteMany({ $or: [{ senderId: userId }, { receiverId: userId }, { tripId: { $in: userTripIds } }] }, options),
      Message.deleteMany({ $or: [{ senderId: userId }, { chatId: { $in: chatIds } }] }, options),
      Chat.deleteMany({ _id: { $in: chatIds } }, options),
      Review.deleteMany({ $or: [{ reviewerId: userId }, { revieweeId: userId }, { tripId: { $in: userTripIds } }] }, options),
      Report.deleteMany({ $or: [{ reportedBy: userId }, { reportedUser: userId }] }, options),
      Block.deleteMany({ $or: [{ blockerId: userId }, { blockedId: userId }] }, options),
      TrustScore.deleteMany({ userId }, options),
      OTP.deleteMany({ email: normalizeEmail(user.email) }, options),
      Trip.deleteMany({ userId }, options),
      User.updateMany(
        { $or: [{ blockedUsers: userId }, { blockedBy: userId }] },
        { $pull: { blockedUsers: userId, blockedBy: userId } },
        options
      ),
    ])

    if (session) {
      const sharedTrips = await Trip.find({ userId: { $ne: userId }, groupMembers: userId }).session(session)
      for (const trip of sharedTrips) {
        trip.groupMembers = (trip.groupMembers || []).filter((memberId) => memberId.toString() !== userId.toString())
        trip.groupSize = Math.max(1, 1 + trip.groupMembers.length)
        trip.merged = trip.groupMembers.length > 0
        await trip.save({ session })
      }
      await User.deleteOne({ _id: userId }, { session })
    } else {
      await removeUserFromSharedTrips(userId)
      await User.deleteOne({ _id: userId })
    }
  })

  await Promise.allSettled(assetUrls.map((url) => destroyCloudinaryAsset(url)))
  await Promise.all([...impactedUserIds].map((id) => recalculateTrustScore(id)))

  return { message: 'Account deleted successfully' }
}

module.exports = {
  getProfile,
  getPublicProfile,
  updateProfile,
  updatePreferences,
  updateProfilePhoto,
  uploadStudentId,
  submitReverification,
  changePassword,
  requestEmailChange,
  verifyEmailChange,
  setTwoFactor,
  updateNotificationSettings,
  deleteMyAccount,
  recalculateTrustScore,
}
