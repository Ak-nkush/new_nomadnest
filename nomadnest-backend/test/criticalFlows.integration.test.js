const test = require('node:test')
const assert = require('node:assert/strict')
const http = require('node:http')
const bcrypt = require('bcryptjs')
const mongoose = require('mongoose')

process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = process.env.JWT_SECRET || 'integration-test-secret'

const emailService = require('../src/utils/emailService')
const cloudinaryConfig = require('../src/config/cloudinary')

const sentEmails = []
const uploadedAssets = []
const destroyedAssets = []

emailService.sendOTPEmail = async (email, otp, name, options = {}) => {
  sentEmails.push({ email, otp, name, options })
}

cloudinaryConfig.uploadToCloudinary = async (buffer, folder) => {
  const secureUrl = `https://res.cloudinary.com/demo/image/upload/v1/nomadnest/${folder}/${Date.now()}-${uploadedAssets.length + 1}.png`
  uploadedAssets.push({ folder, size: buffer.length, secureUrl })
  return { secure_url: secureUrl }
}

cloudinaryConfig.destroyCloudinaryAsset = async (assetUrl) => {
  destroyedAssets.push(assetUrl)
  return { result: 'ok' }
}

const app = require('../src/app')
const { generateToken } = require('../src/utils/tokenHelper')
const User = require('../src/modules/users/user.model')
const OTP = require('../src/modules/auth/auth.model')
const Trip = require('../src/modules/trips/trip.model')
const TripAlert = require('../src/modules/safety/tripAlert.model')
const Chat = require('../src/modules/messages/chat.model')
const Message = require('../src/modules/messages/message.model')
const Review = require('../src/modules/reviews/review.model')
const Connection = require('../src/modules/connections/connection.model')
const Report = require('../src/modules/safety/report.model')
const Block = require('../src/modules/safety/block.model')
const TrustScore = require('../src/modules/reviews/trustScore.model')

const originalStartSession = mongoose.startSession

const stores = {
  users: new Map(),
  otps: [],
  trips: [],
  tripAlerts: [],
  chats: [],
  messages: [],
  reviews: [],
  connections: [],
  reports: [],
  blocks: [],
  trustScores: new Map(),
}

function cleanObject(doc) {
  const clone = { ...doc }
  delete clone.save
  delete clone.toObject
  return clone
}

function setNestedValue(target, path, value) {
  const keys = path.split('.')
  let current = target

  for (let index = 0; index < keys.length - 1; index += 1) {
    const key = keys[index]
    current[key] = current[key] && typeof current[key] === 'object' ? current[key] : {}
    current = current[key]
  }

  current[keys[keys.length - 1]] = value
}

function applyUpdates(target, updates) {
  Object.entries(updates || {}).forEach(([key, value]) => {
    if (key === '$set' && value && typeof value === 'object') {
      Object.entries(value).forEach(([nestedKey, nestedValue]) => {
        setNestedValue(target, nestedKey, nestedValue)
      })
      return
    }

    target[key] = value
  })
}

function attachDocMethods(storeName, doc, idField = '_id') {
  doc.toObject = ({ transform } = {}) => {
    const ret = cleanObject(doc)
    if (transform) transform(null, ret)
    return ret
  }
  doc.save = async () => {
    if (storeName instanceof Map) {
      storeName.set(String(doc[idField]), doc)
    } else {
      const index = storeName.findIndex((item) => String(item[idField]) === String(doc[idField]))
      if (index === -1) storeName.push(doc)
      else storeName[index] = doc
    }
    return doc
  }
  return doc
}

function makeQuery(result) {
  return {
    select: async () => result,
    sort: async () => result,
    limit: async () => result,
    skip: async () => result,
    populate: async () => result,
    lean: async () => JSON.parse(JSON.stringify(result)),
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
    catch: (reject) => Promise.resolve(result).catch(reject),
    finally: (handler) => Promise.resolve(result).finally(handler),
  }
}

function matches(doc, criteria = {}) {
  return Object.entries(criteria).every(([key, value]) => {
    if (key === '$or') return value.some((entry) => matches(doc, entry))

    const docValue = doc[key]
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      if ('$in' in value) {
        const values = value.$in.map(String)
        if (Array.isArray(docValue)) return docValue.some((entry) => values.includes(String(entry)))
        return values.includes(String(docValue))
      }
      if ('$nin' in value) {
        const values = value.$nin.map(String)
        if (Array.isArray(docValue)) return docValue.every((entry) => !values.includes(String(entry)))
        return !values.includes(String(docValue))
      }
      if ('$ne' in value) {
        return String(docValue) !== String(value.$ne)
      }
      if ('$gt' in value) {
        return new Date(docValue) > new Date(value.$gt)
      }
      if ('$gte' in value) {
        return new Date(docValue) >= new Date(value.$gte)
      }
      if ('$lte' in value) {
        return new Date(docValue) <= new Date(value.$lte)
      }
    }

    if (Array.isArray(docValue)) return docValue.some((entry) => String(entry) === String(value))
    return String(docValue) === String(value)
  })
}

