import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Users,
  Folder,
  BarChart2,
  Clock,
  PieChart,
  Bell,
  ChevronDown,
  LogOut,
  CheckCheck,
  LogIn,
} from 'lucide-react';
import api from '../../lib/api';
import { useAuth, type UserRole } from '../../context/AuthContext';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Employees', to: '/employees', icon: Users },
  { label: 'Projects', to: '/projects', icon: Folder },
  { label: 'PBVP', to: '/pbvp', icon: BarChart2 },
  { label: 'Timesheet', to: '/timesheet', icon: Clock },
  { label: 'Reports', to: '/reports', icon: PieChart },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications/')).data,
    enabled: !!user,
  });

  const markAllRead = useMutation({
    mutationFn: () => api.post('/notifications/mark-all-read/'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const notifications = notifData?.results || notifData || [];
  const unreadCount = notifications.filter((n: any) => !n.is_read).length;

  const initials = (user?.full_name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const visibleNav = NAV_ITEMS.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role))
  );

  return (
    <div className="relative min-h-screen bg-[#F8F7FC] text-slate-900 flex flex-col">
      {/* Horizontal Top Navigation Bar (No Sidebar, No Brand Text) */}
      <header className="sticky top-0 z-30 border-b border-purple-100 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-6">
          {/* Logo */}
          <Link to="/timesheet" className="flex items-center shrink-0">
            <img src="/logo.png" alt="Logo" className="h-9 w-auto object-contain" />
          </Link>

          {/* Primary Navigation Items */}
          <nav className="flex items-center gap-1 overflow-x-auto">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const active = location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-[13px] font-medium whitespace-nowrap transition-all ${
                    active
                      ? 'bg-[#EDE9FE] text-[#6D28D9] shadow-2xs'
                      : 'text-slate-600 hover:bg-purple-50/70 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-[#6D28D9]' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Notifications & Profile / Sign In */}
          <div className="relative flex items-center gap-2.5 shrink-0">
            {user ? (
              <>
                <button
                  onClick={() => {
                    setNotifOpen(!notifOpen);
                    setUserMenuOpen(false);
                  }}
                  className="relative flex h-9 w-9 items-center justify-center rounded-full border border-purple-100 bg-white text-slate-500 hover:bg-purple-50 hover:text-purple-700"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-violet-600 ring-2 ring-white" />
                  )}
                </button>

                <button
                  onClick={() => {
                    setUserMenuOpen(!userMenuOpen);
                    setNotifOpen(false);
                  }}
                  className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 hover:bg-purple-50/70 transition-colors"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EDE9FE] text-xs font-semibold text-[#6D28D9]">
                    {initials}
                  </div>
                  <div className="hidden sm:block text-left leading-tight">
                    <div className="text-xs font-semibold text-slate-900">{user.full_name}</div>
                    <div className="text-[11px] text-slate-500">{user.role.replace('_', ' ')}</div>
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>

                {notifOpen && (
                  <div className="absolute right-12 top-12 z-40 w-80 rounded-2xl border border-purple-100 bg-white p-3.5 shadow-xl">
                    <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-xs font-semibold text-slate-900">Notifications</span>
                      <button
                        onClick={() => markAllRead.mutate()}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-700 hover:text-violet-800"
                      >
                        <CheckCheck className="h-3 w-3" /> Mark all read
                      </button>
                    </div>
                    <div className="max-h-64 space-y-1.5 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-slate-400">All caught up.</p>
                      ) : (
                        notifications.slice(0, 8).map((n: any) => (
                          <div
                            key={n.id}
                            className={`rounded-xl p-2.5 text-xs ${
                              n.is_read ? 'bg-slate-50 text-slate-600' : 'bg-[#EDE9FE]/60 text-slate-900'
                            }`}
                          >
                            <div className="font-medium">{n.title}</div>
                            <div className="mt-0.5 text-[11px] text-slate-500">{n.message}</div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {userMenuOpen && (
                  <div className="absolute right-0 top-12 z-40 w-56 rounded-2xl border border-purple-100 bg-white p-2 shadow-xl">
                    <div className="border-b border-slate-100 px-3 py-2 mb-1">
                      <div className="text-xs font-semibold text-slate-900">{user.full_name}</div>
                      <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
                      <div className="mt-0.5 text-[10px] font-medium text-violet-700">{user.role.replace('_', ' ')}</div>
                    </div>
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700"
              >
                <LogIn className="h-3.5 w-3.5" /> Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-6 py-6">
        {children}
      </main>

      {/* Soft lavender background wave tint */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-40 bg-gradient-to-t from-purple-100/45 via-violet-50/20 to-transparent" />
    </div>
  );
}
