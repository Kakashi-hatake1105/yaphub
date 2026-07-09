'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import styles from './dashboard.module.css';
import Avatar from '@/components/Avatar/Avatar';
import { Plus, Hash, LogOut, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

function DashboardContent() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [roomName, setRoomName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [joiningRoom, setJoiningRoom] = useState(false);
  const [activeTab, setActiveTab] = useState<'create' | 'join'>('create');

  useEffect(() => {
    if (!loading && !user) router.replace('/auth/login');
  }, [user, loading, router]);

  // Show spinner while auth resolves or redirecting
  if (loading || !user) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0e0e0e' }}>
        <div className="spinner" />
      </div>
    );
  }

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomName.trim()) { toast.error('Enter a room name'); return; }
    setCreatingRoom(true);
    try {
      const { data } = await axios.post(`${API_URL}/api/rooms`, { name: roomName.trim() });
      toast.success(`Room "${data.name}" created!`);
      router.push(`/room/${data.code}`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to create room';
      toast.error(msg);
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (!code) { toast.error('Enter a room code'); return; }
    setJoiningRoom(true);
    try {
      const { data } = await axios.post(`${API_URL}/api/rooms/${code}/join`);
      toast.success(`Joined "${data.name}"!`);
      router.push(`/room/${code}`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Room not found';
      toast.error(msg);
    } finally {
      setJoiningRoom(false);
    }
  };

  const handleLogout = () => {
    logout();
    toast.success('Signed out');
    router.push('/');
  };

  return (
    <div className={styles.page}>
      <div className={styles.bgDecor} aria-hidden />

      {/* Sidebar-like top bar */}
      <header className={styles.header}>
        <div className={styles.logo}>
          <MessageSquare size={20} color="var(--accent)" />
          <span>YapHub</span>
        </div>
        <div className={styles.userInfo}>
          <Avatar
            username={user.username}
            color={user.avatarColor}
            src={user.avatar}
            size="sm"
          />
          <span className={styles.username}>{user.username}</span>
          <button
            id="logout-btn"
            className="btn btn-ghost btn-sm"
            onClick={handleLogout}
            title="Sign out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      {/* Main content */}
      <main className={styles.main}>
        <div className={styles.welcomeSection}>
          <h1 className={styles.welcomeTitle}>
            Hey, <span className={styles.accent}>{user.username}</span> 👋
          </h1>
          <p className={styles.welcomeSub}>Create a new room or join one with a code.</p>
        </div>

        {/* Tab switcher */}
        <div className={styles.tabs}>
          <button
            id="tab-create"
            className={`${styles.tab} ${activeTab === 'create' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('create')}
          >
            <Plus size={16} /> Create Room
          </button>
          <button
            id="tab-join"
            className={`${styles.tab} ${activeTab === 'join' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('join')}
          >
            <Hash size={16} /> Join Room
          </button>
        </div>

        {/* Create Room Form */}
        {activeTab === 'create' && (
          <div className={`${styles.formCard} animate-scale-in`}>
            <h2 className={styles.formTitle}>Create a new room</h2>
            <p className={styles.formDesc}>
              Give your room a name. A unique room code will be generated for you to share.
            </p>
            <form onSubmit={handleCreateRoom} className={styles.form}>
              <div className="input-group">
                <label className="input-label" htmlFor="room-name">Room Name</label>
                <input
                  id="room-name"
                  type="text"
                  className="input-field"
                  placeholder="e.g. Study Group, Team Standup..."
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  required
                  maxLength={50}
                  autoFocus
                />
              </div>
              <button
                id="create-room-btn"
                type="submit"
                className="btn btn-primary"
                disabled={creatingRoom}
              >
                {creatingRoom
                  ? <><span className="spinner" style={{ width: 16, height: 16 }} /> Creating...</>
                  : <><Plus size={16} /> Create Room</>}
              </button>
            </form>
          </div>
        )}

        {/* Join Room Form */}
        {activeTab === 'join' && (
          <div className={`${styles.formCard} animate-scale-in`}>
            <h2 className={styles.formTitle}>Join a room</h2>
            <p className={styles.formDesc}>
              Enter the 8-character room code shared with you.
            </p>
            <form onSubmit={handleJoinRoom} className={styles.form}>
              <div className="input-group">
                <label className="input-label" htmlFor="room-code">Room Code</label>
                <input
                  id="room-code"
                  type="text"
                  className={`input-field ${styles.codeInput}`}
                  placeholder="e.g. ABCD1234"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  required
                  maxLength={8}
                  autoFocus
                />
              </div>
              <button
                id="join-room-btn"
                type="submit"
                className="btn btn-primary"
                disabled={joiningRoom}
              >
                {joiningRoom
                  ? <><span className="spinner" style={{ width: 16, height: 16 }} /> Joining...</>
                  : <><Hash size={16} /> Join Room</>}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return <AuthProvider><DashboardContent /></AuthProvider>;
}
