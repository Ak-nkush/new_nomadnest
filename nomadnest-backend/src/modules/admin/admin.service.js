const bcrypt = require('bcryptjs')
const User = require('../users/user.model')
const Report = require('../safety/report.model')
const Trip = require('../trips/trip.model')
const Review = require('../reviews/review.model')
const Connection = require('../connections/connection.model')
const Message = require('../messages/message.model')
const TrustScore = require('../reviews/trustScore.model')
const Admin = require('./admin.model')
const InstitutionDomain = require('../institutionDomains/institutionDomain.model')
const InstitutionDomainReview = require('../institutionDomains/institutionDomainReview.model')
const { generateAdminToken } = require('../../utils/tokenHelper')

const SINGLE_ADMIN_NAME = process.env.ADMIN_NAME || 'NomadNest Admin'
const SINGLE_ADMIN_EMAIL = process.env.ADMIN_EMAIL?.trim().toLowerCase()
const SINGLE_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD

// ─── AUTH ─────────────────────────────────────────────────

const adminLogin = async ({ email, password }) => {
  const normalizedEmail = email?.trim().toLowerCase()
  const admin = await Admin.findOne({ email: normalizedEmail })
  if (!admin || !admin.isActive) {
    throw Object.assign(new Error('Invalid credentials or account disabled'), { statusCode: 401 })
  }

  const isMatch = await bcrypt.compare(password, admin.passwordHash)
  if (!isMatch) throw Object.assign(new Error('Invalid credentials'), { statusCode: 401 })

  const token = generateAdminToken(admin._id, admin.role)
  return { token, admin: { id: admin._id, name: admin.name, email: admin.email, role: admin.role } }
}

const createAdmin = async () => {
  throw Object.assign(new Error('Manual admin creation is disabled. Use the configured single admin account.'), { statusCode: 403 })
}

const ensureSingleAdmin = async () => {
  if (!SINGLE_ADMIN_EMAIL || !SINGLE_ADMIN_PASSWORD) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set to boot the backend')
  }

  const passwordHash = await bcrypt.hash(SINGLE_ADMIN_PASSWORD, 12)

  await Admin.deleteMany({ email: { $ne: SINGLE_ADMIN_EMAIL } })

  const admin = await Admin.findOne({ email: SINGLE_ADMIN_EMAIL })

  if (!admin) {
    await Admin.create({
      name: SINGLE_ADMIN_NAME,
      email: SINGLE_ADMIN_EMAIL,
      passwordHash,
      role: 'superAdmin',
      isActive: true,
    })
    return
  }

  admin.name = SINGLE_ADMIN_NAME
  admin.email = SINGLE_ADMIN_EMAIL
  admin.passwordHash = passwordHash
  admin.role = 'superAdmin'
  admin.isActive = true
  await admin.save()
}

// ─── USER MANAGEMENT ──────────────────────────────────────

const getAllUsers = async ({ page = 1, limit = 20, search = '', verificationFilter = '' }) => {
  const pageNumber = Number(page) || 1
  const limitNumber = Number(limit) || 20
  const query = {}

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { university: { $regex: search, $options: 'i' } }
    ]
  }

  if (verificationFilter) {
    query.verificationLevel = verificationFilter
  }

  const total = await User.countDocuments(query)
  const users = await User.find(query)
    .select('-passwordHash')
    .sort({ createdAt: -1 })
    .skip((pageNumber - 1) * limitNumber)
    .limit(limitNumber)

  const userIds = users.map((user) => user._id)
  const [trustScores, tripCounts] = await Promise.all([
    TrustScore.find({ userId: { $in: userIds } }).lean(),
    Trip.aggregate([
      { $match: { userId: { $in: userIds } } },
      { $group: { _id: '$userId', totalTrips: { $sum: 1 }, completedTrips: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } } } }
    ])
  ])

  const trustScoreMap = new Map(trustScores.map((score) => [String(score.userId), score]))
  const tripCountMap = new Map(tripCounts.map((item) => [String(item._id), item]))

  const enrichedUsers = users.map((user) => {
    const trust = trustScoreMap.get(String(user._id))
    const trips = tripCountMap.get(String(user._id))

    return {
      ...user.toObject(),
      trustScore: trust?.totalScore || 0,
      trustBadge: trust?.badge || 'newMember',
      trips: trips?.totalTrips || 0,
      completedTrips: trips?.completedTrips || 0,
    }
  })

  return { users: enrichedUsers, total, page: pageNumber, totalPages: Math.ceil(total / limitNumber) }
}

