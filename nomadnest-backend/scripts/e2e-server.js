process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = process.env.JWT_SECRET || 'e2e-test-secret'
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d'
process.env.CLIENT_URL = process.env.CLIENT_URL || 'http://127.0.0.1:5173'

const http = require('node:http')

const { generateToken, generateAdminToken } = require('../src/utils/tokenHelper')
const User = require('../src/modules/users/user.model')

const authService = require('../src/modules/auth/auth.service')
const userService = require('../src/modules/users/user.service')
const tripService = require('../src/modules/trips/trip.service')
const connectionService = require('../src/modules/connections/connection.service')
const messageService = require('../src/modules/messages/message.service')
const reviewService = require('../src/modules/reviews/review.service')
const safetyService = require('../src/modules/safety/safety.service')
const adminService = require('../src/modules/admin/admin.service')
const socketHandler = require('../src/modules/messages/socket.handler')

const now = Date.now()
const day = 24 * 60 * 60 * 1000

const ids = {
  me: '507f1f77bcf86cd799439011',
  match: '507f1f77bcf86cd799439012',
  requester: '507f1f77bcf86cd799439013',
  blocked: '507f1f77bcf86cd799439014',
  trip: '507f1f77bcf86cd799439021',
  requesterTrip: '507f1f77bcf86cd799439022',
  connectionAccepted: '507f1f77bcf86cd799439031',
  connectionIncoming: '507f1f77bcf86cd799439032',
  connectionOutgoing: '507f1f77bcf86cd799439033',
  chat: '507f1f77bcf86cd799439041',
  alert: '507f1f77bcf86cd799439051',
  report: '507f1f77bcf86cd799439061',
}

const users = {
  [ids.me]: {
    _id: ids.me,
    id: ids.me,
    name: 'Aarav Sharma',
    email: 'student@college.edu',
    university: 'IIT Bombay',
    course: 'B.Tech Computer Science',
    yearOfStudy: '3rd',
    bio: 'Builder, traveller, and chai enthusiast.',
    photo: '',
    linkedIn: 'https://linkedin.com/in/aarav-sharma',
    verificationLevel: 'idVerified',
    studentIdStatus: 'approved',
    studentIdSubmissionType: 'initial',
    verificationRequestedAt: null,
    verificationExpiresAt: new Date(now + 120 * day).toISOString(),
    emergencyContact: {
      name: 'Priya Sharma',
      phone: '+919999999999',
      email: 'priya@example.com',
      relation: 'Mother',
    },
    tripVisibility: 'public',
    twoFactorEnabled: false,
    isProfileComplete: true,
    preferences: {
      budget: 'moderate',
      travelStyle: 'cultural',
      accommodation: 'hostel',
      personality: 'ambivert',
      interests: ['food', 'culture', 'photography'],
      languages: ['English', 'Hindi'],
      genderPreference: 'any',
    },
    notificationSettings: {
      tripStartEmail: true,
      tripEndEmail: true,
      overdueEmail: true,
      tripStartSMS: false,
      tripEndSMS: false,
      overdueSMS: true,
      connectionRequests: true,
      newMessages: true,
      reviewReminders: true,
      platformUpdates: false,
      sms: {
        newMatch: false,
        newConnectionRequest: false,
        newMessage: false,
        tripMergeRequest: false,
      },
    },
    createdAt: new Date(now - 45 * day).toISOString(),
  },
  [ids.match]: {
    _id: ids.match,
    id: ids.match,
    name: 'Neha Patel',
    email: 'neha@college.edu',
    university: 'NIT Surat',
    course: 'B.Tech Information Technology',
    yearOfStudy: '3rd',
    verificationLevel: 'fullyVerified',
    bio: 'Weekend explorer with a camera in hand.',
    photo: '',
    createdAt: new Date(now - 30 * day).toISOString(),
  },
  [ids.requester]: {
    _id: ids.requester,
    id: ids.requester,
    name: 'Rohan Mehta',
    email: 'rohan@college.edu',
    university: 'VIT Vellore',
    course: 'B.Tech Mechanical',
    yearOfStudy: '4th',
    verificationLevel: 'emailVerified',
    bio: 'Always up for a road trip.',
    photo: '',
    createdAt: new Date(now - 15 * day).toISOString(),
  },
  [ids.blocked]: {
    _id: ids.blocked,
    id: ids.blocked,
    name: 'Blocked User',
    email: 'blocked@college.edu',
    university: 'Unknown University',
    course: 'Student',
    yearOfStudy: '2nd',
    verificationLevel: 'unverified',
    createdAt: new Date(now - 5 * day).toISOString(),
  },
}

