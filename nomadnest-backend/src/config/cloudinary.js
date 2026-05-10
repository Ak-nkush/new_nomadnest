const cloudinary = require('cloudinary').v2
const multer = require('multer')

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
})

const isCloudinaryConfigured = () => {
  const name = process.env.CLOUDINARY_CLOUD_NAME
  const key = process.env.CLOUDINARY_API_KEY
  const secret = process.env.CLOUDINARY_API_SECRET
  if (!name || !key || !secret) return false
  if ([name, key, secret].some(v => typeof v === 'string' && v.includes('your_'))) return false
  return true
}

const storage = multer.memoryStorage()

const uploadProfilePhoto = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) cb(null, true)
    else cb(new Error('Only jpg, png, webp allowed'), false)
  }
})

const uploadStudentId = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (['image/jpeg', 'image/png', 'application/pdf'].includes(file.mimetype)) cb(null, true)
    else cb(new Error('Only jpg, png, pdf allowed'), false)
  }
})

const uploadEvidence = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (['image/jpeg', 'image/png'].includes(file.mimetype)) cb(null, true)
    else cb(new Error('Only jpg, png allowed'), false)
  }
})

const uploadToCloudinary = (buffer, folder, options = {}) => {
  return new Promise((resolve, reject) => {
    if (!isCloudinaryConfigured()) {
      const err = Object.assign(new Error('Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET.'), { statusCode: 503 })
      reject(err)
      return
    }
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder: `nomadnest/${folder}`, ...options },
      (error, result) => {
        if (error) reject(error)
        else resolve(result)
      }
    )
    uploadStream.end(buffer)
  })
}

const getCloudinaryPublicIdFromUrl = (assetUrl) => {
  if (!assetUrl || typeof assetUrl !== 'string') return null

  try {
    const { pathname } = new URL(assetUrl)
    const uploadIndex = pathname.indexOf('/upload/')
    if (uploadIndex === -1) return null

    let publicPath = pathname.slice(uploadIndex + '/upload/'.length)
    publicPath = publicPath.replace(/^v\d+\//, '')
    publicPath = publicPath.replace(/\.[^/.]+$/, '')
    return publicPath || null
  } catch {
    return null
  }
}

const destroyCloudinaryAsset = async (assetUrl) => {
  if (!isCloudinaryConfigured()) return { skipped: true, reason: 'cloudinary_not_configured' }

  const publicId = getCloudinaryPublicIdFromUrl(assetUrl)
  if (!publicId) return { skipped: true, reason: 'invalid_public_id' }

  return cloudinary.uploader.destroy(publicId, { resource_type: 'image' })
}

module.exports = {
  cloudinary,
  uploadProfilePhoto,
  uploadStudentId,
  uploadEvidence,
  uploadToCloudinary,
  getCloudinaryPublicIdFromUrl,
  destroyCloudinaryAsset,
}
