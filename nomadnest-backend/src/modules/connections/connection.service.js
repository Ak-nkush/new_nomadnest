const Connection = require('./connection.model')
const Chat = require('../messages/chat.model')
const Trip = require('../trips/trip.model')

const sendRequest = async (senderId, receiverId, tripId, compatibilityScore) => {
  const existing = await Connection.findOne({ senderId, receiverId, tripId })
  if (existing) {
    if (['pending', 'accepted'].includes(existing.status)) {
      throw Object.assign(new Error('Request already sent'), { statusCode: 400 })
    }
    existing.status = 'pending'
    existing.compatibilityScore = compatibilityScore
    await existing.save()
    return existing
  }

  const connection = await Connection.create({ senderId, receiverId, tripId, compatibilityScore })
  return connection
}

const getMyRequests = async (userId) => {
  const sent = await Connection.find({ senderId: userId })
    .populate('receiverId', 'name photo university verificationLevel course')
    .populate('tripId', 'origin destination purpose startDate endDate')
  const received = await Connection.find({ receiverId: userId })
    .populate('senderId', 'name photo university verificationLevel course')
    .populate('tripId', 'origin destination purpose startDate endDate')
  return { sent, received }
}

const respondToRequest = async (connectionId, userId, status) => {
  const connection = await Connection.findOne({ _id: connectionId, receiverId: userId, status: 'pending' })
  if (!connection) throw Object.assign(new Error('Request not found'), { statusCode: 404 })

  connection.status = status
  await connection.save()

  if (status === 'accepted') {
    const existingChat = await Chat.findOne({
      isGroup: false,
      participants: { $all: [connection.senderId, connection.receiverId] }
    })

    if (!existingChat) {
      await Chat.create({
        participants: [connection.senderId, connection.receiverId],
        isGroup: false
      })
    }
  }

  return connection
}

const getConnections = async (userId) => {
  const connections = await Connection.find({
    $or: [{ senderId: userId }, { receiverId: userId }],
    status: 'accepted'
  }).populate('senderId', 'name photo university verificationLevel')
    .populate('receiverId', 'name photo university verificationLevel')
    .populate('tripId', 'origin destination purpose startDate endDate merged groupMembers visibility')
  return connections
}

const withdrawRequest = async (connectionId, userId) => {
  const connection = await Connection.findOne({
    _id: connectionId,
    senderId: userId,
    status: 'pending',
  })

  if (!connection) throw Object.assign(new Error('Pending request not found'), { statusCode: 404 })

  connection.status = 'withdrawn'
  await connection.save()
  return connection
}

const unmergeTripsForConnection = async (connectionId, userId) => {
  const connection = await Connection.findOne({
    _id: connectionId,
    $or: [{ senderId: userId }, { receiverId: userId }],
    status: 'accepted',
  })

  if (!connection) throw Object.assign(new Error('Accepted connection not found'), { statusCode: 404 })

  const otherUserId = connection.senderId.toString() === userId.toString()
    ? connection.receiverId
    : connection.senderId

  const mergedTrips = await Trip.find({
    userId: { $in: [userId, otherUserId] },
    merged: true,
    groupMembers: { $all: [userId, otherUserId] },
  })

  if (mergedTrips.length === 0) {
    throw Object.assign(new Error('No merged trip found for this connection'), { statusCode: 404 })
  }

  const tripIds = mergedTrips.map((trip) => trip._id)

  await Trip.updateMany(
    { _id: { $in: tripIds } },
    {
      $set: {
        groupMembers: [],
        groupSize: 1,
        merged: false,
      },
    }
  )

  await Chat.deleteMany({
    isGroup: true,
    tripId: { $in: tripIds },
  })

  return { message: 'Trips unmerged successfully', tripIds }
}

module.exports = { sendRequest, getMyRequests, respondToRequest, getConnections, withdrawRequest, unmergeTripsForConnection }