const trips = [
  {
    _id: ids.trip,
    userId: ids.me,
    origin: 'Pune',
    destination: 'Mumbai',
    startDate: new Date(now + 7 * day).toISOString(),
    endDate: new Date(now + 10 * day).toISOString(),
    purpose: 'internship',
    visibility: 'public',
    modeOfTravel: 'train',
    alertsEnabled: true,
    status: 'active',
    createdAt: new Date(now - 2 * day).toISOString(),
    checkpoints: ['Lonavala'],
    description: 'Travelling for a summer internship.',
  },
]

const matchResults = [
  {
    user: {
      _id: ids.match,
      name: users[ids.match].name,
      university: users[ids.match].university,
      course: users[ids.match].course,
      yearOfStudy: users[ids.match].yearOfStudy,
      verificationLevel: users[ids.match].verificationLevel,
      trustScore: { score: 88, badge: 'verifiedCompanion' },
      bio: users[ids.match].bio,
      preferences: {
        interests: ['food', 'culture', 'nature'],
        travelStyle: 'planned',
        budget: 'medium',
        languages: ['English', 'Hindi'],
      },
    },
    trip: {
      _id: '507f1f77bcf86cd799439023',
      destination: 'Mumbai',
      startDate: new Date(now + 7 * day).toISOString(),
      endDate: new Date(now + 9 * day).toISOString(),
      purpose: 'internship',
    },
    compatibilityScore: 92,
    breakdown: {
      purpose: 20,
      budget: 18,
      travelStyle: 12,
      interests: 12,
      personality: 8,
      accommodation: 8,
      languages: 5,
      trustScore: 5,
    },
  },
]

const connections = {
  received: [
    {
      _id: ids.connectionIncoming,
      senderId: {
        _id: ids.requester,
        name: users[ids.requester].name,
        university: users[ids.requester].university,
        course: users[ids.requester].course,
        verificationLevel: users[ids.requester].verificationLevel,
      },
      receiverId: { _id: ids.me },
      tripId: {
        _id: ids.requesterTrip,
        origin: 'Pune',
        destination: 'Mumbai',
        purpose: 'internship',
        startDate: new Date(now + 8 * day).toISOString(),
      },
      compatibilityScore: 78,
      status: 'pending',
      createdAt: new Date(now - 4 * 60 * 60 * 1000).toISOString(),
    },
  ],
  sent: [
    {
      _id: ids.connectionOutgoing,
      senderId: { _id: ids.me },
      receiverId: {
        _id: ids.match,
        name: users[ids.match].name,
        university: users[ids.match].university,
        course: users[ids.match].course,
        verificationLevel: users[ids.match].verificationLevel,
      },
      tripId: {
        _id: ids.trip,
        origin: 'Pune',
        destination: 'Mumbai',
        purpose: 'internship',
        startDate: new Date(now + 7 * day).toISOString(),
      },
      compatibilityScore: 92,
      status: 'pending',
      createdAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
    },
  ],
  accepted: [
    {
      _id: ids.connectionAccepted,
      senderId: { _id: ids.me },
      receiverId: {
        _id: ids.match,
        name: users[ids.match].name,
        university: users[ids.match].university,
        course: users[ids.match].course,
        verificationLevel: users[ids.match].verificationLevel,
      },
      tripId: {
        _id: ids.trip,
        origin: 'Pune',
        destination: 'Mumbai',
        startDate: new Date(now + 7 * day).toISOString(),
        endDate: new Date(now + 10 * day).toISOString(),
        purpose: 'internship',
        merged: false,
      },
      compatibilityScore: 92,
      status: 'accepted',
      createdAt: new Date(now - 1 * day).toISOString(),
    },
  ],
}

