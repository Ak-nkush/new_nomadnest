const Review = require('./review.model')
const TrustScore = require('./trustScore.model')
const Trip = require('../trips/trip.model')
const Connection = require('../connections/connection.model')
const { recalculateTrustScore } = require('../users/user.service')

const submitReview = async (reviewerId, { tripId, revieweeId, reliability, communication, safety, friendliness, overallRating, text }) => {
  // Check they were on the same trip
  const trip = await Trip.findById(tripId)
  if (!trip) throw Object.assign(new Error('Trip not found'), { statusCode: 404 })

  const wasOnTrip = trip.userId.toString() === revieweeId ||
    (trip.groupMembers && trip.groupMembers.map(m => m.toString()).includes(revieweeId))

  // Also allow if they had an accepted connection for that trip
  const connection = await Connection.findOne({
    tripId,
    status: 'accepted',
    $or: [
      { senderId: reviewerId, receiverId: revieweeId },
      { senderId: revieweeId, receiverId: reviewerId }
    ]
  })

  if (!wasOnTrip && !connection) {
    throw Object.assign(new Error('You can only review someone you travelled with'), { statusCode: 403 })
  }

  const existing = await Review.findOne({ tripId, reviewerId, revieweeId })
  if (existing) throw Object.assign(new Error('You have already reviewed this person for this trip'), { statusCode: 400 })

  const review = await Review.create({
    tripId,
    reviewerId,
    revieweeId,
    reliability,
    communication,
    safety,
    friendliness,
    overallRating,
    text,
    isVisible: false // blind reveal — visible only after both parties review
  })

  // Check if the other party has also reviewed — if so, reveal both
  const reverseReview = await Review.findOne({ tripId, reviewerId: revieweeId, revieweeId: reviewerId })
  if (reverseReview) {
    await Review.updateMany(
      { tripId, $or: [{ reviewerId, revieweeId }, { reviewerId: revieweeId, revieweeId: reviewerId }] },
      { isVisible: true }
    )
    await recalculateTrustScore(revieweeId)
    await recalculateTrustScore(reviewerId)
  }

  return review
}

const getReviewsForUser = async (userId) => {
  const reviews = await Review.find({ revieweeId: userId, isVisible: true })
    .populate('reviewerId', 'name photo university verificationLevel')
    .populate('tripId', 'destination startDate endDate')
    .sort({ createdAt: -1 })
  return reviews
}

const getMyTrustScore = async (userId) => {
  let score = await TrustScore.findOne({ userId })
  if (!score) {
    await recalculateTrustScore(userId)
    score = await TrustScore.findOne({ userId })
  }
  return score
}

const respondToReview = async (reviewId, userId, response) => {
  const review = await Review.findOne({ _id: reviewId, revieweeId: userId, isVisible: true })
  if (!review) throw Object.assign(new Error('Review not found'), { statusCode: 404 })
  if (review.response) throw Object.assign(new Error('You have already responded to this review'), { statusCode: 400 })

  review.response = response
  await review.save()
  return review
}

const getPendingReviews = async (userId) => {
  const connections = await Connection.find({
    $or: [{ senderId: userId }, { receiverId: userId }],
    status: 'accepted',
  }).populate('tripId', '_id origin destination startDate endDate status createdAt')

  const pending = []

  for (const conn of connections) {
    const trip = conn.tripId
    if (!trip) continue

    const isCompleted = trip.status === 'completed' || new Date(trip.endDate) < new Date()
    if (!isCompleted) continue

    const otherUserId = conn.senderId.toString() === userId.toString()
      ? conn.receiverId.toString()
      : conn.senderId.toString()

    const alreadyReviewed = await Review.findOne({
      tripId: trip._id,
      reviewerId: userId,
      revieweeId: otherUserId,
    })

    if (!alreadyReviewed) {
      pending.push({
        trip: {
          _id: trip._id,
          origin: trip.origin,
          destination: trip.destination,
          startDate: trip.startDate,
          endDate: trip.endDate,
          status: 'completed',
          createdAt: trip.createdAt,
        },
        otherUserId,
        connectionId: conn._id,
      })
    }
  }

  return pending
}

module.exports = { submitReview, getReviewsForUser, getMyTrustScore, respondToReview, getPendingReviews }
