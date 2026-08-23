import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { useSocket } from './useSocket';

const API_URL = (import.meta.env?.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

export interface Message {
  _id: string;
  room: string;
  sender: {
    _id: string;
    username: string;
    avatarColor: string;
    avatar: string;
  };
  content: string;
  attachment: { url: string; type: string; name: string };
  createdAt: string;
}

export interface Member {
  userId: string;
  username: string;
  avatarColor: string;
  avatar: string;
}

interface UseChatOptions {
  roomCode: string;
  token: string | null;
  currentUserId: string | null;
}

export function useChat({ roomCode, token, currentUserId }: UseChatOptions) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  const [loadingHistory, setLoadingHistory] = useState(true);
  const typingTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const { joinRoom, leaveRoom, sendMessage, sendTyping, sendStopTyping, on, off } = useSocket(token);

  // Load message history
  useEffect(() => {
    if (!roomCode || !token) return;
    const load = async () => {
      try {
        const { data } = await axios.get<Message[]>(
          `${API_URL}/api/rooms/${roomCode}/messages`
        );
        setMessages(data);
      } catch (err) {
        console.error('Failed to load messages:', err);
      } finally {
        setLoadingHistory(false);
      }
    };
    load();
  }, [roomCode, token]);

  // Join room + socket listeners
  useEffect(() => {
    if (!roomCode || !token) return;

    joinRoom(roomCode);

    const handleReceiveMessage = (msg: Message) => {
      setMessages((prev) => [...prev, msg]);
    };

    const handleRoomMembers = (memberList: Member[]) => {
      setMembers(memberList);
    };

    const handleTyping = ({ username }: { username: string }) => {
      if (username === currentUserId) return;
      setTypingUsers((prev) => new Set([...prev, username]));

      // Auto-clear after 3s
      const existing = typingTimers.current.get(username);
      if (existing) clearTimeout(existing);
      typingTimers.current.set(
        username,
        setTimeout(() => {
          setTypingUsers((prev) => {
            const next = new Set(prev);
            next.delete(username);
            return next;
          });
        }, 3000)
      );
    };

    const handleStopTyping = ({ username }: { username: string }) => {
      setTypingUsers((prev) => {
        const next = new Set(prev);
        next.delete(username);
        return next;
      });
      const timer = typingTimers.current.get(username);
      if (timer) { clearTimeout(timer); typingTimers.current.delete(username); }
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    on('receive-message', handleReceiveMessage as any);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    on('room-members', handleRoomMembers as any);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    on('typing', handleTyping as any);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    on('stop-typing', handleStopTyping as any);

    return () => {
      leaveRoom(roomCode);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      off('receive-message', handleReceiveMessage as any);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      off('room-members', handleRoomMembers as any);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      off('typing', handleTyping as any);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      off('stop-typing', handleStopTyping as any);
    };
  }, [roomCode, token, currentUserId, joinRoom, leaveRoom, on, off]);

  const send = useCallback(
    (content: string, attachment?: { url: string; type: string; name: string }) => {
      sendMessage(roomCode, content, attachment);
      sendStopTyping(roomCode);
    },
    [roomCode, sendMessage, sendStopTyping]
  );

  const startTyping = useCallback(() => sendTyping(roomCode), [roomCode, sendTyping]);
  const stopTyping = useCallback(() => sendStopTyping(roomCode), [roomCode, sendStopTyping]);

  return {
    messages,
    members,
    typingUsers,
    loadingHistory,
    send,
    startTyping,
    stopTyping,
  };
}

