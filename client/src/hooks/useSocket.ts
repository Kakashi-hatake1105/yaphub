import { useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

const SOCKET_URL = (import.meta.env?.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

let socket: Socket | null = null;

export function useSocket(token: string | null) {
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!token) return;

    // Create socket only once
    if (!socket || !socket.connected) {
      socket = io(SOCKET_URL, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });
    }

    socketRef.current = socket;

    socket.on('connect', () => console.log('🔌 Socket connected'));
    socket.on('disconnect', (reason) => console.log('❌ Socket disconnected:', reason));
    socket.on('connect_error', (err) => console.error('Socket error:', err.message));

    return () => {
      // Don't disconnect on unmount — keep connection alive across navigations
    };
  }, [token]);

  const joinRoom = useCallback((roomCode: string) => {
    socketRef.current?.emit('join-room', { roomCode });
  }, []);

  const leaveRoom = useCallback((roomCode: string) => {
    socketRef.current?.emit('leave-room', { roomCode });
  }, []);

  const sendMessage = useCallback(
    (roomCode: string, content: string, attachment?: { url: string; type: string; name: string }) => {
      socketRef.current?.emit('send-message', { roomCode, content, attachment });
    },
    []
  );

  const sendTyping = useCallback((roomCode: string) => {
    socketRef.current?.emit('typing', { roomCode });
  }, []);

  const sendStopTyping = useCallback((roomCode: string) => {
    socketRef.current?.emit('stop-typing', { roomCode });
  }, []);

  const on = useCallback((event: string, handler: (...args: unknown[]) => void) => {
    socketRef.current?.on(event, handler);
    return () => { socketRef.current?.off(event, handler); };
  }, []);

  const off = useCallback((event: string, handler: (...args: unknown[]) => void) => {
    socketRef.current?.off(event, handler);
  }, []);

  return { joinRoom, leaveRoom, sendMessage, sendTyping, sendStopTyping, on, off, socket: socketRef };
}

