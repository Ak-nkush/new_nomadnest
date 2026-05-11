const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

const REPORT_REASON_MAP = {
  harassment: 'harassment',
  spam: 'spam',
  fakeProfile: 'fake profile',
  'fake profile': 'fake profile',
  inappropriateBehaviour: 'inappropriate content',
  inappropriateContent: 'inappropriate content',
  'inappropriate content': 'inappropriate content',
  safetyConcern: 'other',
  other: 'other',
}

export const getStoredAdmin = () => {
  const raw = localStorage.getItem('nn_admin')
  if (!raw) return null

  try {
    return JSON.parse(raw)
  } catch {
    localStorage.removeItem('nn_admin')
    return null
  }
}
export const setStoredAdmin = (admin) => {
  localStorage.setItem('nn_admin', JSON.stringify(admin))
}
export const clearStoredAdmin = () => {
  localStorage.removeItem('nn_admin')
}

const getUserToken = () => localStorage.getItem('nn_token')

const getAdminToken = () => {
  const admin = getStoredAdmin()
  return admin?.token || null
}

const request = async (method, endpoint, body = null, isFormData = false, authType = 'user') => {
  const headers = {}
  const token = authType === 'admin' ? getAdminToken() : getUserToken()
  if (token) headers['Authorization'] = `Bearer ${token}`
  if (!isFormData) headers['Content-Type'] = 'application/json'

  const options = { method, headers }
  if (body) options.body = isFormData ? body : JSON.stringify(body)

  const res = await fetch(`${BASE_URL}${endpoint}`, options)
  const data = await res.json()

  if (!res.ok) throw new Error(data.message || 'Something went wrong')
  return data
}

// ─── AUTH ─────────────────────────────────────────────────
export const authAPI = {
  register: (body) => request('POST', '/auth/register', body),
  verifyOTP: (body) => request('POST', '/auth/verify-otp', body),
  verifyLoginOTP: (body) => request('POST', '/auth/verify-login-otp', body),
  login: (body) => request('POST', '/auth/login', body),
  forgotPassword: (body) => request('POST', '/auth/forgot-password', body),
  resetPassword: (body) => request('POST', '/auth/reset-password', body),
  resendOTP: (body) => request('POST', '/auth/resend-otp', body),
}

// ─── USERS ────────────────────────────────────────────────
export const userAPI = {
  getMe: () => request('GET', '/users/me'),
  updateProfile: (body) => request('PUT', '/users/me', body),
  updatePreferences: (body) => request('PUT', '/users/me/preferences', body),
  changePassword: (body) => request('PUT', '/users/me/password', body),
  requestEmailChange: (body) => request('POST', '/users/me/email/request', body),
  verifyEmailChange: (body) => request('POST', '/users/me/email/verify', body),
  setTwoFactor: (enabled) => request('PUT', '/users/me/security/2fa', { enabled }),
  updateNotifications: (body) => request('PUT', '/users/me/notifications', body),
  deleteMyAccount: (body) => request('DELETE', '/users/me', body),
  uploadPhoto: (formData) => request('POST', '/users/me/photo', formData, true),
  uploadStudentId: (formData) => request('POST', '/users/me/student-id', formData, true),
  submitReverification: (formData) => request('POST', '/users/me/reverification', formData, true),
  getPublicProfile: (userId) => request('GET', `/users/${userId}`),
}

// ─── TRIPS ────────────────────────────────────────────────
export const tripAPI = {
  create: (body) => request('POST', '/trips', body),
  getAll: () => request('GET', '/trips'),
  getById: (tripId) => request('GET', `/trips/${tripId}`),
  update: (tripId, body) => request('PUT', `/trips/${tripId}`, body),
  complete: (tripId) => request('POST', `/trips/${tripId}/complete`),
  delete: (tripId) => request('DELETE', `/trips/${tripId}`),
  getMatches: (tripId) => request('GET', `/trips/${tripId}/matches`),
  merge: (body) => request('POST', '/trips/merge', body),
  unmerge: (body) => request('POST', '/trips/unmerge', body),
}

