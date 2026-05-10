const buildSafeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  verificationLevel: user.verificationLevel,
  isProfileComplete: user.isProfileComplete,
  twoFactorEnabled: Boolean(user.twoFactorEnabled),
  verificationExpiresAt: user.verificationExpiresAt,
  studentIdStatus: user.studentIdStatus,
  studentIdSubmissionType: user.studentIdSubmissionType,
})

module.exports = { buildSafeUser }
