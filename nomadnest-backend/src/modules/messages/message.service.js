const Chat = require('./chat.model')
const Message = require('./message.model')
const { uploadToCloudinary } = require('../../config/cloudinary')
const { isUserOnline, getIO } = require('./socket.handler')
const { SMS_TYPES, queueConditionalSMS } = require('../../utils/notificationService')

const queueOfflineMessageSMS = (chat, senderId, senderName, messagePreview) => {
  const recipients = (chat.participants || [])
    .map((participantId) => participantId.toString())
    .filter((participantId) => participantId !== senderId.toString())

  recipients.forEach((recipientId) => {
    if (isUserOnline(recipientId)) return

    const preview = messagePreview ? ` "${messagePreview}"` : ''
    queueConditionalSMS(
      recipientId,
      SMS_TYPES.newMessage,
      `NomadNest: You have a new message from ${senderName}.${preview} Open the app to reply.`
    )
  })
}

const getMyChats = async (userId) => {
  const chats = await Chat.find({ participants: userId })
    .populate('participants', 'name photo verificationLevel')
    .populate('lastMessage')
    .sort({ lastMessageAt: -1 })
  return chats
}

const getChatMessages = async (chatId, userId, page = 1, limit = 30) => {
  const chat = await Chat.findOne({ _id: chatId, participants: userId })
  if (!chat) throw Object.assign(new Error('Chat not found or unauthorized'), { statusCode: 404 })

  const messages = await Message.find({ chatId })
    .populate('senderId', 'name photo')
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)

  await Message.updateMany(
    { chatId, readBy: { $ne: userId } },
    { $addToSet: { readBy: userId } }
  )

  return messages.reverse()
}

const sendMessage = async (chatId, senderId, content, type = 'text') => {
  const chat = await Chat.findOne({ _id: chatId, participants: senderId })
  if (!chat) throw Object.assign(new Error('Chat not found or unauthorized'), { statusCode: 404 })

  const message = await Message.create({
    chatId,
    senderId,
    content,
    type,
    readBy: [senderId]
  })

  await Chat.findByIdAndUpdate(chatId, {
    lastMessage: message._id,
    lastMessageAt: message.createdAt
  })

  const populated = await message.populate('senderId', 'name photo')
  queueOfflineMessageSMS(chat, senderId, populated.senderId?.name || 'someone', content)
  const io = getIO()
  io.to(chatId.toString()).emit('new_message', populated)

  chat.participants.forEach((participantId) => {
    if (participantId.toString() !== senderId.toString()) {
      io.to(participantId.toString()).emit('message_notification', {
        chatId: chatId.toString(),
        message: populated,
      })
    }
  })

  return populated
}

const sendImageMessage = async (chatId, senderId, buffer) => {
  const chat = await Chat.findOne({ _id: chatId, participants: senderId })
  if (!chat) throw Object.assign(new Error('Chat not found or unauthorized'), { statusCode: 404 })

  const result = await uploadToCloudinary(buffer, 'chat-images')

  const message = await Message.create({
    chatId,
    senderId,
    imageUrl: result.secure_url,
    type: 'image',
    readBy: [senderId]
  })

  await Chat.findByIdAndUpdate(chatId, {
    lastMessage: message._id,
    lastMessageAt: message.createdAt
  })

  const populated = await message.populate('senderId', 'name photo')
  queueOfflineMessageSMS(chat, senderId, populated.senderId?.name || 'someone', 'Image')
  const io = getIO()
  io.to(chatId.toString()).emit('new_message', populated)

  chat.participants.forEach((participantId) => {
    if (participantId.toString() !== senderId.toString()) {
      io.to(participantId.toString()).emit('message_notification', {
        chatId: chatId.toString(),
        message: populated,
      })
    }
  })

  return populated
}

const createGroupChat = async (userId, tripId, groupName, participantIds) => {
  if (participantIds.length > 7) {
    throw Object.assign(new Error('Group chat can have max 8 members'), { statusCode: 400 })
  }

  const allParticipants = [userId, ...participantIds]

  const chat = await Chat.create({
    participants: allParticipants,
    isGroup: true,
    groupName,
    groupAdmin: userId,
    tripId,
    lastMessageAt: new Date()
  })

  return chat
}

const deleteGroupChat = async (chatId, userId) => {
  const chat = await Chat.findOne({ _id: chatId, participants: userId })
  if (!chat) throw Object.assign(new Error('Chat not found or unauthorized'), { statusCode: 404 })
  if (!chat.isGroup) throw Object.assign(new Error('Only group chats can be deleted'), { statusCode: 400 })
  if (chat.groupAdmin?.toString() !== userId.toString()) {
    throw Object.assign(new Error('Only the group admin can disband this group'), { statusCode: 403 })
  }

  await Message.deleteMany({ chatId })
  await Chat.deleteOne({ _id: chatId })

  return chat
}

module.exports = { getMyChats, getChatMessages, sendMessage, sendImageMessage, createGroupChat, deleteGroupChat }