// ─── CONNECTIONS ──────────────────────────────────────────
export const connectionAPI = {
  send: (body) => request('POST', '/connections', body),
  getAll: () => request('GET', '/connections'),
  getRequests: () => request('GET', '/connections/requests'),
  respond: (connectionId, status) => request('PUT', `/connections/${connectionId}/respond`, { status }),
  withdraw: (connectionId) => request('PUT', `/connections/${connectionId}/withdraw`),
  unmerge: (connectionId) => request('PUT', `/connections/${connectionId}/unmerge`),
}

// ─── MESSAGES ─────────────────────────────────────────────
export const messageAPI = {
  getChats: () => request('GET', '/messages/chats'),
  getMessages: (chatId, page = 1) => request('GET', `/messages/chats/${chatId}?page=${page}`),
  sendMessage: (chatId, content) => request('POST', `/messages/chats/${chatId}/send`, { content }),
  sendImage: (chatId, formData) => request('POST', `/messages/chats/${chatId}/send-image`, formData, true),
  createGroup: (body) => request('POST', '/messages/chats/group', body),
  deleteGroup: (chatId) => request('DELETE', `/messages/chats/${chatId}`),
}

// ─── REVIEWS ──────────────────────────────────────────────
export const reviewAPI = {
  submit: (body) => request('POST', '/reviews', body),
  getForUser: (userId) => request('GET', `/reviews/user/${userId}`),
  getMyTrustScore: () => request('GET', '/reviews/my-trust-score'),
  getPending: () => request('GET', '/reviews/pending'),
  respond: (reviewId, response) => request('PUT', `/reviews/${reviewId}/respond`, { response }),
}

// ─── SAFETY ───────────────────────────────────────────────
export const safetyAPI = {
  block: (userId) => request('POST', `/safety/block/${userId}`),
  unblock: (userId) => request('DELETE', `/safety/block/${userId}`),
  getBlocked: () => request('GET', '/safety/blocked'),
  report: (userId, body) => request('POST', `/safety/report/${userId}`, {
    ...body,
    reason: REPORT_REASON_MAP[body?.reason] || 'other',
  }),
  getReports: () => request('GET', '/safety/reports'),
  getAlerts: () => request('GET', '/safety/alerts'),
  createAlert: (body) => request('POST', '/safety/alerts', body),
  checkIn: (alertId) => request('PUT', `/safety/alerts/${alertId}/checkin`),
  triggerUrgentAlert: (body) => request('POST', '/safety/alerts/urgent', body),
}

// ─── ADMIN ────────────────────────────────────────────────
export const adminAPI = {
  login: (body) => request('POST', '/admin/login', body, false, 'admin'),
  getStats: () => request('GET', '/admin/stats', null, false, 'admin'),
  getUsers: (params = '') => request('GET', `/admin/users?${params}`, null, false, 'admin'),
  getUserDetail: (userId) => request('GET', `/admin/users/${userId}`, null, false, 'admin'),
  banUser: (userId, banReason) => request('PUT', `/admin/users/${userId}/ban`, { banReason }, false, 'admin'),
  unbanUser: (userId) => request('PUT', `/admin/users/${userId}/unban`, null, false, 'admin'),
  getVerifications: () => request('GET', '/admin/verifications', null, false, 'admin'),
  reviewStudentId: (userId, body) => request('PUT', `/admin/verifications/${userId}`, body, false, 'admin'),
  getInstitutionDomains: (params = '') => request('GET', `/admin/institution-domains?${params}`, null, false, 'admin'),
  createInstitutionDomain: (body) => request('POST', '/admin/institution-domains', body, false, 'admin'),
  getInstitutionDomainReviews: (params = '') => request('GET', `/admin/institution-domain-reviews?${params}`, null, false, 'admin'),
  reviewInstitutionDomain: (reviewId, body) => request('PUT', `/admin/institution-domain-reviews/${reviewId}`, body, false, 'admin'),
  getReports: (params = '') => request('GET', `/admin/reports?${params}`, null, false, 'admin'),
  resolveReport: (reportId, body) => request('PUT', `/admin/reports/${reportId}`, body, false, 'admin'),
}
