'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, LogIn } from 'lucide-react';
import { useAirCare } from '@/components/layout/AirCareProvider';
import { UserRole } from '@/types';

export function PasswordSignInForm() {
  const router = useRouter();
  const { signInDemoUser, setActiveCity } = useAirCare();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'login',
          email: email.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid email or password.');
        return;
      }
      const userRole: UserRole = data.user?.role || 'user';
      signInDemoUser(userRole, {
        name: data.user?.name || email.trim(),
        email: data.user?.email || email.trim(),
      });
      if (data.user?.city) {
        setActiveCity(data.user.city);
      }
      router.push(
        userRole === 'admin' || userRole === 'demo_admin'
          ? '/admin'
          : userRole === 'moderator'
            ? '/alerts'
            : '/dashboard'
      );
    } catch {
      setError('Unable to reach authentication service.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handlePasswordLogin}
      className="pt-5 border-t border-slate-200/80 space-y-3"
    >
      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-800">
        <span className="flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-slate-500" />
          <span>Registered Account Sign In (Signed Session)</span>
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Registered email"
          aria-label="Registered email"
          className="px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
        />
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          aria-label="Account password"
          className="px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
        />
      </div>
      {error && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900">
          {error}
        </div>
      )}
      <button
        type="submit"
        disabled={submitting}
        className="px-5 py-2 bg-slate-950 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <LogIn className="w-3.5 h-3.5" />
        <span>{submitting ? 'Signing In...' : 'Sign In with Email & Password'}</span>
      </button>
    </form>
  );
}
