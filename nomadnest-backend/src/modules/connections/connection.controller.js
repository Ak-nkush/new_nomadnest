const { asyncHandler } = require('../../middleware/errorMiddleware')
const connectionService = require('./connection.service')
const { SMS_TYPES, queueConditionalSMS } = require('../../utils/notificationService')

const sendRequest = asyncHandler(async (req, res) => {
  const { receiverId, tripId, compatibilityScore } = req.body
  const connection = await connectionService.sendRequest(req.user._id, receiverId, tripId, compatibilityScore)
  queueConditionalSMS(
    receiverId,
    SMS_TYPES.newConnectionRequest,
    'NomadNest: You have a new connection request. Open the app to review it.'
  )
  res.status(201).json({ success: true, message: 'Connection request sent', data: connection })
})

const getMyRequests = asyncHandler(async (req, res) => {
  const requests = await connectionService.getMyRequests(req.user._id)
  res.status(200).json({ success: true, data: requests })
})

const respondToRequest = asyncHandler(async (req, res) => {
  const { status } = req.body
  const connection = await connectionService.respondToRequest(req.params.connectionId, req.user._id, status)
  res.status(200).json({ success: true, message: `Request ${status}`, data: connection })
})

const getConnections = asyncHandler(async (req, res) => {
  const connections = await connectionService.getConnections(req.user._id)
  res.status(200).json({ success: true, data: connections })
})

const withdrawRequest = asyncHandler(async (req, res) => {
  const connection = await connectionService.withdrawRequest(req.params.connectionId, req.user._id)
  res.status(200).json({ success: true, message: 'Request withdrawn', data: connection })
})

const unmergeConnection = asyncHandler(async (req, res) => {
  const result = await connectionService.unmergeTripsForConnection(req.params.connectionId, req.user._id)
  res.status(200).json({ success: true, ...result })
})

module.exports = { sendRequest, getMyRequests, respondToRequest, getConnections, withdrawRequest, unmergeConnection }
