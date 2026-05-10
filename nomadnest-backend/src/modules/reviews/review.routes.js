const express = require('express')
const router = express.Router()
const { protect } = require('../../middleware/authMiddleware')
const { submitReview, getReviewsForUser, getMyTrustScore, respondToReview, getPendingReviews } = require('./review.controller')

router.post('/', protect, submitReview)
router.get('/my-trust-score', protect, getMyTrustScore)
router.get('/pending', protect, getPendingReviews)
router.get('/user/:userId', protect, getReviewsForUser)
router.put('/:reviewId/respond', protect, respondToReview)

module.exports = router