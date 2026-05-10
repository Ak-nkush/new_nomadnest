const jwt = require('jsonwebtoken')
const { asyncHandler } = require('./errorMiddleware')
const User = require('../modules/users/user.model')

const protect = asyncHandler(async (req, res, next) => {
  let token
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1]
  }
  if (!token) {
    res.status(401)
    throw new Error('Not authorized, no token')
  }
  const decoded = jwt.verify(token, process.env.JWT_SECRET)
  req.user = await User.findById(decoded.id).select('-passwordHash')
  if (!req.user) {
    res.status(401)
    throw new Error('Not authorized, user not found')
  }
  next()
})

const adminProtect = asyncHandler(async (req, res, next) => {
  let token
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1]
  }
  if (!token) {
    res.status(401)
    throw new Error('Not authorized, no token')
  }
  const decoded = jwt.verify(token, process.env.JWT_SECRET)
  if (decoded.role !== 'admin' && decoded.role !== 'superAdmin') {
    res.status(403)
    throw new Error('Not authorized as admin')
  }
  req.admin = decoded
  next()
})

module.exports = { protect, adminProtect }