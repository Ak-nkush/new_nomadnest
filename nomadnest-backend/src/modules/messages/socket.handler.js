const { Server } = require('socket.io')
const jwt = require('jsonwebtoken')
const Message = require('./message.model')
const Chat = require('./chat.model')

let io
const onlineUsers = new Set()

const serializeChat = (chat) => {
  if (!chat) return null

  return {
    _id: chat._id,
    participants: Array.isArray(chat.participants)
      ? chat.participants.map((participant) => ({
          _id: participant._id || participant,
          name: participant.name,
          university: participant.university,
          photo: participant.photo,
        }))
      : [],
    isGroup: chat.isGroup,
    groupName: chat.groupName,
    groupAdmin: chat.groupAdmin?._id ? chat.groupAdmin._id : chat.groupAdmin,
    tripId: chat.tripId?._id ? chat.tripId._id : chat.tripId,
    lastMessage: chat.lastMessage,
    lastMessageAt: chat.lastMessageAt,
    createdAt: chat.createdAt,
    updatedAt: chat.updatedAt,
  }
}

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL,
      methods: ['GET', 'POST'],
    },
  })

  io.use((socket, next) => {
    const token = socket.handshake.auth.token
    if (!token) return next(new Error('Authentication error'))

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET)
      socket.userId = decoded.id
      next()
    } catch (err) {
      next(new Error('Authentication error'))
    }
  })

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.userId}`)

    onlineUsers.add(socket.userId)
    socket.join(socket.userId)

    socket.on('join_chat', (chatId) => {
      socket.join(chatId)
    })

    socket.on('leave_chat', (chatId) => {
      socket.leave(chatId)
    })

    socket.on('send_message', async (data) => {
      try {
        const { chatId, content } = data

        const chat = await Chat.findOne({ _id: chatId, participants: socket.userId })
        if (!chat) return

        const message = await Message.create({
          chatId,
          senderId: socket.userId,
          content,
          type: 'text',
          readBy: [socket.userId],
        })

        await Chat.findByIdAndUpdate(chatId, {
          lastMessage: message._id,
          lastMessageAt: new Date(),
        })

        const populated = await message.populate('senderId', 'name photo')

        io.to(chatId).emit('new_message', populated)

        chat.participants.forEach((participantId) => {
          if (participantId.toString() !== socket.userId) {
            io.to(participantId.toString()).emit('message_notification', {
              chatId,
              message: populated,
            })
          }
        })
      } catch (err) {
        socket.emit('error', { message: 'Failed to send message' })
      }
    })

    socket.on('typing', ({ chatId }) => {
      socket.to(chatId).emit('user_typing', { userId: socket.userId, chatId })
    })

    socket.on('stop_typing', ({ chatId }) => {
      socket.to(chatId).emit('user_stop_typing', { userId: socket.userId, chatId })
    })

    socket.on('mark_read', async ({ chatId }) => {
      try {
        await Message.updateMany(
          { chatId, readBy: { $ne: socket.userId } },
          { $addToSet: { readBy: socket.userId } }
        )
        socket.to(chatId).emit('messages_read', { chatId, userId: socket.userId })
      } catch (err) {
        console.error('mark_read error:', err)
      }
    })

    socket.on('disconnect', () => {
      const personalRoom = io && io.sockets && io.sockets.adapter && io.sockets.adapter.rooms
        ? io.sockets.adapter.rooms.get(socket.userId)
        : null

      if (!personalRoom || personalRoom.size <= 1) {
        onlineUsers.delete(socket.userId)
      }

      console.log(`User disconnected: ${socket.userId}`)
    })
  })
}

const getIO = () => {
  if (!io) throw new Error('Socket.io not initialized')
  return io
}

const isUserOnline = (userId) => onlineUsers.has(userId?.toString())

const notifyGroupCreated = async (chat) => {
  if (!io || !chat) return

  const populatedChat = await Chat.findById(chat._id)
    .populate('participants', 'name university photo')
    .populate('groupAdmin', 'name')
    .populate('tripId')

  if (!populatedChat) return

  const roomId = populatedChat._id.toString()
  const payload = serializeChat(populatedChat)

  populatedChat.participants.forEach((participant) => {
    const participantId = participant._id.toString()
    io.in(participantId).socketsJoin(roomId)
    io.to(participantId).emit('group_created', payload)
  })
}

const notifyGroupDeleted = async (chat) => {
  if (!io || !chat) return

  const roomId = chat._id.toString()
  const participantIds = (chat.participants || []).map((participant) => participant.toString())

  participantIds.forEach((participantId) => {
    io.to(participantId).emit('group_deleted', { chatId: roomId })
  })

  io.in(roomId).socketsLeave(roomId)
}

module.exports = { initSocket, getIO, isUserOnline, notifyGroupCreated, notifyGroupDeleted }
