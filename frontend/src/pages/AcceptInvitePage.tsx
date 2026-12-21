import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, Lock, ArrowRight } from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/Toast';

export default function AcceptInvitePage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [info, setInfo] = useState<any>(null);
  const [error, setError] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) {
      setError('Missing invite token.');
      return;
    }
    api
      .get('/auth/accept-invite/', { params: { token } })
      .then((res) => setInfo(res.data))
      .catch((err) => setError(err?.response?.data?.detail || 'Invalid or expired invite link.'));
  }, [token]);

  const handleAccept = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/accept-invite/', { token, password });
      localStorage.setItem('orbit_access_token', res.data.access);
      localStorage.setItem('orbit_refresh_token', res.data.refresh);
      await refreshUser();
      showToast('Invite accepted! Welcome to your workspace');
      navigate('/employees');
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Failed to accept invite', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#F6F3FF] via-[#FAF8FF] to-[#EDE9FE] px-4">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md rounded-3xl border border-purple-200/80 bg-white/95 p-8 shadow-lg"
      >
        <div className="mb-5 flex items-center gap-3">
          <img src="/logo.png" alt="Logo" className="h-10 w-auto object-contain" />
          <div>
            <h1 className="text-xl font-bold text-slate-900">Accept Invite</h1>
            <p className="text-xs text-slate-500">Activate your employee account</p>
          </div>
        </div>

        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">{error}</div>
        ) : !info ? (
          <p className="text-xs text-slate-500">Verifying your invite...</p>
        ) : (
          <form onSubmit={handleAccept} className="space-y-4">
            <div className="rounded-xl border border-purple-100 bg-[#FAF8FF] p-3.5 text-xs space-y-1">
              <div className="font-semibold text-slate-900">{info.full_name} ({info.employee_id})</div>
              <div className="text-slate-600">{info.designation} · {info.email}</div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                {info.has_password ? 'Set New Password (optional)' : 'Create Password (min 8 chars)'}
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-violet-400" />
                <input
                  type="password"
                  required={!info.has_password}
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-xl border border-purple-200/80 bg-[#FAF8FF]/60 py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-violet-500 focus:bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white hover:from-violet-700 hover:to-purple-700 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{loading ? 'Activating...' : 'Accept Invite & Sign In'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}
      </motion.div>
    </div>
  );
}