const chats = [
  {
    _id: ids.chat,
    participants: [
      { _id: ids.me, name: users[ids.me].name, university: users[ids.me].university, photo: '' },
      { _id: ids.match, name: users[ids.match].name, university: users[ids.match].university, photo: '' },
    ],
    isGroup: false,
    groupName: null,
    groupAdmin: null,
    tripId: ids.trip,
    lastMessage: { content: 'See you at the station!' },
    lastMessageAt: new Date(now - 20 * 60 * 1000).toISOString(),
    updatedAt: new Date(now - 20 * 60 * 1000).toISOString(),
  },
]

const messagesByChat = {
  [ids.chat]: [
    {
      _id: '507f1f77bcf86cd799439071',
      senderId: { _id: ids.match, name: users[ids.match].name },
      content: 'Hey Aarav! Train tickets booked.',
      type: 'text',
      readBy: [ids.match, ids.me],
      createdAt: new Date(now - 60 * 60 * 1000).toISOString(),
      chatId: ids.chat,
    },
    {
      _id: '507f1f77bcf86cd799439072',
      senderId: { _id: ids.me, name: users[ids.me].name },
      content: 'Perfect, see you at the station!',
      type: 'text',
      readBy: [ids.me],
      createdAt: new Date(now - 20 * 60 * 1000).toISOString(),
      chatId: ids.chat,
    },
  ],
}

const pendingReviews = []

const blockedUsers = [
  {
    _id: ids.blocked,
    name: users[ids.blocked].name,
    university: users[ids.blocked].university,
    verificationLevel: users[ids.blocked].verificationLevel,
  },
]

const reports = [
  {
    _id: ids.report,
    reason: 'harassment',
    description: 'Sent repeated rude messages.',
    status: 'pending',
    actionTaken: null,
    createdAt: new Date(now - 2 * day).toISOString(),
    updatedAt: new Date(now - 2 * day).toISOString(),
    reportedUserId: {
      _id: ids.blocked,
      name: users[ids.blocked].name,
      email: users[ids.blocked].email,
    },
    reporterId: {
      _id: ids.me,
      name: users[ids.me].name,
      email: users[ids.me].email,
    },
  },
]

const alerts = [
  {
    _id: ids.alert,
    tripId: { _id: ids.trip },
    isCheckedIn: false,
  },
]

const trustScore = {
  totalScore: 86,
  badge: 'verifiedCompanion',
}

const adminPayload = {
  id: '507f1f77bcf86cd799439099',
  name: 'NomadNest Admin',
  email: 'nomadadmin@gmail.com',
  role: 'superAdmin',
}

User.findById = (id) => ({
  select: async () => {
    const user = users[String(id)]
    return user ? { ...user } : null
  },
})

authService.login = async ({ email, password }) => {
  if (email?.trim().toLowerCase() !== users[ids.me].email || password !== 'Password123!') {
    throw new Error('Invalid email or password')
  }

  return {
    token: generateToken(ids.me),
    user: { ...users[ids.me] },
  }
}

authService.verifyLoginOTP = async () => {
  throw new Error('2FA is not enabled for the E2E test user')
}

userService.getProfile = async (userId) => ({ ...users[String(userId)] })
userService.updateProfile = async (userId, body) => {
  users[String(userId)] = {
    ...users[String(userId)],
    ...body,
    emergencyContact: body.emergencyContact || users[String(userId)].emergencyContact,
  }
  return { ...users[String(userId)] }
}
userService.updatePreferences = async (userId, body) => {
  users[String(userId)] = {
    ...users[String(userId)],
    preferences: { ...users[String(userId)].preferences, ...body },
  }
  return { ...users[String(userId)] }
}
userService.changePassword = async () => ({ message: 'Password updated successfully' })
userService.requestEmailChange = async () => ({ message: 'OTP sent' })
userService.verifyEmailChange = async (userId, { newEmail }) => {
  users[String(userId)] = { ...users[String(userId)], email: newEmail }
  return { ...users[String(userId)] }
}
userService.setTwoFactor = async (userId, { enabled }) => {
  users[String(userId)] = { ...users[String(userId)], twoFactorEnabled: enabled }
  return { ...users[String(userId)] }
}
userService.updateNotificationSettings = async (userId, body) => {
  users[String(userId)] = { ...users[String(userId)], notificationSettings: body }
  return { ...users[String(userId)] }
}
userService.submitReverification = async (userId) => {
  users[String(userId)] = {
    ...users[String(userId)],
    studentIdStatus: 'pending',
    studentIdSubmissionType: 'reverification',
    verificationRequestedAt: new Date().toISOString(),
  }
  return { ...users[String(userId)] }
}
userService.deleteMyAccount = async () => ({ message: 'Account deleted successfully' })

