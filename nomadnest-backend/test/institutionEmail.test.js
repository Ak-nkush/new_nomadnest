const test = require('node:test')
const assert = require('node:assert/strict')

const InstitutionDomain = require('../src/modules/institutionDomains/institutionDomain.model')
const InstitutionDomainReview = require('../src/modules/institutionDomains/institutionDomainReview.model')

const {
  normalizeEmail,
  getDomainFromEmail,
  isConfiguredInstitutionDomain,
  assertInstitutionEmail,
} = require('../src/utils/institutionEmail')

test('normalizeEmail trims and lowercases email addresses', () => {
  assert.equal(normalizeEmail('  STUDENT@Example.EDU  '), 'student@example.edu')
})

test('getDomainFromEmail extracts domain from normalized email', () => {
  assert.equal(getDomainFromEmail('Student@Uni.AC.IN'), 'uni.ac.in')
})

test('isConfiguredInstitutionDomain reads explicitly configured domains', () => {
  process.env.INSTITUTION_EMAIL_DOMAINS = 'college.edu, iitb.ac.in '
  assert.equal(isConfiguredInstitutionDomain('college.edu'), true)
  assert.equal(isConfiguredInstitutionDomain('iitb.ac.in'), true)
  assert.equal(isConfiguredInstitutionDomain('gmail.com'), false)
})

test('assertInstitutionEmail returns normalized institutional email for configured domains', async () => {
  process.env.INSTITUTION_EMAIL_DOMAINS = 'campus.edu'
  assert.equal(await assertInstitutionEmail(' Person@Campus.EDU '), 'person@campus.edu')
})

test('assertInstitutionEmail rejects personal email addresses', async () => {
  await assert.rejects(
    assertInstitutionEmail('person@gmail.com'),
    /recognized university or college email/
  )
})

test('assertInstitutionEmail rejects malformed email addresses', async () => {
  await assert.rejects(
    assertInstitutionEmail('not-an-email'),
    /valid email address/
  )
})

test('assertInstitutionEmail submits unknown domains for admin review when requested', async () => {
  process.env.INSTITUTION_EMAIL_DOMAINS = ''
  const originalDomainFindOne = InstitutionDomain.findOne
  const originalReviewFindOne = InstitutionDomainReview.findOne
  const originalReviewCreate = InstitutionDomainReview.create

  let createdReview = null

  try {
    InstitutionDomain.findOne = async () => null
    InstitutionDomainReview.findOne = async () => null
    InstitutionDomainReview.create = async (payload) => {
      createdReview = payload
      return payload
    }

    await assert.rejects(
      assertInstitutionEmail('student@unknowncollege.ac.in', {
        submitUnknownForReview: true,
        university: 'Unknown College',
        name: 'Aarav',
        source: 'register',
      }),
      /submitted for admin review/
    )

    assert.equal(createdReview.domain, 'unknowncollege.ac.in')
    assert.equal(createdReview.sampleEmail, 'student@unknowncollege.ac.in')
    assert.equal(createdReview.claimedInstitutionName, 'Unknown College')
  } finally {
    InstitutionDomain.findOne = originalDomainFindOne
    InstitutionDomainReview.findOne = originalReviewFindOne
    InstitutionDomainReview.create = originalReviewCreate
  }
})
