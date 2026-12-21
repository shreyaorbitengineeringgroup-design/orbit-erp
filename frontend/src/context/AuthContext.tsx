import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../lib/api';

export type UserRole = 'SUPER_ADMIN' | 'HR' | 'MANAGER' | 'EMPLOYEE';

export interface AuthUser {
  id: number;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: UserRole;
  phone: string;
  avatar: string | null;
  employee_profile_id: number | null;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  signup: (identifier: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = async () => {
    const token = localStorage.getItem('orbit_access_token');
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me/');
      setUser(res.data);
    } catch {
      localStorage.removeItem('orbit_access_token');
      localStorage.removeItem('orbit_refresh_token');
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, password: string): Promise<AuthUser> => {
    const res = await api.post('/auth/login/', { email, password });
    localStorage.setItem('orbit_access_token', res.data.access);
    localStorage.setItem('orbit_refresh_token', res.data.refresh);
    setUser(res.data.user);
    return res.data.user;
  };

  const signup = async (identifier: string, password: string): Promise<AuthUser> => {
    const res = await api.post('/auth/signup/', { identifier, password });
    localStorage.setItem('orbit_access_token', res.data.access);
    localStorage.setItem('orbit_refresh_token', res.data.refresh);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    const refresh = localStorage.getItem('orbit_refresh_token');
    try {
      await api.post('/auth/logout/', { refresh });
    } catch {
      // ignore
    }
    localStorage.removeItem('orbit_access_token');
    localStorage.removeItem('orbit_refresh_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, signup, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
