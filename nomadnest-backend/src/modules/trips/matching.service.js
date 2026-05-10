const User = require('../users/user.model')
const Trip = require('./trip.model')
const TrustScore = require('../reviews/trustScore.model')
const { SMS_TYPES, queueConditionalSMS } = require('../../utils/notificationService')
const Connection = require('../connections/connection.model')

const purposeGroups = {
  internship: ['internship', 'fellowship', 'studyExchange'],
  fieldVisit: ['fieldVisit', 'casualTrip'],
  fellowship: ['internship', 'fellowship', 'studyExchange'],
  homeVisit: ['homeVisit', 'casualTrip'],
  casualTrip: ['casualTrip', 'homeVisit', 'fieldVisit'],
  studyExchange: ['studyExchange', 'internship', 'fellowship'],
  gapYear: ['gapYear', 'casualTrip']
}

const budgetLevels = { budget: 0, moderate: 1, comfort: 2, luxury: 3 }
const notifiedMatches = new Map()

const personalityCompatibility = {
  introvert: { introvert: 10, ambivert: 5, extrovert: 0 },
  extrovert: { extrovert: 10, ambivert: 5, introvert: 0 },
  ambivert: { introvert: 5, extrovert: 5, ambivert: 10 }
}

const calculateCompatibility = (userA, userB, tripA, tripB) => {
  let score = 0
  const breakdown = {}

  // 1. Travel Purpose — 20 pts
  if (tripA.purpose === tripB.purpose) {
    breakdown.purpose = 20
  } else if (purposeGroups[tripA.purpose]?.includes(tripB.purpose)) {
    breakdown.purpose = 10
  } else {
    breakdown.purpose = 0
  }

  // 2. Budget — 20 pts
  const budgetDiff = Math.abs(budgetLevels[userA.preferences.budget] - budgetLevels[userB.preferences.budget])
  if (budgetDiff === 0) breakdown.budget = 20
  else if (budgetDiff === 1) breakdown.budget = 10
  else breakdown.budget = 0

  // 3. Travel Style — 15 pts
  breakdown.travelStyle = userA.preferences.travelStyle === userB.preferences.travelStyle ? 15 : 0

  // 4. Shared Interests — 15 pts
  const sharedInterests = userA.preferences.interests.filter(i => userB.preferences.interests.includes(i))
  breakdown.interests = Math.min(sharedInterests.length * 3, 15)

  // 5. Personality — 10 pts
  breakdown.personality = personalityCompatibility[userA.preferences.personality]?.[userB.preferences.personality] ?? 5

  // 6. Accommodation — 10 pts
  breakdown.accommodation = userA.preferences.accommodation === userB.preferences.accommodation ? 10 : 0

  // 7. Languages — 5 pts
  const sharedLanguages = userA.preferences.languages.filter(l => userB.preferences.languages.includes(l))
  breakdown.languages = sharedLanguages.length > 0 ? 5 : 0

  // 8. Trust Score — 5 pts
  const badge = userB.trustScore?.badge || 'newMember'
  const trustPoints = { verifiedCompanion: 5, trustedTraveller: 3, buildingTrust: 1, newMember: 0 }
  breakdown.trustScore = trustPoints[badge] || 0

  score = Object.values(breakdown).reduce((a, b) => a + b, 0)
  return { score, breakdown }
}

const notifyNewMatch = (userId, currentTrip, otherTrip, score) => {
  const cacheKey = `${userId}:${currentTrip._id}:${otherTrip._id}`
  const now = Date.now()
  const lastSentAt = notifiedMatches.get(cacheKey)

  // Avoid repeated SMS when the same match list is fetched multiple times in a short window.
  if (lastSentAt && now - lastSentAt < 6 * 60 * 60 * 1000) {
    return
  }

  notifiedMatches.set(cacheKey, now)
  queueConditionalSMS(
    userId,
    SMS_TYPES.newMatch,
    `NomadNest: New match found for your ${currentTrip.destination} trip. Compatibility score ${score}. Open the app to view details.`
  )
}

const findMatches = async (userId, tripId) => {
  const currentUser = await User.findById(userId).select('preferences gender blockedUsers blockedBy')
  const currentTrip = await Trip.findById(tripId)

  if (!currentTrip || currentTrip.userId.toString() !== userId.toString()) {
    throw Object.assign(new Error('Trip not found'), { statusCode: 404 })
  }

  const excludedUserIds = [
    ...(currentUser?.blockedUsers || []),
    ...(currentUser?.blockedBy || []),
  ].map((id) => id.toString())

  // Find overlapping trips
  const overlappingTrips = await Trip.find({
    userId: { $ne: userId, $nin: excludedUserIds },
    destination: { $regex: new RegExp(currentTrip.destination, 'i') },
    startDate: { $lte: currentTrip.endDate },
    endDate: { $gte: currentTrip.startDate },
    status: 'active'
  }).populate('userId')

  // Gender preference filter
  const filteredTrips = overlappingTrips.filter(trip => {
    const other = trip.userId
    if (!other) return false

    const myPref = currentUser.preferences.genderPreference
    const theirPref = other.preferences?.genderPreference

    if (myPref !== 'any' && other.gender && other.gender !== myPref) return false
    if (theirPref !== 'any' && currentUser.gender && currentUser.gender !== theirPref) return false

    return true
  })

  // Get trust scores for all candidates
  const candidateIds = filteredTrips.map(t => t.userId._id)
  const acceptedConnections = await Connection.find({
    status: 'accepted',
    $or: [
      { senderId: userId, receiverId: { $in: candidateIds } },
      { receiverId: userId, senderId: { $in: candidateIds } },
    ],
  }).select('senderId receiverId')
  const connectedUserIds = new Set(
    acceptedConnections.map((connection) =>
      connection.senderId.toString() === userId.toString()
        ? connection.receiverId.toString()
        : connection.senderId.toString()
    )
  )

  const visibilityFilteredTrips = filteredTrips.filter((trip) => {
    const visibility = trip.visibility || 'public'
    const otherId = trip.userId?._id?.toString()
    if (!otherId) return false
    if (visibility === 'private') return false
    if (visibility === 'connectionsOnly') return connectedUserIds.has(otherId)
    return true
  })

  const trustScores = await TrustScore.find({ userId: { $in: candidateIds } })
  const trustScoreMap = {}
  trustScores.forEach(ts => { trustScoreMap[ts.userId.toString()] = ts })

  // Calculate compatibility scores
  const matches = []
  for (const trip of visibilityFilteredTrips) {
    const otherUser = trip.userId
    otherUser.trustScore = trustScoreMap[otherUser._id.toString()]

    const { score, breakdown } = calculateCompatibility(currentUser, otherUser, currentTrip, trip)

    if (score >= 40) {
      notifyNewMatch(otherUser._id, trip, currentTrip, score)
      matches.push({
        user: {
          _id: otherUser._id,
          name: otherUser.name,
          photo: otherUser.photo,
          bio: otherUser.bio,
          course: otherUser.course,
          university: otherUser.university,
          verificationLevel: otherUser.verificationLevel,
          trustScore: otherUser.trustScore
        },
        trip: {
          _id: trip._id,
          destination: trip.destination,
          startDate: trip.startDate,
          endDate: trip.endDate,
          purpose: trip.purpose
        },
        compatibilityScore: score,
        breakdown
      })
    }
  }

  matches.sort((a, b) => b.compatibilityScore - a.compatibilityScore)
  return matches
}

module.exports = { findMatches, calculateCompatibility }
