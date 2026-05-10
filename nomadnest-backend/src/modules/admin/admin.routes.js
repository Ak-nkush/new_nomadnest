const express = require('express')
const router = express.Router()
const { adminProtect } = require('../../middleware/authMiddleware')
const {
  adminLogin,
  getAllUsers,
  getUserDetail,
  banUser,
  unbanUser,
  getPendingVerifications,
  reviewStudentId,
  getInstitutionDomains,
  getInstitutionDomainReviews,
  createInstitutionDomain,
  reviewInstitutionDomain,
  getAllReports,
  resolveReport,
  getPlatformStats
} = require('./admin.controller')

// Auth (public)
router.post('/login', adminLogin)

// Protected admin routes
router.get('/stats', adminProtect, getPlatformStats)

// User management
router.get('/users', adminProtect, getAllUsers)
router.get('/users/:userId', adminProtect, getUserDetail)
router.put('/users/:userId/ban', adminProtect, banUser)
router.put('/users/:userId/unban', adminProtect, unbanUser)

// Student ID verification
router.get('/verifications', adminProtect, getPendingVerifications)
router.put('/verifications/:userId', adminProtect, reviewStudentId)

// Institution domain approval
router.get('/institution-domains', adminProtect, getInstitutionDomains)
router.post('/institution-domains', adminProtect, createInstitutionDomain)
router.get('/institution-domain-reviews', adminProtect, getInstitutionDomainReviews)
router.put('/institution-domain-reviews/:reviewId', adminProtect, reviewInstitutionDomain)

// Reports
router.get('/reports', adminProtect, getAllReports)
router.put('/reports/:reportId', adminProtect, resolveReport)

module.exports = router
