// client/src/utils/videoSocket.js
// Dedicated Socket.IO connection for the video-calling feature. Kept separate
// from the chat socket in InternDashboard.jsx so neither feature can break
// the other. Reconnection is handled automatically by socket.io-client;
// components just need to re-run their "join room" logic on 'connect'.

import { io } from 'socket.io-client'

const SOCKET_URL = 'http://localhost:5000'

let socket = null

export function getVideoSocket() {
  if (socket) return socket

  const token = localStorage.getItem('internhub_token')

  socket = io(SOCKET_URL, {
    auth: { token },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    transports: ['websocket', 'polling'],
  })

  return socket
}

export function disconnectVideoSocket() {
  if (socket) {
    socket.removeAllListeners()
    socket.disconnect()
    socket = null
  }
}
