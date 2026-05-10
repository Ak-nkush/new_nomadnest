require('dotenv').config()
const mongoose = require('mongoose')
const Trip = require('../src/modules/trips/trip.model')

const PURPOSE_MAP = {
  internship: 'internship',
  fieldVisit: 'fieldVisit',
  fellowship: 'fellowship',
  volunteer: 'fieldVisit',
  homeVisit: 'homeVisit',
  summerBreak: 'casualTrip',
  winterBreak: 'casualTrip',
  studyExchange: 'studyExchange',
  gapYear: 'gapYear',
  casual: 'casualTrip',
  casualTrip: 'casualTrip',
}

const normalizePurpose = (purpose) => {
  if (purpose == null) return 'casualTrip'
  return PURPOSE_MAP[purpose] || 'casualTrip'
}

async function run() {
  const mongoUri = process.env.MONGO_URI
  if (!mongoUri) {
    throw new Error('Missing MONGO_URI in environment')
  }

  await mongoose.connect(mongoUri)

  const query = {
    $or: [
      { purpose: null },
      { purpose: { $exists: false } },
      { purpose: { $nin: ['internship', 'fieldVisit', 'fellowship', 'homeVisit', 'casualTrip', 'studyExchange', 'gapYear'] } },
    ],
  }

  const trips = await Trip.find(query).select('_id purpose origin destination')
  if (trips.length === 0) {
    console.log('No trips need purpose backfill.')
    return
  }

  const bulkOps = trips.map((trip) => ({
    updateOne: {
      filter: { _id: trip._id },
      update: { $set: { purpose: normalizePurpose(trip.purpose) } },
    },
  }))

  const result = await Trip.bulkWrite(bulkOps)

  console.log(`Scanned ${trips.length} trips needing backfill`)
  trips.forEach((trip) => {
    console.log(`${trip._id}: ${trip.purpose ?? 'null'} -> ${normalizePurpose(trip.purpose)} (${trip.origin} -> ${trip.destination})`)
  })
  console.log(`Modified ${result.modifiedCount} trips`)
}

run()
  .catch((error) => {
    console.error('Backfill failed:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.disconnect()
  })