function deleteMatching(store, criteria) {
  const originalLength = store.length
  for (let index = store.length - 1; index >= 0; index -= 1) {
    if (matches(store[index], criteria)) store.splice(index, 1)
  }
  return { deletedCount: originalLength - store.length }
}

function latestOtpFor(type, email) {
  return [...stores.otps]
    .filter((entry) => entry.type === type && entry.email === email)
    .sort((a, b) => b.createdAt - a.createdAt)[0]
}

async function createUser(overrides = {}) {
  const id = overrides._id || `user-${stores.users.size + 1}`
  const user = attachDocMethods(stores.users, {
    _id: id,
    name: 'Test Student',
    email: `student${stores.users.size + 1}@college.edu`,
    passwordHash: await bcrypt.hash('Password123!', 12),
    verificationLevel: 'emailVerified',
    twoFactorEnabled: false,
    isProfileComplete: true,
    isBanned: false,
    photo: null,
    studentIdUrl: null,
    studentIdStatus: 'notUploaded',
    studentIdSubmissionType: 'initial',
    verificationRequestedAt: null,
    verificationExpiresAt: null,
    emergencyContact: { name: 'Emergency', phone: '9999999999' },
    blockedUsers: [],
    blockedBy: [],
    notificationSettings: {},
    preferences: {},
    ...overrides,
  })
  stores.users.set(String(user._id), user)
  return user
}

function resetState() {
  stores.users.clear()
  stores.otps = []
  stores.trips = []
  stores.tripAlerts = []
  stores.chats = []
  stores.messages = []
  stores.reviews = []
  stores.connections = []
  stores.reports = []
  stores.blocks = []
  stores.trustScores.clear()
  sentEmails.length = 0
  uploadedAssets.length = 0
  destroyedAssets.length = 0
}

let server
let baseUrl

test.before(async () => {
  mongoose.startSession = async () => {
    throw new Error('Transaction numbers are only allowed on a replica set member or mongos')
  }

  User.findOne = async (criteria) => [...stores.users.values()].find((user) => matches(user, criteria)) || null
  User.findById = (id) => makeQuery(stores.users.get(String(id)) || null)
  User.findByIdAndUpdate = (id, updates) => {
    const user = stores.users.get(String(id))
    if (!user) return makeQuery(null)
    applyUpdates(user, updates)
    return makeQuery(user)
  }
  User.findOneAndUpdate = async (criteria, updates) => {
    const user = [...stores.users.values()].find((entry) => matches(entry, criteria))
    if (!user) return null
    applyUpdates(user, updates)
    return user
  }
  User.updateMany = async (criteria, update) => {
    for (const user of stores.users.values()) {
      if (!matches(user, criteria)) continue
      if (update.$pull) {
        Object.entries(update.$pull).forEach(([field, value]) => {
          user[field] = (user[field] || []).filter((entry) => String(entry) !== String(value))
        })
      }
    }
    return { acknowledged: true }
  }
  User.deleteOne = async (criteria) => {
    if (criteria._id) stores.users.delete(String(criteria._id))
    return { deletedCount: 1 }
  }

  OTP.create = async (data) => {
    const record = attachDocMethods(stores.otps, {
      _id: `otp-${stores.otps.length + 1}`,
      ...data,
      isUsed: data.isUsed || false,
      createdAt: new Date(),
    })
    stores.otps.push(record)
    return record
  }
  OTP.findOne = (criteria) => ({
    sort: async () => latestOtpFor(criteria.type, criteria.email)
      ? [...stores.otps]
          .filter((otp) => matches(otp, criteria))
          .sort((a, b) => b.createdAt - a.createdAt)[0] || null
      : null,
  })
  OTP.deleteMany = async (criteria) => deleteMatching(stores.otps, criteria)

  Trip.find = (criteria) => makeQuery(stores.trips.filter((trip) => matches(trip, criteria)))
  Trip.deleteMany = async (criteria) => deleteMatching(stores.trips, criteria)

  TripAlert.deleteMany = async (criteria) => deleteMatching(stores.tripAlerts, criteria)

  Chat.find = (criteria) => makeQuery(stores.chats.filter((chat) => matches(chat, criteria)))
  Chat.deleteMany = async (criteria) => deleteMatching(stores.chats, criteria)

  Message.find = (criteria) => makeQuery(stores.messages.filter((message) => matches(message, criteria)))
  Message.deleteMany = async (criteria) => deleteMatching(stores.messages, criteria)

  Review.find = (criteria) => makeQuery(stores.reviews.filter((review) => matches(review, criteria)))
  Review.deleteMany = async (criteria) => deleteMatching(stores.reviews, criteria)

  Connection.deleteMany = async (criteria) => deleteMatching(stores.connections, criteria)
  Report.deleteMany = async (criteria) => deleteMatching(stores.reports, criteria)
  Block.deleteMany = async (criteria) => deleteMatching(stores.blocks, criteria)

  TrustScore.deleteMany = async ({ userId }) => {
    stores.trustScores.delete(String(userId))
    return { deletedCount: 1 }
  }
  TrustScore.findOneAndUpdate = async ({ userId }, updates) => {
    stores.trustScores.set(String(userId), { userId, ...updates })
    return stores.trustScores.get(String(userId))
  }
  TrustScore.findOne = async ({ userId }) => stores.trustScores.get(String(userId)) || null

  server = http.createServer(app)
  await new Promise((resolve) => server.listen(0, resolve))
  const { port } = server.address()
  baseUrl = `http://127.0.0.1:${port}`
})