tripService.getMyTrips = async () => trips.map((trip) => ({ ...trip }))
tripService.getMatches = async () => matchResults.map((match) => ({ ...match }))
tripService.createTrip = async (userId, body) => {
  const trip = {
    _id: `507f1f77bcf86cd7994390${90 + trips.length}`,
    userId,
    status: 'active',
    createdAt: new Date().toISOString(),
    alertsEnabled: true,
    ...body,
  }
  trips.unshift(trip)
  return { ...trip }
}
tripService.updateTrip = async (tripId, userId, body) => {
  const index = trips.findIndex((trip) => trip._id === tripId && trip.userId === userId)
  if (index >= 0) trips[index] = { ...trips[index], ...body }
  return { ...trips[index] }
}

connectionService.getMyRequests = async () => ({
  received: connections.received.map((entry) => ({ ...entry })),
  sent: connections.sent.map((entry) => ({ ...entry })),
})
connectionService.getConnections = async () => connections.accepted.map((entry) => ({ ...entry }))
connectionService.sendRequest = async (senderId, receiverId, tripId, compatibilityScore) => {
  const newRequest = {
    _id: `507f1f77bcf86cd7994390${40 + connections.sent.length}`,
    senderId: { _id: senderId },
    receiverId: {
      _id: receiverId,
      name: users[receiverId]?.name || 'Unknown User',
      university: users[receiverId]?.university || 'Unknown University',
      course: users[receiverId]?.course || 'Student',
      verificationLevel: users[receiverId]?.verificationLevel || 'unverified',
    },
    tripId: trips.find((trip) => trip._id === tripId) || { _id: tripId },
    compatibilityScore,
    status: 'pending',
    createdAt: new Date().toISOString(),
  }
  connections.sent.unshift(newRequest)
  return { ...newRequest }
}

