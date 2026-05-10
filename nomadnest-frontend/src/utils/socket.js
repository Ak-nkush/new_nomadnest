import { io } from 'socket.io-client'

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000'

let socket = null

/**
 * Initialize and return the socket instance.
 * Call this after the user has authenticated.
 */
export const connectSocket = (token) => {
  if (socket?.connected) return socket

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket'],
    autoConnect: true,
  })

  socket.on('connect', () => {
    console.log('[NomadNest Socket] Connected:', socket.id)
  })

  socket.on('connect_error', (err) => {
    console.error('[NomadNest Socket] Connection error:', err.message)
  })

  socket.on('disconnect', (reason) => {
    console.log('[NomadNest Socket] Disconnected:', reason)
  })

  return socket
}

/**
 * Get the existing socket instance (if connected).
 */
export const getSocket = () => socket

/**
 * Disconnect and destroy the socket instance.
 * Call this on logout.
 */
export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect()
    socket = null
    console.log('[NomadNest Socket] Manually disconnected.')
  }
}
