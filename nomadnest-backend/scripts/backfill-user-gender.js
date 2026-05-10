require('dotenv').config()
const mongoose = require('mongoose')
const User = require('../src/modules/users/user.model')

const CANONICAL_GENDERS = ['male', 'female']

async function run() {
  const mongoUri = process.env.MONGO_URI
  if (!mongoUri) {
    throw new Error('Missing MONGO_URI in environment')
  }

  await mongoose.connect(mongoUri)

  const usersWithoutGender = await User.find({
    $or: [
      { gender: null },
      { gender: { $exists: false } },
      { gender: { $nin: CANONICAL_GENDERS } },
    ],
  }).select('_id name email gender preferences.genderPreference')

  if (usersWithoutGender.length === 0) {
    console.log('No users need gender backfill.')
    return
  }

  console.log(`Found ${usersWithoutGender.length} users with missing or invalid gender.`)
  console.log('This script is intentionally non-destructive and will not guess gender values.')
  console.log('Review these users and backfill gender manually or extend this script with your own source of truth:')

  usersWithoutGender.forEach((user) => {
    console.log(
      `${user._id} | ${user.name} | ${user.email} | gender=${user.gender ?? 'null'} | preference=${user.preferences?.genderPreference ?? 'n/a'}`
    )
  })
}

run()
  .catch((error) => {
    console.error('Gender backfill scan failed:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.disconnect()
  })
