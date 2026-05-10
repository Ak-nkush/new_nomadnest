const { asyncHandler } = require('../../middleware/errorMiddleware')
const reviewService = require('./review.service')

const submitReview = asyncHandler(async (req, res) => {
  const review = await reviewService.submitReview(req.user._id, req.body)
  res.status(201).json({ success: true, message: 'Review submitted. It will be visible once both parties have reviewed.', data: review })
})

const getReviewsForUser = asyncHandler(async (req, res) => {
  const reviews = await reviewService.getReviewsForUser(req.params.userId)
  res.status(200).json({ success: true, data: reviews })
})

const getMyTrustScore = asyncHandler(async (req, res) => {
  const score = await reviewService.getMyTrustScore(req.user._id)
  res.status(200).json({ success: true, data: score })
})

const respondToReview = asyncHandler(async (req, res) => {
  const review = await reviewService.respondToReview(req.params.reviewId, req.user._id, req.body.response)
  res.status(200).json({ success: true, message: 'Response added', data: review })
})

const getPendingReviews = asyncHandler(async (req, res) => {
  const pending = await reviewService.getPendingReviews(req.user._id)
  res.status(200).json({ success: true, data: pending })
})

module.exports = { submitReview, getReviewsForUser, getMyTrustScore, respondToReview, getPendingReviews }