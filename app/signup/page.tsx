'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import { ArrowLeft, UserPlus, LogIn, ShieldCheck } from 'lucide-react';
import { useAirCare } from '@/components/layout/AirCareProvider';
import { UserRole } from '@/types';

export default function SignUpPage() {
  const router = useRouter();
  const { signInDemoUser, setActiveCity } = useAirCare();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('New Delhi');
  const [role, setRole] = useState<UserRole>('user');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || password.length < 6) {
      setAuthError('Please enter name, valid email, and a password of at least 6 characters.');
      return;
    }
    setSubmitting(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'signup',
          name: name.trim(),
          email: email.trim(),
          password,
          city: city.trim(),
          role,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Could not create account.');
        return;
      }
      signInDemoUser(role, { name: name.trim(), email: email.trim() });
      if (city.trim()) setActiveCity(city.trim());
      router.push(
        role === 'demo_admin' ? '/admin' : role === 'moderator' ? '/alerts' : '/dashboard'
      );
    } catch {
      setAuthError('Network error during account registration.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EEF2F6] flex flex-col items-center justify-center px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="max-w-5xl w-full space-y-5"
      >
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-950 bg-white/85 px-3.5 py-2 rounded-full border border-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/90 text-slate-900 px-4 py-2 rounded-full border border-white hover:bg-white"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Already have an account? Login</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 bg-white/95 backdrop-blur-xl border border-white rounded-3xl overflow-hidden shadow-sm">
          {/* Left Visual Showcase Column */}
          <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-full bg-slate-950 text-white p-6 flex flex-col justify-between overflow-hidden">
            <Image
              src="/images/indoor_hepa_sanctuary_1795888551495.jpg"
              alt="Clean air indoor sanctuary"
              fill
              className="object-cover opacity-55"
              priority
            />
            <div className="relative z-10 flex items-center justify-between">
              <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur text-[11px] font-mono">
                CREATE ACCOUNT
              </span>
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
            </div>

            <div className="relative z-10 space-y-4 mt-8">
              <h2
                className="text-2xl font-normal leading-snug"
                style={{ fontFamily: 'var(--font-display), sans-serif' }}
              >
                Personalized clean-air plans for your home &amp; commute.
              </h2>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="relative h-24 rounded-2xl overflow-hidden border border-white/25">
                  <Image
                    src="/images/hero_clean_air_city_1795888550324.jpg"
                    alt="Live city airshed"
                    fill
                    className="object-cover"
                  />
                  <span className="absolute bottom-1.5 left-2 text-[10px] font-semibold bg-slate-950/75 px-2 py-0.5 rounded-full">
                    Live GPS AQI
                  </span>
                </div>
                <div className="relative h-24 rounded-2xl overflow-hidden border border-white/25">
                  <Image
                    src="/images/sustainable_transit_commute_1795888552705.jpg"
                    alt="Safe commute options"
                    fill
                    className="object-cover"
                  />
                  <span className="absolute bottom-1.5 left-2 text-[10px] font-semibold bg-slate-950/75 px-2 py-0.5 rounded-full">
                    Gemini AI
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Sign Up Form */}
          <form onSubmit={handleSignUp} className="lg:col-span-7 p-6 sm:p-8 space-y-4">
            <div>
              <h1
                className="text-2xl font-semibold text-slate-950"
                style={{ fontFamily: 'var(--font-display), sans-serif' }}
              >
                Sign Up for AirCare AI
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Choose your account role—each role has tailored permissions.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label htmlFor="su-name" className="block font-semibold text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  id="su-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Meera Kapoor"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="su-email" className="block font-semibold text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  id="su-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="meera@example.com"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="su-pass" className="block font-semibold text-slate-700 mb-1">
                  Password (min 6 chars)
                </label>
                <input
                  id="su-pass"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create password"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="su-city" className="block font-semibold text-slate-700 mb-1">
                  Default City
                </label>
                <input
                  id="su-city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="New Delhi / Mumbai"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>
            </div>

            <div className="text-xs">
              <label htmlFor="su-role" className="block font-semibold text-slate-700 mb-1">
                Account Role &amp; Permissions
              </label>
              <select
                id="su-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium"
              >
                <option value="user">Resident / Family — Full personal tools &amp; profile</option>
                <option value="commuter">Commuter / Explorer — Live AQI, Map &amp; Transit (read-only profile)</option>
                <option value="moderator">Moderator — Smog Alerts &amp; Community moderation</option>
                <option value="demo_admin">Demo Admin — View-only Admin Console (no edit/delete)</option>
              </select>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-5 bg-slate-950 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{submitting ? 'Creating Account...' : 'Create Account & Continue'}</span>
            </button>

            <div className="text-center text-xs text-slate-500 pt-1">
              Want instant access?{' '}
              <Link href="/login" className="text-sky-700 font-semibold hover:underline">
                Use 1-Click Direct Login →
              </Link>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
