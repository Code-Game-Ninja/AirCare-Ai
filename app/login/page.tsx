'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import {
  ShieldCheck,
  Eye,
  UserCheck,
  Navigation,
  LogIn,
  ArrowLeft,
  Lock,
  Radio,
  UserPlus,
} from 'lucide-react';
import { useAirCare } from '@/components/layout/AirCareProvider';
import { PasswordSignInForm } from '@/components/auth/PasswordSignInForm';
import { UserRole } from '@/types';

const ROLE_CARDS: Array<{
  role: UserRole;
  title: string;
  badge: string;
  summary: string;
  redirect: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}> = [
  {
    role: 'admin',
    title: 'Full Admin',
    badge: 'Full Access',
    summary: 'Approve/reject APIs, toggle/remove connectors, delete records, audit users.',
    redirect: '/admin',
    icon: ShieldCheck,
    accent: 'bg-slate-950 text-white border-slate-900',
  },
  {
    role: 'demo_admin',
    title: 'Demo Admin',
    badge: 'View Only · No Delete',
    summary: 'Inspect all Admin actions, users, connectors, and logs without editing/deleting.',
    redirect: '/admin',
    icon: Eye,
    accent: 'bg-sky-50 text-sky-950 border-sky-200',
  },
  {
    role: 'moderator',
    title: 'Moderator',
    badge: 'Alerts & Community',
    summary: 'Create smog alerts & moderate community challenges; no Admin API changes.',
    redirect: '/alerts',
    icon: Radio,
    accent: 'bg-amber-50 text-amber-950 border-amber-200',
  },
  {
    role: 'user',
    title: 'Resident / Family',
    badge: 'Standard User',
    summary: 'Full personal dashboard, Ask AI, daily plan, HEPA guide, and editable profile.',
    redirect: '/dashboard',
    icon: UserCheck,
    accent: 'bg-emerald-50 text-emerald-950 border-emerald-200',
  },
  {
    role: 'commuter',
    title: 'Commuter / Guest',
    badge: 'Explore Mode',
    summary: 'Live GPS AQI, Ask AI, Station Map, and Transport tracker (profile read-only).',
    redirect: '/map',
    icon: Navigation,
    accent: 'bg-white text-slate-900 border-slate-200',
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { signInDemoUser, currentRole, isAuthenticated, profile } = useAirCare();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('demo_admin');

  const handleDirectRoleLogin = (role: UserRole, redirect: string) => {
    signInDemoUser(role);
    router.push(redirect);
  };

  const handleCustomLogin = (e: React.FormEvent) => {
    e.preventDefault();
    signInDemoUser(selectedRole, { name, email });
    router.push(
      selectedRole === 'admin' || selectedRole === 'demo_admin'
        ? '/admin'
        : selectedRole === 'moderator'
        ? '/alerts'
        : '/dashboard'
    );
  };

  return (
    <div className="min-h-screen bg-[#EEF2F6] flex flex-col items-center justify-center px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="max-w-5xl w-full space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-950 bg-white/85 px-3.5 py-2 rounded-full border border-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
          <div className="flex items-center gap-2">
            {isAuthenticated && (
              <div className="text-xs text-slate-600 bg-white/85 px-3.5 py-1.5 rounded-full border border-white">
                Active: <strong className="text-slate-950">{profile?.name || 'User'}</strong> ·{' '}
                <span className="font-mono uppercase">{currentRole.replace('_', ' ')}</span>
              </div>
            )}
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-slate-950 text-white px-4 py-2 rounded-full hover:bg-slate-800"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Sign Up</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 bg-white/95 backdrop-blur-xl border border-white rounded-3xl overflow-hidden shadow-sm">
          {/* Left Visual Showcase Column with Project Images */}
          <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-full bg-slate-950 text-white p-6 flex flex-col justify-between overflow-hidden">
            <Image
              src="/images/hero_clean_air_city_1795888550324.jpg"
              alt="Clean air city skyline"
              fill
              className="object-cover opacity-55"
              priority
            />
            <div className="relative z-10 flex items-center justify-between">
              <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur text-[11px] font-mono">
                AIRCARE AI · AUTH
              </span>
              <span className="text-xs text-sky-300 font-mono">LIVE TELEMETRY</span>
            </div>

            <div className="relative z-10 space-y-4 mt-8">
              <h2
                className="text-2xl font-normal leading-snug"
                style={{ fontFamily: 'var(--font-display), sans-serif' }}
              >
                Breathe smarter with live GPS airshed intelligence.
              </h2>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="relative h-24 rounded-2xl overflow-hidden border border-white/25">
                  <Image
                    src="/images/indoor_hepa_sanctuary_1795888551495.jpg"
                    alt="Indoor HEPA sanctuary"
                    fill
                    className="object-cover"
                  />
                  <span className="absolute bottom-1.5 left-2 text-[10px] font-semibold bg-slate-950/75 px-2 py-0.5 rounded-full">
                    Indoor HEPA
                  </span>
                </div>
                <div className="relative h-24 rounded-2xl overflow-hidden border border-white/25">
                  <Image
                    src="/images/sustainable_transit_commute_1795888552705.jpg"
                    alt="Sustainable transit commute"
                    fill
                    className="object-cover"
                  />
                  <span className="absolute bottom-1.5 left-2 text-[10px] font-semibold bg-slate-950/75 px-2 py-0.5 rounded-full">
                    Clean Transit
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Direct Login & Role Switcher */}
          <div className="lg:col-span-7 p-6 sm:p-8">
            <div className="mb-5">
              <h1
                className="text-2xl font-semibold text-slate-950"
                style={{ fontFamily: 'var(--font-display), sans-serif' }}
              >
                Sign In &amp; Demo Role Switcher
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Sign in with a registered email &amp; password below, or launch a Sandbox Demo Role preview.{' '}
                <Link href="/signup" className="text-sky-700 font-semibold hover:underline">
                  Create an account →
                </Link>
              </p>
            </div>

            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-2">
              Demo Role Previews (Sandbox)
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
              {ROLE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.role}
                    type="button"
                    onClick={() => handleDirectRoleLogin(card.role, card.redirect)}
                    className={`p-4 rounded-2xl border text-left transition-all hover:scale-[1.01] cursor-pointer flex flex-col justify-between gap-2 ${card.accent}`}
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <span className="flex items-center gap-1.5 font-semibold text-xs">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{card.title}</span>
                      </span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                          card.role === 'admin'
                            ? 'bg-white/15 text-sky-300'
                            : 'bg-white/90 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {card.badge}
                      </span>
                    </div>
                    <p
                      className={`text-[11px] leading-relaxed ${
                        card.role === 'admin' ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {card.summary}
                    </p>
                  </button>
                );
              })}
            </div>

            <PasswordSignInForm />

            <details className="mt-4 pt-3 border-t border-slate-100 text-xs">
              <summary className="cursor-pointer font-medium text-slate-500 hover:text-slate-800 select-none">
                Sandbox Demo Quick-Fill (No Password)
              </summary>
              <form
                onSubmit={handleCustomLogin}
                className="mt-3 space-y-3"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <Lock className="w-3.5 h-3.5 text-slate-500" />
                  <span>Demo Role Override</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Display Name (optional)"
                    className="px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Demo Email (optional)"
                    className="px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value as UserRole)}
                    aria-label="Select demo login role"
                    className="flex-1 min-w-[180px] px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium"
                  >
                    <option value="demo_admin">Demo Admin (View Only)</option>
                    <option value="admin">Full Admin (Sandbox)</option>
                    <option value="moderator">Moderator (Alerts &amp; Community)</option>
                    <option value="user">Resident User</option>
                    <option value="commuter">Commuter / Guest</option>
                  </select>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Launch Demo Role</span>
                  </button>
                </div>
              </form>
            </details>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
