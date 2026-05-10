const express = require('express')

const router = express.Router()
const { protect } = require('../../middleware/authMiddleware')
const { createTrip, getMyTrips, getTripById, updateTrip, completeTrip, deleteTrip, getMatches, mergeTrips, unmergeTrips } = require('./trip.controller')

router.post('/', protect, createTrip)
router.get('/', protect, getMyTrips)
router.post('/merge', protect, mergeTrips)
router.post('/unmerge', protect, unmergeTrips)
router.get('/:tripId', protect, getTripById)
router.put('/:tripId', protect, updateTrip)
router.post('/:tripId/complete', protect, completeTrip)
router.delete('/:tripId', protect, deleteTrip)
router.get('/:tripId/matches', protect, getMatches)

module.exports = router