test.after(async () => {
  mongoose.startSession = originalStartSession
  await new Promise((resolve) => server.close(resolve))
})

async function request(path, { method = 'GET', token, body, headers = {} } = {}) {
  const requestHeaders = { ...headers }
  if (token) requestHeaders.Authorization = `Bearer ${token}`

  const options = { method, headers: requestHeaders }
  if (body !== undefined) {
    if (body instanceof FormData) {
      options.body = body
    } else {
      requestHeaders['Content-Type'] = 'application/json'
      options.body = JSON.stringify(body)
    }
  }

  const response = await fetch(`${baseUrl}${path}`, options)
  const json = await response.json()
  return { status: response.status, body: json }
}

test('POST /auth/login and POST /auth/verify-login-otp enforce 2FA end-to-end', async () => {
  resetState()
  const user = await createUser({
    email: 'traveller@college.edu',
    twoFactorEnabled: true,
  })

  const loginResponse = await request('/api/auth/login', {
    method: 'POST',
    body: { email: user.email, password: 'Password123!' },
  })

  assert.equal(loginResponse.status, 200)
  assert.equal(loginResponse.body.data.requiresOTP, true)
  assert.equal(loginResponse.body.data.otpType, 'loginTwoFactor')
  assert.equal(sentEmails.length, 1)

  const otp = sentEmails[0].otp
  const verifyResponse = await request('/api/auth/verify-login-otp', {
    method: 'POST',
    body: { email: user.email, otp },
  })

  assert.equal(verifyResponse.status, 200)
  assert.ok(verifyResponse.body.data.token)
  assert.equal(verifyResponse.body.data.user.email, user.email)
  assert.equal(latestOtpFor('loginTwoFactor', user.email).isUsed, true)
})

test('POST /users/me/reverification creates a dedicated annual re-verification request', async () => {
  resetState()
  const user = await createUser({
    verificationLevel: 'idVerified',
    studentIdStatus: 'approved',
    verificationExpiresAt: new Date(Date.now() + 86400000),
  })

  const form = new FormData()
  form.append('studentId', new Blob(['fake-image'], { type: 'image/png' }), 'student-id.png')

  const response = await request('/api/users/me/reverification', {
    method: 'POST',
    token: generateToken(user._id),
    body: form,
  })

  assert.equal(response.status, 200)
  assert.equal(response.body.data.studentIdStatus, 'pending')
  assert.equal(response.body.data.studentIdSubmissionType, 'reverification')
  assert.ok(response.body.data.verificationRequestedAt)
  assert.equal(uploadedAssets.length, 1)
})

