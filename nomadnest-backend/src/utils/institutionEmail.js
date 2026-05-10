const InstitutionDomain = require('../modules/institutionDomains/institutionDomain.model')
const InstitutionDomainReview = require('../modules/institutionDomains/institutionDomainReview.model')

const PERSONAL_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.in',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'icloud.com',
  'proton.me',
  'protonmail.com',
  'aol.com',
  'zoho.com',
])

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const normalizeEmail = (email) => email?.trim().toLowerCase() || ''

const getDomainFromEmail = (email) => {
  const normalized = normalizeEmail(email)
  const [, domain = ''] = normalized.split('@')
  return domain
}

const getConfiguredInstitutionDomains = () => {
  const raw = process.env.INSTITUTION_EMAIL_DOMAINS || ''
  return raw
    .split(',')
    .map((domain) => domain.trim().toLowerCase())
    .filter(Boolean)
}

const isConfiguredInstitutionDomain = (domain) => {
  if (!domain) return false
  return getConfiguredInstitutionDomains().includes(domain)
}

const createReviewError = (message, meta = {}) =>
  Object.assign(new Error(message), { statusCode: 400, ...meta })

const submitDomainReview = async ({
  normalizedEmail,
  domain,
  name = '',
  university = '',
  source = 'register',
}) => {
  const existingReview = await InstitutionDomainReview.findOne({ domain })

  if (!existingReview) {
    await InstitutionDomainReview.create({
      domain,
      sampleEmail: normalizedEmail,
      claimedInstitutionName: university?.trim() || '',
      requestCount: 1,
      status: 'pending',
      source,
      requesters: [{
        name: name?.trim() || '',
        email: normalizedEmail,
        university: university?.trim() || '',
        requestedAt: new Date(),
      }],
    })
    return
  }

  if (existingReview.status === 'approved') return

  existingReview.status = 'pending'
  existingReview.sampleEmail = normalizedEmail
  existingReview.claimedInstitutionName = university?.trim() || existingReview.claimedInstitutionName
  existingReview.source = source
  existingReview.requestCount = Number(existingReview.requestCount || 0) + 1

  const requesterEmail = normalizedEmail.toLowerCase()
  const requesterIndex = (existingReview.requesters || []).findIndex(
    (requester) => requester.email === requesterEmail
  )

  if (requesterIndex >= 0) {
    existingReview.requesters[requesterIndex] = {
      ...existingReview.requesters[requesterIndex].toObject?.(),
      ...existingReview.requesters[requesterIndex],
      name: name?.trim() || existingReview.requesters[requesterIndex].name || '',
      university: university?.trim() || existingReview.requesters[requesterIndex].university || '',
      requestedAt: new Date(),
    }
  } else {
    existingReview.requesters.push({
      name: name?.trim() || '',
      email: requesterEmail,
      university: university?.trim() || '',
      requestedAt: new Date(),
    })
  }

  await existingReview.save()
}

const assertInstitutionEmail = async (email, options = {}) => {
  const {
    submitUnknownForReview = false,
    university = '',
    name = '',
    source = 'register',
  } = options
  const normalized = normalizeEmail(email)
  if (!EMAIL_REGEX.test(normalized)) {
    throw Object.assign(new Error('A valid email address is required'), { statusCode: 400 })
  }

  const domain = getDomainFromEmail(normalized)
  if (!domain || PERSONAL_EMAIL_DOMAINS.has(domain)) {
    throw createReviewError('Use a recognized university or college email address')
  }

  if (isConfiguredInstitutionDomain(domain)) {
    return normalized
  }

  const registeredDomain = await InstitutionDomain.findOne({ domain })

  if (registeredDomain?.status === 'approved') {
    return normalized
  }

  if (registeredDomain?.status === 'rejected') {
    throw createReviewError(
      'This institution email domain is not approved for NomadNest registrations.'
    )
  }

  if (submitUnknownForReview) {
    await submitDomainReview({
      normalizedEmail: normalized,
      domain,
      university,
      name,
      source,
    })
    throw createReviewError(
      'This institution domain is not approved yet. It has been submitted for admin review.'
    )
  }

  throw createReviewError('Use a recognized university or college email address')
}

module.exports = {
  normalizeEmail,
  getDomainFromEmail,
  isConfiguredInstitutionDomain,
  submitDomainReview,
  assertInstitutionEmail,
}
