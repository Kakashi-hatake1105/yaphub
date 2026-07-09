'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { useChat } from '@/hooks/useChat';
import MessageBubble from '@/components/MessageBubble/MessageBubble';
import TypingIndicator from '@/components/TypingIndicator/TypingIndicator';
import MemberList from '@/components/MemberList/MemberList';
import Avatar from '@/components/Avatar/Avatar';
import styles from './room.module.css';
import axios from 'axios';
import toast from 'react-hot-toast';
import EmojiPicker, { EmojiClickData, Theme } from 'emoji-picker-react';
import {
  Send, Paperclip, Smile, LogOut, Copy, Users, X, ChevronRight
} from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface RoomInfo {
  name: string;
  code: string;
}

function ChatRoom() {
  const { code } = useParams<{ code: string }>();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [roomInfo, setRoomInfo] = useState<RoomInfo | null>(null);
  const [inputText, setInputText] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [showMembersMobile, setShowMembersMobile] = useState(false);
  const [uploading, setUploading] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const { messages, members, typingUsers, loadingHistory, send, startTyping, stopTyping } = useChat({
    roomCode: code?.toUpperCase() || '',
    token: user?.token || null,
    currentUserId: user?.username || null,
  });

  // Load room info
  useEffect(() => {
    if (!code || !user) return;
    axios.get<RoomInfo>(`${API_URL}/api/rooms/${code}`)
      .then(({ data }) => setRoomInfo(data))
      .catch(() => {
        toast.error('Room not found');
        router.push('/dashboard');
      });
  }, [code, user, router]);

  // Redirect if not logged in
  useEffect(() => {
    if (!authLoading && !user) router.replace('/auth/login');
  }, [user, authLoading, router]);



  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  const handleSend = useCallback(() => {
    const text = inputText.trim();
    if (!text) return;
    send(text);
    setInputText('');
    stopTyping();
    inputRef.current?.focus();
  }, [inputText, send, stopTyping]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
    startTyping();
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => stopTyping(), 2000);
  };

  const handleEmojiClick = (emojiData: EmojiClickData) => {
    setInputText((prev) => prev + emojiData.emoji);
    setShowEmoji(false);
    inputRef.current?.focus();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File too large (max 10MB)');
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await axios.post(`${API_URL}/api/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      send('', { url: data.url, type: data.type, name: data.name });
      toast.success('File sent!');
    } catch {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const copyCode = () => {
    navigator.clipboard.writeText(code?.toUpperCase() || '');
    toast.success('Room code copied!');
  };

  const leaveRoom = () => {
    router.push('/dashboard');
  };

  // Block render while auth resolves or redirecting (prevents twitching)
  if (authLoading || !user) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0e0e0e' }}>
        <div className="spinner" />
      </div>
    );
  }

  const onlineCount = members.filter(
    (m, i, arr) => arr.findIndex((x) => x.userId === m.userId) === i
  ).length;

  return (
    <div className={styles.layout}>
      {/* Top Bar */}
      <header className={styles.topBar}>
        <div className={styles.topLeft}>
          <div className={styles.roomInfo}>
            <h1 className={styles.roomName}>{roomInfo?.name || '...'}</h1>
            <div className={styles.roomMeta}>
              <button id="copy-code-btn" className={styles.codeChip} onClick={copyCode} title="Copy room code">
                <span className={styles.codeText}>{code?.toUpperCase()}</span>
                <Copy size={11} />
              </button>
              <span className={styles.onlineBadge}>
                <span className={styles.onlineDot} />
                {onlineCount} online
              </span>
            </div>
          </div>
        </div>
        <div className={styles.topRight}>
          <button
            id="show-members-mobile-btn"
            className={`btn btn-icon ${styles.mobileOnly}`}
            onClick={() => setShowMembersMobile(!showMembersMobile)}
            title="Members"
          >
            <Users size={18} />
          </button>
          <button
            id="leave-room-btn"
            className="btn btn-danger btn-sm"
            onClick={leaveRoom}
          >
            <LogOut size={15} />
            Leave
          </button>
        </div>
      </header>

      {/* Body */}
      <div className={styles.body}>
        {/* Messages area */}
        <div className={styles.messagesArea}>
          {/* Messages feed */}
          <div className={styles.messagesFeed} id="messages-feed">
            {loadingHistory ? (
              <div className={styles.loadingHistory}>
                {[...Array(4)].map((_, i) => (
                  <div key={i} className={`${styles.skeletonMsg} ${i % 2 === 0 ? styles.skeletonOwn : ''}`}>
                    <div className={`skeleton ${styles.skeletonBubble}`} style={{ width: `${120 + i * 30}px` }} />
                  </div>
                ))}
              </div>
            ) : messages.length === 0 ? (
              <div className={styles.emptyChat}>
                <div className={styles.emptyChatIcon}>💬</div>
                <p>No messages yet. Say hello!</p>
              </div>
            ) : (
              messages.map((msg, idx) => {
                const isOwn = msg.sender._id === user._id;
                const prevMsg = messages[idx - 1];
                const showAvatar = !isOwn && (
                  !prevMsg || prevMsg.sender._id !== msg.sender._id
                );
                return (
                  <MessageBubble
                    key={msg._id}
                    message={msg}
                    isOwn={isOwn}
                    showAvatar={showAvatar}
                  />
                );
              })
            )}
            <TypingIndicator users={typingUsers} />
            <div ref={messagesEndRef} />
          </div>

          {/* Bottom Input Bar */}
          <div className={styles.inputBar}>
            {/* Emoji picker */}
            {showEmoji && (
              <div className={styles.emojiPickerWrap}>
                <EmojiPicker
                  onEmojiClick={handleEmojiClick}
                  theme={Theme.DARK}
                  height={380}
                  width={320}
                  searchDisabled={false}
                  skinTonesDisabled
                  previewConfig={{ showPreview: false }}
                />
              </div>
            )}

            <div className={styles.inputRow}>
              <button
                id="emoji-btn"
                className={`btn btn-icon ${showEmoji ? styles.activeIcon : ''}`}
                onClick={() => setShowEmoji(!showEmoji)}
                title="Emoji"
                type="button"
              >
                <Smile size={20} />
              </button>

              <button
                id="attach-btn"
                className="btn btn-icon"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                title="Attach file"
                type="button"
              >
                {uploading ? <span className="spinner" style={{ width: 16, height: 16 }} /> : <Paperclip size={20} />}
              </button>

              <input
                ref={fileInputRef}
                type="file"
                className={styles.hiddenFileInput}
                accept="image/*,.pdf,.doc,.docx,.txt,.zip"
                onChange={handleFileUpload}
                id="file-input"
              />

              <textarea
                ref={inputRef}
                id="message-input"
                className={styles.messageInput}
                placeholder="Type a message..."
                value={inputText}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                rows={1}
                maxLength={2000}
              />

              <button
                id="send-btn"
                className={`${styles.sendBtn} ${inputText.trim() ? styles.sendBtnActive : ''}`}
                onClick={handleSend}
                disabled={!inputText.trim()}
                title="Send (Enter)"
                type="button"
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Desktop member sidebar */}
        <div className={styles.desktopSidebar}>
          <MemberList members={members} currentUserId={user._id} />
        </div>
      </div>

      {/* Mobile members drawer */}
      {showMembersMobile && (
        <div className={styles.mobileDrawer} onClick={() => setShowMembersMobile(false)}>
          <div className={styles.mobileDrawerPanel} onClick={(e) => e.stopPropagation()}>
            <div className={styles.drawerHeader}>
              <span>Members</span>
              <button className="btn btn-icon" onClick={() => setShowMembersMobile(false)}>
                <X size={18} />
              </button>
            </div>
            <MemberList members={members} currentUserId={user._id} />
          </div>
        </div>
      )}

      {/* User info footer for sidebar (desktop) */}
      <div className={styles.userFooter}>
        <Avatar
          username={user.username}
          color={user.avatarColor}
          src={user.avatar}
          size="sm"
        />
        <div className={styles.userFooterInfo}>
          <span className={styles.userFooterName}>{user.username}</span>
          <span className={styles.userFooterStatus}>Online</span>
        </div>
        <button className="btn btn-icon" onClick={() => router.push('/dashboard')} title="Back to dashboard">
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

export default function RoomPage() {
  return <AuthProvider><ChatRoom /></AuthProvider>;
}
