import { io, Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

let socket: Socket | null = null;

export function getSocket() {
  if (!socket) {
    socket = io(SOCKET_URL, {
      withCredentials: true, // Important for session cookies
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      console.log('Connected to Socket.io server');
    });

    socket.on('disconnect', () => {
      console.log('Disconnected from Socket.io server');
    });

    socket.on('connect_error', (error) => {
      console.error('Socket.io connection error:', error);
    });
  }

  return socket;
}

export function joinUserRoom(userId: string) {
  const socket = getSocket();
  socket.emit('join_user', userId);
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

// Event listeners
export function onNewMessage(callback: (message: any) => void) {
  const socket = getSocket();
  socket.on('new_message', callback);
}

export function offNewMessage(callback: (message: any) => void) {
  const socket = getSocket();
  socket.off('new_message', callback);
}

export function onNotification(callback: (notification: any) => void) {
  const socket = getSocket();
  socket.on('notification', callback);
}

export function offNotification(callback: (notification: any) => void) {
  const socket = getSocket();
  socket.off('notification', callback);
}