const getUserDetail = async (userId) => {
  const user = await User.findById(userId).select('-passwordHash')
  if (!user) throw Object.assign(new Error('User not found'), { statusCode: 404 })

  const trips = await Trip.find({ userId }).sort({ createdAt: -1 }).limit(10)
  const reviews = await Review.find({ revieweeId: userId, isVisible: true })
    .populate('reviewerId', 'name photo')

  const reportsAgainstRaw = await Report.find({ reportedUser: userId })
    .populate('reportedBy', 'name email')

  const trustScore = await TrustScore.findOne({ userId }).lean()

  const reportsAgainst = reportsAgainstRaw.map((report) => {
    const obj = report.toObject()
    return {
      ...obj,
      reporterId: obj.reportedBy,
      reportedUserId: obj.reportedUser,
    }
  })

  return {
    user: {
      ...user.toObject(),
      trustScore: trustScore?.totalScore || 0,
      trustBadge: trustScore?.badge || 'newMember',
    },
    trips,
    reviews,
    reportsAgainst,
  }
}

const banUser = async (userId, banReason) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { isBanned: true, banReason },
    { new: true }
  ).select('-passwordHash')

  if (!user) throw Object.assign(new Error('User not found'), { statusCode: 404 })
  return user
}

const unbanUser = async (userId) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { isBanned: false, banReason: null },
    { new: true }
  ).select('-passwordHash')

  if (!user) throw Object.assign(new Error('User not found'), { statusCode: 404 })
  return user
}

// ─── STUDENT ID VERIFICATION ──────────────────────────────

const getPendingVerifications = async ({ page = 1, limit = 20 }) => {
  const total = await User.countDocuments({ studentIdStatus: 'pending' })
  const users = await User.find({ studentIdStatus: 'pending' })
    .select('name email photo university course yearOfStudy studentIdUrl studentIdStatus studentIdSubmissionType verificationRequestedAt createdAt')
    .sort({ createdAt: 1 })
    .skip((page - 1) * limit)
    .limit(Number(limit))

  return { users, total, page: Number(page), totalPages: Math.ceil(total / limit) }
}

const reviewStudentId = async (userId, { status, adminNote }) => {
  if (!['approved', 'rejected'].includes(status)) {
    throw Object.assign(new Error('Status must be approved or rejected'), { statusCode: 400 })
  }

  const updateData = { studentIdStatus: status, verificationRequestedAt: null }

  if (status === 'approved') {
    updateData.verificationLevel = 'idVerified'
    // Set 1-year expiry — cron will downgrade and notify user when this lapses
    const expiry = new Date()
    expiry.setFullYear(expiry.getFullYear() + 1)
    updateData.verificationExpiresAt = expiry
    updateData.lastVerificationApprovedAt = new Date()
  } else {
    updateData.verificationLevel = 'emailVerified'
  }

  const user = await User.findByIdAndUpdate(userId, updateData, { new: true }).select('-passwordHash')
  if (!user) throw Object.assign(new Error('User not found'), { statusCode: 404 })

  return user
}

// ─── REPORTS MANAGEMENT ───────────────────────────────────

const getInstitutionDomains = async ({ page = 1, limit = 20, search = '', status = '' }) => {
  const pageNumber = Number(page) || 1
  const limitNumber = Number(limit) || 20
  const query = {}

  if (status) query.status = status
  if (search) {
    query.$or = [
      { domain: { $regex: search, $options: 'i' } },
      { institutionName: { $regex: search, $options: 'i' } },
    ]
  }

  const total = await InstitutionDomain.countDocuments(query)
  const domains = await InstitutionDomain.find(query)
    .sort({ updatedAt: -1, createdAt: -1 })
    .skip((pageNumber - 1) * limitNumber)
    .limit(limitNumber)
    .lean()

  return { domains, total, page: pageNumber, totalPages: Math.ceil(total / limitNumber) }
}

const getInstitutionDomainReviews = async ({ page = 1, limit = 20, search = '', status = 'pending' }) => {
  const pageNumber = Number(page) || 1
  const limitNumber = Number(limit) || 20
  const query = {}

  if (status) query.status = status
  if (search) {
    query.$or = [
      { domain: { $regex: search, $options: 'i' } },
      { sampleEmail: { $regex: search, $options: 'i' } },
      { claimedInstitutionName: { $regex: search, $options: 'i' } },
    ]
  }

  const total = await InstitutionDomainReview.countDocuments(query)
  const reviews = await InstitutionDomainReview.find(query)
    .sort({ updatedAt: -1, createdAt: -1 })
    .skip((pageNumber - 1) * limitNumber)
    .limit(limitNumber)
    .lean()

  return { reviews, total, page: pageNumber, totalPages: Math.ceil(total / limitNumber) }
}

