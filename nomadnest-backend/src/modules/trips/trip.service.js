const Trip = require('./trip.model')
const { findMatches } = require('./matching.service')
const User = require('../users/user.model')
const safetyService = require('../safety/safety.service')

const autoCompleteTripsForUser = async (userId) => {
  await Trip.updateMany(
    {
      $or: [{ userId }, { groupMembers: userId }],
      status: 'active',
      endDate: { $lt: new Date() },
    },
    { $set: { status: 'completed' } }
  )
}

const createTrip = async (userId, tripData) => {
  const user = await User.findById(userId).select('tripVisibility')
  const trip = await Trip.create({
    userId,
    ...tripData,
    visibility: tripData.visibility || user?.tripVisibility || 'public',
  })
  await safetyService.syncTripAlertsForTrip(userId, trip)
  return trip
}

const getMyTrips = async (userId) => {
  await autoCompleteTripsForUser(userId)
  const trips = await Trip.find({
    $or: [{ userId }, { groupMembers: userId }]
  }).sort({ startDate: 1 })
  return trips
}

const getTripById = async (tripId, userId) => {
  const trip = await Trip.findById(tripId)
  if (!trip) throw Object.assign(new Error('Trip not found'), { statusCode: 404 })
  if (trip.status === 'active' && new Date(trip.endDate) < new Date()) {
    trip.status = 'completed'
    await trip.save()
  }
  return trip
}

const updateTrip = async (tripId, userId, updates) => {
  const trip = await Trip.findOne({ _id: tripId, userId })
  if (!trip) throw Object.assign(new Error('Trip not found or unauthorized'), { statusCode: 404 })

  const allowedFields = ['origin', 'destination', 'startDate', 'endDate', 'purpose', 'groupSize', 'alertsEnabled', 'modeOfTravel', 'description', 'checkpoints', 'visibility']
  allowedFields.forEach(field => {
    if (updates[field] !== undefined) trip[field] = updates[field]
  })

  await trip.save()
  await safetyService.syncTripAlertsForTrip(userId, trip)
  return trip
}

const deleteTrip = async (tripId, userId) => {
  const trip = await Trip.findOneAndDelete({ _id: tripId, userId })
  if (!trip) throw Object.assign(new Error('Trip not found or unauthorized'), { statusCode: 404 })
  await safetyService.deleteAlertsForTrip(tripId)
  return { message: 'Trip deleted successfully' }
}

const transitionTripStatus = async (tripId, userId, nextStatus) => {
  const trip = await Trip.findOne({ _id: tripId, userId })
  if (!trip) throw Object.assign(new Error('Trip not found or unauthorized'), { statusCode: 404 })

  const allowedTransitions = {
    active: ['completed', 'cancelled'],
    completed: [],
    cancelled: [],
  }

  if (!allowedTransitions[trip.status]?.includes(nextStatus)) {
    throw Object.assign(new Error(`Cannot move trip from ${trip.status} to ${nextStatus}`), { statusCode: 400 })
  }

  trip.status = nextStatus
  await trip.save()
  await safetyService.syncTripAlertsForTrip(userId, trip)
  return trip
}

const getMatches = async (userId, tripId) => {
  return await findMatches(userId, tripId)
}

module.exports = { createTrip, getMyTrips, getTripById, updateTrip, deleteTrip, transitionTripStatus, getMatches }
