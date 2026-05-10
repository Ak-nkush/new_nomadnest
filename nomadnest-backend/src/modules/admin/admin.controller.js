const { asyncHandler } = require('../../middleware/errorMiddleware')
const adminService = require('./admin.service')

const adminLogin = asyncHandler(async (req, res) => {
  const data = await adminService.adminLogin(req.body)
  res.status(200).json({ success: true, message: 'Admin login successful', data })
})

const createAdmin = asyncHandler(async (req, res) => {
  const data = await adminService.createAdmin(req.body)
  res.status(201).json({ success: true, message: 'Admin created successfully', data })
})

const getAllUsers = asyncHandler(async (req, res) => {
  const data = await adminService.getAllUsers(req.query)
  res.status(200).json({ success: true, data })
})

const getUserDetail = asyncHandler(async (req, res) => {
  const data = await adminService.getUserDetail(req.params.userId)
  res.status(200).json({ success: true, data })
})

const banUser = asyncHandler(async (req, res) => {
  const user = await adminService.banUser(req.params.userId, req.body.banReason)
  res.status(200).json({ success: true, message: 'User banned successfully', data: user })
})

const unbanUser = asyncHandler(async (req, res) => {
  const user = await adminService.unbanUser(req.params.userId)
  res.status(200).json({ success: true, message: 'User unbanned successfully', data: user })
})

const getPendingVerifications = asyncHandler(async (req, res) => {
  const data = await adminService.getPendingVerifications(req.query)
  res.status(200).json({ success: true, data })
})

const reviewStudentId = asyncHandler(async (req, res) => {
  const user = await adminService.reviewStudentId(req.params.userId, req.body)
  res.status(200).json({ success: true, message: `Student ID ${req.body.status}`, data: user })
})

const getInstitutionDomains = asyncHandler(async (req, res) => {
  const data = await adminService.getInstitutionDomains(req.query)
  res.status(200).json({ success: true, data })
})

const getInstitutionDomainReviews = asyncHandler(async (req, res) => {
  const data = await adminService.getInstitutionDomainReviews(req.query)
  res.status(200).json({ success: true, data })
})

const createInstitutionDomain = asyncHandler(async (req, res) => {
  const data = await adminService.createInstitutionDomain(req.admin?.id || req.admin?._id, req.body)
  res.status(201).json({ success: true, message: 'Institution domain saved', data })
})

const reviewInstitutionDomain = asyncHandler(async (req, res) => {
  const data = await adminService.reviewInstitutionDomain(req.params.reviewId, req.admin?.id || req.admin?._id, req.body)
  res.status(200).json({ success: true, message: `Institution domain ${req.body.status}`, data })
})

const getAllReports = asyncHandler(async (req, res) => {
  const data = await adminService.getAllReports(req.query)
  res.status(200).json({ success: true, data })
})

const resolveReport = asyncHandler(async (req, res) => {
  const report = await adminService.resolveReport(req.params.reportId, req.body)
  res.status(200).json({ success: true, message: 'Report updated', data: report })
})

const getPlatformStats = asyncHandler(async (req, res) => {
  const stats = await adminService.getPlatformStats()
  res.status(200).json({ success: true, data: stats })
})

module.exports = {
  adminLogin,
  createAdmin,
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
}