test('DELETE /users/me removes linked records and performs best-effort asset cleanup', async () => {
  resetState()
  const user = await createUser({
    photo: 'https://res.cloudinary.com/demo/image/upload/v1/nomadnest/profile-photos/user-photo.png',
    studentIdUrl: 'https://res.cloudinary.com/demo/image/upload/v1/nomadnest/student-ids/user-id.png',
    blockedUsers: ['user-2'],
  })
  const otherUser = await createUser({
    _id: 'user-2',
    email: 'friend@college.edu',
    blockedBy: [user._id],
  })

  stores.otps.push(attachDocMethods(stores.otps, {
    _id: 'otp-delete-1',
    email: user.email,
    otp: 'hashed',
    type: 'emailVerification',
    isUsed: false,
    expiresAt: new Date(Date.now() + 600000),
    createdAt: new Date(),
  }))

  stores.trips.push(
    attachDocMethods(stores.trips, { _id: 'trip-1', userId: user._id, groupMembers: [], groupSize: 1, merged: false }),
    attachDocMethods(stores.trips, { _id: 'trip-2', userId: otherUser._id, groupMembers: [user._id], groupSize: 2, merged: true })
  )
  stores.tripAlerts.push({ _id: 'alert-1', userId: user._id, tripId: 'trip-1' })
  stores.chats.push({ _id: 'chat-1', participants: [user._id, otherUser._id], tripId: null })
  stores.messages.push({ _id: 'message-1', senderId: user._id, chatId: 'chat-1', imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/nomadnest/chat-images/message-image.png' })
  stores.reviews.push({ _id: 'review-1', reviewerId: user._id, revieweeId: otherUser._id, tripId: 'trip-1', overallRating: 5, isVisible: true })
  stores.connections.push({ _id: 'connection-1', senderId: user._id, receiverId: otherUser._id, tripId: 'trip-1' })
  stores.reports.push({ _id: 'report-1', reportedBy: user._id, reportedUser: otherUser._id })
  stores.blocks.push({ _id: 'block-1', blockerId: user._id, blockedId: otherUser._id })
  stores.trustScores.set(String(user._id), { userId: user._id, totalScore: 90 })

  const response = await request('/api/users/me', {
    method: 'DELETE',
    token: generateToken(user._id),
    body: { password: 'Password123!' },
  })

  assert.equal(response.status, 200)
  assert.equal(stores.users.has(String(user._id)), false)
  assert.equal(stores.trips.some((trip) => trip.userId === user._id), false)
  assert.equal(stores.connections.length, 0)
  assert.equal(stores.chats.length, 0)
  assert.equal(stores.messages.length, 0)
  assert.equal(stores.reports.length, 0)
  assert.equal(stores.blocks.length, 0)
  assert.equal(stores.otps.length, 0)
  assert.deepEqual(stores.trips.find((trip) => trip._id === 'trip-2').groupMembers, [])
  assert.equal(stores.trips.find((trip) => trip._id === 'trip-2').merged, false)
  assert.deepEqual(destroyedAssets.sort(), [
    'https://res.cloudinary.com/demo/image/upload/v1/nomadnest/chat-images/message-image.png',
    'https://res.cloudinary.com/demo/image/upload/v1/nomadnest/profile-photos/user-photo.png',
    'https://res.cloudinary.com/demo/image/upload/v1/nomadnest/student-ids/user-id.png',
  ].sort())
})

test('PUT /users/me/preferences accepts the accommodation values used by onboarding', async () => {
  resetState()
  const user = await createUser({
    preferences: {
      budget: 'moderate',
      travelStyle: 'leisure',
      accommodation: 'anything',
      personality: 'ambivert',
      interests: [],
      languages: [],
      genderPreference: 'any',
    },
  })

  const response = await request('/api/users/me/preferences', {
    method: 'PUT',
    token: generateToken(user._id),
    body: {
      accommodation: 'couchsurfing',
      budget: 'moderate',
      travelStyle: 'leisure',
      personality: 'ambivert',
      interests: ['food'],
      languages: ['English'],
      genderPreference: 'any',
    },
  })

  assert.equal(response.status, 200)
  assert.equal(response.body.data.preferences.accommodation, 'couchsurfing')
})

test('POST /users/me/email/request and POST /users/me/email/verify enforce institutional email change flow', async () => {
  resetState()
  const originalInstitutionDomains = process.env.INSTITUTION_EMAIL_DOMAINS
  process.env.INSTITUTION_EMAIL_DOMAINS = 'college.edu,campus.edu'
  const user = await createUser({ email: 'current@college.edu' })
  const newEmail = 'updated@campus.edu'

  try {
    const requestOtpResponse = await request('/api/users/me/email/request', {
      method: 'POST',
      token: generateToken(user._id),
      body: { newEmail },
    })

    assert.equal(requestOtpResponse.status, 200)
    assert.equal(sentEmails.length, 1)
    assert.equal(sentEmails[0].email, newEmail)

    const verifyResponse = await request('/api/users/me/email/verify', {
      method: 'POST',
      token: generateToken(user._id),
      body: { newEmail, otp: sentEmails[0].otp },
    })

    assert.equal(verifyResponse.status, 200)
    assert.equal(stores.users.get(String(user._id)).email, newEmail)
    assert.equal(latestOtpFor('emailVerification', newEmail).isUsed, true)
  } finally {
    process.env.INSTITUTION_EMAIL_DOMAINS = originalInstitutionDomains
  }
})
