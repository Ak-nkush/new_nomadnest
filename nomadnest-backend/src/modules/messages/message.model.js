const mongoose = require('mongoose')

const messageSchema = new mongoose.Schema({
  chatId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chat', required: true, index: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, default: null },
  imageUrl: { type: String, default: null },
  type: { type: String, enum: ['text', 'image'], default: 'text' },
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  isReported: { type: Boolean, default: false }
}, { timestamps: true })

module.exports = mongoose.model('Message', messageSchema)