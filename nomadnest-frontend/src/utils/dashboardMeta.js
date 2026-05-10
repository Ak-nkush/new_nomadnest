export const BADGE_CONFIG = {
  newMember: { label: 'New Member', color: 'bg-sand-200 text-sand-700', dot: 'bg-sand-400' },
  buildingTrust: { label: 'Building Trust', color: 'bg-yellow-100 text-yellow-700', dot: 'bg-yellow-400' },
  trustedTraveller: { label: 'Trusted Traveller', color: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  verifiedCompanion: { label: 'Verified Companion', color: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500' },
}

export const VERIFICATION_CONFIG = {
  unverified: { label: 'Unverified', color: 'text-red-500', bg: 'bg-red-50 border-red-200' },
  emailVerified: { label: 'Email Verified', color: 'text-yellow-600', bg: 'bg-yellow-50 border-yellow-200' },
  idVerified: { label: 'ID Verified', color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200' },
  fullyVerified: { label: 'Fully Verified', color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200' },
}

export const PURPOSE_LABELS = {
  internship: 'Internship',
  fieldVisit: 'Field Visit',
  fellowship: 'Fellowship',
  volunteer: 'Volunteer',
  homeVisit: 'Home Visit',
  summerBreak: 'Summer Break',
  winterBreak: 'Winter Break',
  studyExchange: 'Study Exchange',
  gapYear: 'Gap Year',
  casual: 'Casual',
  casualTrip: 'Casual Trip',
}

export function getVerificationMeta(level) {
  return VERIFICATION_CONFIG[level] || VERIFICATION_CONFIG.unverified
}

export function getPurposeLabel(purpose) {
  return PURPOSE_LABELS[purpose] || 'Trip'
}

export function getTrustBadge(score = 0) {
  if (score >= 85) return 'verifiedCompanion'
  if (score >= 70) return 'trustedTraveller'
  if (score >= 50) return 'buildingTrust'
  return 'newMember'
}

export function getBadgeMeta(score = 0) {
  return BADGE_CONFIG[getTrustBadge(score)]
}