const express = require('express')
const router = express.Router()
const { protect } = require('../../middleware/authMiddleware')
const { getMyChats, getChatMessages, sendMessage, sendImageMessage, createGroupChat, deleteGroupChat, upload } = require('./message.controller')

router.get('/chats', protect, getMyChats)
router.post('/chats/group', protect, createGroupChat)
router.get('/chats/:chatId', protect, getChatMessages)
router.delete('/chats/:chatId', protect, deleteGroupChat)
router.post('/chats/:chatId/send', protect, sendMessage)
router.post('/chats/:chatId/send-image', protect, upload.single('image'), sendImageMessage)

module.exports = router
