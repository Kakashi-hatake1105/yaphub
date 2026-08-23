import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const API_URL = (import.meta.env?.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

export interface User {
  _id: string;
  username: string;
  avatar: string;
  avatarColor: string;
  token: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Set axios default auth header
  const setAuthHeader = useCallback((token: string | null) => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, []);

  // Load user from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem('yaphub_user');
    if (stored) {
      try {
        const parsed: User = JSON.parse(stored);
        setUser(parsed);
        setAuthHeader(parsed.token);
      } catch {
        localStorage.removeItem('yaphub_user');
      }
    }
    setLoading(false);
  }, [setAuthHeader]);

  const register = async (username: string, password: string) => {
    const { data } = await axios.post<User>(`${API_URL}/api/auth/register`, {
      username,
      password,
    });
    localStorage.setItem('yaphub_user', JSON.stringify(data));
    setAuthHeader(data.token);
    setUser(data);
  };

  const login = async (username: string, password: string) => {
    const { data } = await axios.post<User>(`${API_URL}/api/auth/login`, {
      username,
      password,
    });
    localStorage.setItem('yaphub_user', JSON.stringify(data));
    setAuthHeader(data.token);
    setUser(data);
  };

  const logout = useCallback(() => {
    localStorage.removeItem('yaphub_user');
    setAuthHeader(null);
    setUser(null);
  }, [setAuthHeader]);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

