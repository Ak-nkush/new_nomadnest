const { asyncHandler } = require('../../middleware/errorMiddleware')
const messageService = require('./message.service')
const multer = require('multer')

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } })

const getMyChats = asyncHandler(async (req, res) => {
  const chats = await messageService.getMyChats(req.user._id)
  res.status(200).json({ success: true, data: chats })
})

const getChatMessages = asyncHandler(async (req, res) => {
  const { page = 1, limit = 30 } = req.query
  const messages = await messageService.getChatMessages(req.params.chatId, req.user._id, page, limit)
  res.status(200).json({ success: true, data: messages })
})

const sendMessage = asyncHandler(async (req, res) => {
  const { content } = req.body
  const message = await messageService.sendMessage(req.params.chatId, req.user._id, content)
  res.status(201).json({ success: true, data: message })
})

const sendImageMessage = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400)
    throw new Error('No image uploaded')
  }
  const message = await messageService.sendImageMessage(req.params.chatId, req.user._id, req.file.buffer)
  res.status(201).json({ success: true, data: message })
})

const createGroupChat = asyncHandler(async (req, res) => {
  const { tripId, groupName, participantIds } = req.body
  const chat = await messageService.createGroupChat(req.user._id, tripId, groupName, participantIds)
  res.status(201).json({ success: true, message: 'Group chat created', data: chat })
})

module.exports = { getMyChats, getChatMessages, sendMessage, sendImageMessage, createGroupChat, upload }