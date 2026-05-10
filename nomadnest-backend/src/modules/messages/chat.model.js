const mongoose = require('mongoose')

const chatSchema = new mongoose.Schema({
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
  isGroup: { type: Boolean, default: false },
  groupName: { type: String, default: null },
  groupAdmin: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  tripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', default: null },
  lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'Message', default: null },
  lastMessageAt: { type: Date, default: null }
}, { timestamps: true })

module.exports = mongoose.model('Chat', chatSchema)