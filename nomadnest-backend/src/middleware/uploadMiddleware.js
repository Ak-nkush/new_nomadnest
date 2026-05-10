/**
 * uploadMiddleware.js
 *
 * Re-exports all multer upload instances and the Cloudinary upload helper
 * from src/config/cloudinary.js so routes can import from either location.
 *
 * Usage in a route file:
 *   const { uploadProfilePhoto, uploadStudentId, uploadEvidence, uploadToCloudinary }
 *     = require('../../middleware/uploadMiddleware')
 *
 *   router.post('/me/photo', protect, uploadProfilePhoto.single('photo'), controller)
 *   router.post('/me/student-id', protect, uploadStudentId.single('studentId'), controller)
 *
 * Multer instances (memoryStorage — file lands in req.file.buffer):
 *   uploadProfilePhoto  – jpg/png/webp, max 5 MB
 *   uploadStudentId     – jpg/png/pdf,  max 10 MB
 *   uploadEvidence      – jpg/png,      max 5 MB
 *
 * Helper:
 *   uploadToCloudinary(buffer, folder, options?) → Promise<CloudinaryResult>
 *   Throws 503 if Cloudinary env vars are missing / still set to placeholders.
 */

const {
  uploadProfilePhoto,
  uploadStudentId,
  uploadEvidence,
  uploadToCloudinary,
} = require('../config/cloudinary')

module.exports = {
  uploadProfilePhoto,
  uploadStudentId,
  uploadEvidence,
  uploadToCloudinary,
}