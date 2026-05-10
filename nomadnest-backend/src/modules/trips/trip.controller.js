const mongoose = require('mongoose')
const { asyncHandler } = require('../../middleware/errorMiddleware')
const tripService = require('./trip.service')
const Trip = require('./trip.model')
const Chat = require('../messages/chat.model')
const socketHandler = require('../messages/socket.handler')
const { SMS_TYPES, queueConditionalSMS } = require('../../utils/notificationService')
const connectionService = require('../connections/connection.service')

const createTrip = asyncHandler(async (req, res) => {
  const trip = await tripService.createTrip(req.user._id, req.body)
  res.status(201).json({ success: true, message: 'Trip created successfully', data: trip })
})

const getMyTrips = asyncHandler(async (req, res) => {
  const trips = await tripService.getMyTrips(req.user._id)
  res.status(200).json({ success: true, data: trips })
})

const getTripById = asyncHandler(async (req, res) => {
  const trip = await tripService.getTripById(req.params.tripId, req.user._id)
  res.status(200).json({ success: true, data: trip })
})

const updateTrip = asyncHandler(async (req, res) => {
  const trip = await tripService.updateTrip(req.params.tripId, req.user._id, req.body)
  res.status(200).json({ success: true, message: 'Trip updated successfully', data: trip })
})

const completeTrip = asyncHandler(async (req, res) => {
  const trip = await tripService.transitionTripStatus(req.params.tripId, req.user._id, 'completed')
  res.status(200).json({
    success: true,
    message: 'Trip marked as completed',
    data: trip,
    reviewPromptReady: true,
  })
})

const deleteTrip = asyncHandler(async (req, res) => {
  const result = await tripService.deleteTrip(req.params.tripId, req.user._id)
  res.status(200).json({ success: true, ...result })
})

const getMatches = asyncHandler(async (req, res) => {
  const matches = await tripService.getMatches(req.user._id, req.params.tripId)
  res.status(200).json({ success: true, count: matches.length, data: matches })
})

const mergeTrips = asyncHandler(async (req, res) => {
  const { tripId, otherTripId, tripIds = [], members = [], groupName } = req.body

  const providedTripIds = [tripId, otherTripId, ...tripIds].filter(Boolean)
  const uniqueTripIds = [...new Set(providedTripIds.map(String))]

  if (uniqueTripIds.length !== 2) {
    res.status(400)
    throw new Error('Exactly two trip IDs are required to merge trips')
  }

  const invalidTripId = uniqueTripIds.find((id) => !mongoose.Types.ObjectId.isValid(id))
  if (invalidTripId) {
    res.status(400)
    throw new Error('Invalid trip ID provided')
  }

  if (!Array.isArray(members) || members.length < 2) {
    res.status(400)
    throw new Error('Merged member list must include at least two users')
  }

  const uniqueMemberIds = [...new Set(members.map(String).filter(Boolean))]

  if (!uniqueMemberIds.includes(req.user._id.toString())) {
    res.status(400)
    throw new Error('Authenticated user must be included in merged members')
  }

  if (uniqueMemberIds.length > 8) {
    res.status(400)
    throw new Error('Merged group can have max 8 members')
  }

  const invalidMemberId = uniqueMemberIds.find((id) => !mongoose.Types.ObjectId.isValid(id))
  if (invalidMemberId) {
    res.status(400)
    throw new Error('Invalid member ID provided')
  }

  const trips = await Trip.find({ _id: { $in: uniqueTripIds } })

  if (trips.length !== 2) {
    res.status(404)
    throw new Error('One or both trips were not found')
  }

  const ownsAtLeastOneTrip = trips.some((trip) => trip.userId.toString() === req.user._id.toString())
  if (!ownsAtLeastOneTrip) {
    res.status(403)
    throw new Error('You can only merge trips that include one of your own trips')
  }

  const tripOwners = trips.map((trip) => trip.userId.toString())
  const missingOwners = tripOwners.filter((ownerId) => !uniqueMemberIds.includes(ownerId))
  if (missingOwners.length > 0) {
    res.status(400)
    throw new Error('Merged member list must include both trip owners')
  }

  const primaryTrip = trips.find((trip) => trip.userId.toString() === req.user._id.toString()) || trips[0]
  const normalizedMemberIds = uniqueMemberIds.map((id) => new mongoose.Types.ObjectId(id))

  await Trip.updateMany(
    { _id: { $in: uniqueTripIds } },
    {
      $set: {
        groupMembers: normalizedMemberIds,
        groupSize: uniqueMemberIds.length,
        merged: true
      }
    }
  )

  const mergedTrips = await Trip.find({ _id: { $in: uniqueTripIds } })
    .populate('userId', 'name university')
    .populate('groupMembers', 'name university photo verificationLevel')

  const fallbackGroupName = `${primaryTrip.origin} to ${primaryTrip.destination} Group`
  const createdChat = await Chat.create({
    participants: normalizedMemberIds,
    isGroup: true,
    groupName: (groupName || fallbackGroupName).trim(),
    groupAdmin: req.user._id,
    tripId: primaryTrip._id,
    lastMessageAt: new Date()
  })

  const chat = await Chat.findById(createdChat._id)
    .populate('participants', 'name university photo')
    .populate('groupAdmin', 'name')
    .populate('tripId')

  if (typeof socketHandler.notifyGroupCreated === 'function') {
    await socketHandler.notifyGroupCreated(chat)
  }

  tripOwners
    .filter((ownerId) => ownerId !== req.user._id.toString())
    .forEach((ownerId) => {
      queueConditionalSMS(
        ownerId,
        SMS_TYPES.tripMergeRequest,
        `NomadNest: Your trip to ${primaryTrip.destination} has been merged into a group chat. Open the app to review the merged trip.`
      )
    })

  res.status(201).json({
    success: true,
    message: 'Trips merged successfully',
    data: {
      groupId: chat._id,
      chat,
      trips: mergedTrips,
      mergedMembers: uniqueMemberIds
    }
  })
})

const unmergeTrips = asyncHandler(async (req, res) => {
  const result = await connectionService.unmergeTripsForConnection(req.body.connectionId, req.user._id)
  res.status(200).json({ success: true, ...result })
})

module.exports = { createTrip, getMyTrips, getTripById, updateTrip, completeTrip, deleteTrip, getMatches, mergeTrips, unmergeTrips }