messageService.getMyChats = async () => chats.map((chat) => ({ ...chat }))
messageService.getChatMessages = async (chatId) => (messagesByChat[chatId] || []).map((message) => ({ ...message }))
messageService.sendMessage = async (chatId, userId, content) => {
  const message = {
    _id: `507f1f77bcf86cd7994390${80 + (messagesByChat[chatId]?.length || 0)}`,
    senderId: { _id: userId, name: users[userId]?.name || 'You' },
    content,
    type: 'text',
    readBy: [userId],
    createdAt: new Date().toISOString(),
    chatId,
  }
  messagesByChat[chatId] = [...(messagesByChat[chatId] || []), message]
  return { ...message }
}
messageService.createGroupChat = async (userId, tripId, groupName, participantIds) => {
  const chat = {
    _id: `507f1f77bcf86cd7994390${95 + chats.length}`,
    participants: [
      { _id: userId, name: users[userId]?.name, university: users[userId]?.university, photo: '' },
      ...participantIds.map((id) => ({
        _id: id,
        name: users[id]?.name || 'Unknown User',
        university: users[id]?.university || 'Unknown University',
        photo: '',
      })),
    ],
    isGroup: true,
    groupName,
    groupAdmin: userId,
    tripId,
    lastMessage: null,
    lastMessageAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  chats.unshift(chat)
  return { ...chat }
}

reviewService.getPendingReviews = async () => pendingReviews.slice()
reviewService.getMyTrustScore = async () => ({ ...trustScore })
reviewService.getReviewsForUser = async () => []
reviewService.submitReview = async (userId, body) => ({
  _id: '507f1f77bcf86cd799439081',
  reviewerId: userId,
  ...body,
})

safetyService.getMyAlerts = async () => alerts.map((alert) => ({ ...alert }))
safetyService.getBlockedUsers = async () => blockedUsers.map((user) => ({ ...user }))
safetyService.getMyReports = async () => reports.map((report) => ({ ...report }))
safetyService.unblockUser = async (userId, blockedId) => {
  const index = blockedUsers.findIndex((user) => user._id === blockedId)
  if (index >= 0) blockedUsers.splice(index, 1)
  return { message: `User ${blockedId} unblocked by ${userId}` }
}
safetyService.checkIn = async () => ({ message: 'Checked in successfully' })
safetyService.reportUser = async (userId, body) => ({
  _id: `507f1f77bcf86cd7994390${70 + reports.length}`,
  reportedBy: userId,
  ...body,
})

adminService.adminLogin = async ({ email, password }) => {
  if (email?.trim().toLowerCase() !== adminPayload.email || password !== 'admin@2026') {
    throw new Error('Invalid credentials')
  }
  return {
    token: generateAdminToken(adminPayload.id, adminPayload.role),
    admin: adminPayload,
  }
}
adminService.getPlatformStats = async () => ({
  users: { total: 4, verified: 3, banned: 0, newThisMonth: 2 },
  trips: { total: trips.length, active: 1, completed: 0 },
  connections: { total: 3, accepted: 1 },
  reviews: { total: 0 },
  pendingActions: { reports: 1, verifications: 1 },
  recentUsers: [users[ids.me], users[ids.match]].map((user) => ({
    _id: user._id,
    name: user.name,
    university: user.university,
    verificationLevel: user.verificationLevel,
    createdAt: user.createdAt,
    trustScore: user._id === ids.me ? 86 : 88,
  })),
})
adminService.getPendingVerifications = async () => ({
  users: [
    {
      _id: ids.requester,
      name: users[ids.requester].name,
      email: users[ids.requester].email,
      university: users[ids.requester].university,
      course: users[ids.requester].course,
      yearOfStudy: users[ids.requester].yearOfStudy,
      studentIdUrl: '',
      studentIdSubmissionType: 'initial',
      verificationRequestedAt: new Date(now - day).toISOString(),
      createdAt: users[ids.requester].createdAt,
      verificationLevel: users[ids.requester].verificationLevel,
      trustScore: 45,
    },
  ],
  total: 1,
  page: 1,
  totalPages: 1,
})
adminService.getAllReports = async ({ status } = {}) => ({
  reports: reports
    .filter((report) => !status || report.status === status)
    .map((report) => ({ ...report })),
  total: status ? reports.filter((report) => report.status === status).length : reports.length,
  page: 1,
  totalPages: 1,
})
adminService.getAllUsers = async () => ({
  users: Object.values(users).map((user) => ({
    _id: user._id,
    name: user.name,
    email: user.email,
    university: user.university,
    verificationLevel: user.verificationLevel,
    trustScore: user._id === ids.me ? 86 : user._id === ids.match ? 88 : 45,
    completedTrips: 0,
    isBanned: false,
    createdAt: user.createdAt,
  })),
  total: Object.keys(users).length,
  page: 1,
  totalPages: 1,
})
adminService.getUserDetail = async (userId) => ({
  user: {
    ...users[userId],
    trustScore: userId === ids.me ? 86 : 45,
    completedTrips: 0,
    isBanned: false,
  },
  trips: trips.filter((trip) => trip.userId === userId),
  reviews: [],
  reportsAgainst: reports.filter((report) => report.reportedUserId?._id === userId),
})
adminService.banUser = async (userId, banReason) => ({
  ...users[userId],
  isBanned: true,
  banReason,
})
adminService.unbanUser = async (userId) => ({
  ...users[userId],
  isBanned: false,
  banReason: null,
})
adminService.reviewStudentId = async (userId, { status }) => ({
  ...users[userId],
  studentIdStatus: status,
})
adminService.resolveReport = async (reportId, body) => ({
  ...(reports.find((report) => report._id === reportId) || reports[0]),
  ...body,
})

socketHandler.notifyGroupCreated = async () => {}

const app = require('../src/app')

const server = http.createServer((req, res) => {
  if (req.url === '/__health') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ ok: true }))
    return
  }

  app(req, res)
})
socketHandler.initSocket(server)

const port = Number(process.env.PORT || 5000)

server.listen(port, '127.0.0.1', () => {
  console.log(`NomadNest E2E backend running on http://127.0.0.1:${port}`)
})