const createInstitutionDomain = async (adminId, { domain, institutionName, status = 'approved', notes = '' }) => {
  const normalizedDomain = domain?.trim().toLowerCase()

  if (!normalizedDomain || !normalizedDomain.includes('.')) {
    throw Object.assign(new Error('A valid institution domain is required'), { statusCode: 400 })
  }
  if (!institutionName?.trim()) {
    throw Object.assign(new Error('Institution name is required'), { statusCode: 400 })
  }
  if (!['approved', 'rejected'].includes(status)) {
    throw Object.assign(new Error('Status must be approved or rejected'), { statusCode: 400 })
  }

  const institutionDomain = await InstitutionDomain.findOneAndUpdate(
    { domain: normalizedDomain },
    {
      domain: normalizedDomain,
      institutionName: institutionName.trim(),
      status,
      notes,
      source: 'manual',
      reviewedBy: adminId || null,
      reviewedAt: new Date(),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  )

  await InstitutionDomainReview.findOneAndUpdate(
    { domain: normalizedDomain },
    {
      domain: normalizedDomain,
      status,
      adminNotes: notes,
      reviewedBy: adminId || null,
      reviewedAt: new Date(),
      claimedInstitutionName: institutionName.trim(),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  )

  return institutionDomain
}

const reviewInstitutionDomain = async (reviewId, adminId, { status, institutionName = '', adminNotes = '' }) => {
  if (!['approved', 'rejected'].includes(status)) {
    throw Object.assign(new Error('Status must be approved or rejected'), { statusCode: 400 })
  }

  const review = await InstitutionDomainReview.findById(reviewId)
  if (!review) throw Object.assign(new Error('Institution domain review not found'), { statusCode: 404 })

  const resolvedInstitutionName = institutionName?.trim() || review.claimedInstitutionName?.trim()
  if (status === 'approved' && !resolvedInstitutionName) {
    throw Object.assign(new Error('Institution name is required to approve a domain'), { statusCode: 400 })
  }

  review.status = status
  review.claimedInstitutionName = resolvedInstitutionName || review.claimedInstitutionName
  review.adminNotes = adminNotes
  review.reviewedBy = adminId || null
  review.reviewedAt = new Date()
  await review.save()

  const institutionDomain = await InstitutionDomain.findOneAndUpdate(
    { domain: review.domain },
    {
      domain: review.domain,
      institutionName: resolvedInstitutionName || review.claimedInstitutionName || review.domain,
      status,
      notes: adminNotes,
      source: review.source || 'review',
      reviewedBy: adminId || null,
      reviewedAt: new Date(),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  )

  return {
    review: review.toObject(),
    domain: institutionDomain.toObject(),
  }
}

const getAllReports = async ({ page = 1, limit = 20, status = '' }) => {
  const query = status ? { status } : {}

  const total = await Report.countDocuments(query)
  const reportsRaw = await Report.find(query)
    .populate('reportedBy', 'name email photo')
    .populate('reportedUser', 'name email photo isBanned')
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(Number(limit))

  const reports = reportsRaw.map((report) => {
    const obj = report.toObject()
    return {
      ...obj,
      reporterId: obj.reportedBy,
      reportedUserId: obj.reportedUser,
    }
  })

  return { reports, total, page: Number(page), totalPages: Math.ceil(total / limit) }
}

const resolveReport = async (reportId, { status, adminNote, actionTaken }) => {
  if (!['underReview', 'reviewed', 'resolved', 'dismissed'].includes(status)) {
    throw Object.assign(new Error('Invalid status'), { statusCode: 400 })
  }

  const report = await Report.findByIdAndUpdate(
    reportId,
    { status, adminNote, actionTaken: actionTaken || null },
    { new: true }
  ).populate('reportedBy', 'name email').populate('reportedUser', 'name email')

  if (!report) throw Object.assign(new Error('Report not found'), { statusCode: 404 })

  if (actionTaken === 'banned' || actionTaken === 'suspended') {
    await User.findByIdAndUpdate(report.reportedUser?._id || report.reportedUser, {
      isBanned: true,
      banReason: adminNote || (actionTaken === 'banned' ? 'Banned after report review' : 'Suspended after report review'),
    })
  }

  const obj = report.toObject()
  return {
    ...obj,
    reporterId: obj.reportedBy,
    reportedUserId: obj.reportedUser,
  }
}

// ─── PLATFORM STATS ───────────────────────────────────────

const getPlatformStats = async () => {
  const [
    totalUsers,
    verifiedUsers,
    bannedUsers,
    totalTrips,
    activeTrips,
    completedTrips,
    totalConnections,
    acceptedConnections,
    totalReviews,
    totalMessages,
    totalReports,
    pendingReports,
    pendingVerifications,
    pendingDomainReviews,
    newUsersThisMonth,
    recentUsersRaw,
    verificationBreakdownRaw,
    topUniversitiesRaw,
    tripPurposeRaw,
    trustBadgeRaw,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ verificationLevel: { $in: ['emailVerified', 'idVerified', 'fullyVerified'] } }),
    User.countDocuments({ isBanned: true }),
    Trip.countDocuments(),
    Trip.countDocuments({ status: 'active' }),
    Trip.countDocuments({ status: 'completed' }),
    Connection.countDocuments(),
    Connection.countDocuments({ status: 'accepted' }),
    Review.countDocuments({ isVisible: true }),
    Message.countDocuments(),
    Report.countDocuments(),
    Report.countDocuments({ status: 'pending' }),
    User.countDocuments({ studentIdStatus: 'pending' }),
    InstitutionDomainReview.countDocuments({ status: 'pending' }),
    User.countDocuments({
      createdAt: { $gte: new Date(new Date().setDate(1)) }
    }),
    User.find({})
      .select('name email university verificationLevel createdAt')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    User.aggregate([
      { $group: { _id: '$verificationLevel', count: { $sum: 1 } } }
    ]),
    User.aggregate([
      { $match: { university: { $nin: ['', null] } } },
      { $group: { _id: '$university', students: { $sum: 1 } } },
      { $sort: { students: -1, _id: 1 } },
      { $limit: 8 }
    ]),
    Trip.aggregate([
      { $group: { _id: '$purpose', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } }
    ]),
    TrustScore.aggregate([
      { $group: { _id: '$badge', count: { $sum: 1 } } }
    ]),
  ])

  const trustScoresRaw = await TrustScore.find({
    userId: { $in: recentUsersRaw.map((user) => user._id) }
  }).lean()

  const trustScoreMap = new Map(trustScoresRaw.map((score) => [String(score.userId), score]))

  const verificationBreakdown = {
    unverified: 0,
    emailVerified: 0,
    idVerified: 0,
    fullyVerified: 0,
  }
  verificationBreakdownRaw.forEach((item) => {
    verificationBreakdown[item._id] = item.count
  })

  const badgeBreakdown = {
    verifiedCompanion: 0,
    trustedTraveller: 0,
    buildingTrust: 0,
    newMember: 0,
  }
  trustBadgeRaw.forEach((item) => {
    badgeBreakdown[item._id] = item.count
  })

  const recentUsers = recentUsersRaw.map((user) => {
    const trust = trustScoreMap.get(String(user._id))
    return {
      ...user,
      trustScore: trust?.totalScore || 0,
      trustBadge: trust?.badge || 'newMember',
    }
  })

  return {
    users: { total: totalUsers, verified: verifiedUsers, banned: bannedUsers, newThisMonth: newUsersThisMonth },
    trips: { total: totalTrips, active: activeTrips, completed: completedTrips },
    connections: { total: totalConnections, accepted: acceptedConnections },
    reviews: { total: totalReviews },
    pendingActions: {
      reports: pendingReports,
      verifications: pendingVerifications,
      domainReviews: pendingDomainReviews,
    },
    verificationBreakdown,
    badgeBreakdown,
    tripPurposeBreakdown: tripPurposeRaw.map((item) => ({ purpose: item._id, count: item.count })),
    topUniversities: topUniversitiesRaw.map((item) => ({ university: item._id, students: item.students })),
    recentUsers,
    platformActivity: {
      registrations: totalUsers,
      tripsPosted: totalTrips,
      connectionsMade: totalConnections,
      messagesSent: totalMessages,
      reviewsSubmitted: totalReviews,
      reportsFiled: totalReports,
      accountsBanned: bannedUsers,
    }
  }
}

module.exports = {
  adminLogin,
  createAdmin,
  ensureSingleAdmin,
  getAllUsers,
  getUserDetail,
  banUser,
  unbanUser,
  getPendingVerifications,
  reviewStudentId,
  getInstitutionDomains,
  getInstitutionDomainReviews,
  createInstitutionDomain,
  reviewInstitutionDomain,
  getAllReports,
  resolveReport,
  getPlatformStats
}
