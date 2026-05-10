const express = require('express')
const router = express.Router()
const { protect } = require('../../middleware/authMiddleware')
const { sendRequest, getMyRequests, respondToRequest, getConnections, withdrawRequest, unmergeConnection } = require('./connection.controller')

router.post('/', protect, sendRequest)
router.get('/', protect, getConnections)
router.get('/requests', protect, getMyRequests)
router.put('/:connectionId/withdraw', protect, withdrawRequest)
router.put('/:connectionId/unmerge', protect, unmergeConnection)
router.put('/:connectionId/respond', protect, respondToRequest)

module.exports = router
