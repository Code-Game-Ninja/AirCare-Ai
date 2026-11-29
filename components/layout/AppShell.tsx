'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from 'motion/react';
import {
  LayoutDashboard,
  MessageSquareText,
  CalendarClock,
  Home,
  Leaf,
  Users,
  MapPin,
  Bell,
  UserCheck,
  Settings,
  ShieldCheck,
  Search,
  RefreshCw,
  Menu,
  X,
  LogOut,
  LogIn,
  ChevronDown,
  LocateFixed,
} from 'lucide-react';
import { useAirCare } from '@/components/layout/AirCareProvider';
import {
  AnimatedNumber,
  PixelPageTransition,
  PixelWeatherSprite,
} from '@/components/ui/PixelAnimations';

const PRIMARY_NAV = [
  { href: '/dashboard', label: 'Live Dashboard', icon: LayoutDashboard },
  { href: '/assistant', label: 'AI Assistant', icon: MessageSquareText },
  { href: '/daily-plan', label: 'Daily Routine', icon: CalendarClock },
  { href: '/indoor-air', label: 'Indoor Air Guide', icon: Home },
  { href: '/impact', label: 'Transport & Impact', icon: Leaf },
  { href: '/map', label: 'Station Map', icon: MapPin },
  { href: '/community', label: 'Community', icon: Users },
  { href: '/alerts', label: 'Smog Alerts', icon: Bell },
];

const ACCOUNT_NAV = [
  { href: '/profile', label: 'Lifestyle Profile', icon: UserCheck },
  { href: '/settings', label: 'Settings', icon: Settings },
  { href: '/admin', label: 'Admin Console', icon: ShieldCheck },
];

const QUICK_CITIES = [
  'New Delhi',
  'Mumbai',
  'Bengaluru',
  'Kolkata',
  'Chennai',
  'Hyderabad',
  'Pune',
  'London',
];

export function AppShell({
  children,
  title,
  subtitle,
  requireAuth = true,
}: {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  requireAuth?: boolean;
}) {
  const pathname = usePathname();
  const {
    activeCity,
    setActiveCity,
    liveCoords,
    locatingUser,
    locationError,
    needsLocationPrompt,
    dismissLocationPrompt,
    detectLiveLocation,
    aqiScale,
    setAqiScale,
    snapshot,
    loadingSnapshot,
    refreshSnapshot,
    profile,
    alerts,
    isAuthenticated,
    currentRole,
    signInDemoUser,
    signOutUser,
    lastDesktopNotification,
    dismissLastDesktopNotification,
    notificationPermission,
    requestDesktopNotificationPermission,
  } = useAirCare();

  const [cityInput, setCityInput] = useState('');
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(true);
  const lastScrollY = useRef(0);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const delta = latest - lastScrollY.current;
    if (latest <= 48 || delta < -4) {
      setHeaderVisible(true);
    } else if (delta > 6 && latest > 96) {
      setHeaderVisible(false);
      setCityDropdownOpen(false);
    }
    lastScrollY.current = latest;
  });

  const unreadAlertsCount = alerts.filter((a) => !a.read).length;
  const activeAqiResult =
    aqiScale === 'IN_CPCB' ? snapshot?.indianAqi : snapshot?.usAqi;

  const handleCitySearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cityInput.trim()) return;
    setActiveCity(cityInput.trim());
    setCityInput('');
  };

  if (requireAuth && !isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F3F5F7] flex flex-col justify-center items-center px-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-md w-full bg-white border border-slate-200/80 rounded-3xl p-8 shadow-sm"
        >
          <div className="flex items-center gap-2 text-slate-900 font-semibold text-lg mb-2">
            <PixelWeatherSprite type="shield" className="w-6 h-6" />
            <span style={{ fontFamily: 'var(--font-display), sans-serif' }}>AirCare AI</span>
          </div>
          <h1
            className="text-xl font-semibold text-slate-900 mb-2"
            style={{ fontFamily: 'var(--font-display), sans-serif' }}
          >
            Sign in to access {title}
          </h1>
          <p className="text-sm text-slate-500 mb-6 leading-relaxed">
            Your personalized lifestyle profile, family protection plans, saved AI recommendations,
            and administrator API integration controls are protected by session authentication.
          </p>
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => signInDemoUser('admin')}
              className="w-full py-2.5 px-5 bg-slate-950 hover:bg-slate-800 text-white text-sm font-medium rounded-full transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Direct Login: Full Admin</span>
            </button>
            <button
              type="button"
              onClick={() => signInDemoUser('demo_admin')}
              className="w-full py-2.5 px-5 bg-sky-50 hover:bg-sky-100 text-sky-950 border border-sky-200 text-sm font-medium rounded-full transition-colors cursor-pointer"
            >
              Direct Login: Demo Admin (View Only)
            </button>
            <button
              type="button"
              onClick={() => signInDemoUser('user')}
              className="w-full py-2.5 px-5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-medium rounded-full transition-colors cursor-pointer"
            >
              Direct Login: Resident User
            </button>
            <button
              type="button"
              onClick={() => signInDemoUser('commuter')}
              className="w-full py-2.5 px-5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-sm font-medium rounded-full transition-colors cursor-pointer"
            >
              Direct Login: Commuter / Guest
            </button>
            <Link
              href="/login"
              className="block text-center text-xs font-medium text-sky-700 hover:underline pt-1"
            >
              Open Full Login &amp; Roles →
            </Link>
            <Link
              href="/signup"
              className="block text-center text-xs font-medium text-emerald-800 hover:underline"
            >
              Create New Account (Sign Up) →
            </Link>
            <Link
              href="/"
              className="block text-center text-xs text-slate-500 hover:text-slate-900 pt-1"
            >
              Return to Home
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#EEF2F6] flex flex-col lg:flex-row overflow-x-hidden">
      {/* Subtle Ambient Atmospheric Sky & Alabaster Orbs for blur(20px) Glass Card Refraction */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="absolute -top-32 right-12 w-[520px] h-[520px] rounded-full bg-sky-200/40 blur-3xl" />
        <div className="absolute top-1/3 left-1/4 w-[460px] h-[460px] rounded-full bg-slate-300/35 blur-3xl" />
        <div className="absolute -bottom-32 right-1/3 w-[500px] h-[500px] rounded-full bg-cyan-100/45 blur-3xl" />
      </div>

      {/* Sidebar Navigation (Sleek Atmospheric Alabaster & Glass) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 z-30 backdrop-blur-[32px] backdrop-saturate-150 bg-gradient-to-b from-white/75 via-white/60 to-sky-50/55 border-r border-white/55 shadow-[8px_0_32px_-16px_rgba(15,23,42,0.04)]">
        <div className="px-6 py-5 border-b border-white/55 flex items-center justify-between">
          <Link
            href="/"
            className="text-base font-semibold tracking-tight text-slate-950 whitespace-nowrap shrink-0 flex items-center gap-2.5"
            style={{ fontFamily: 'var(--font-display), sans-serif' }}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
            <span>AirCare AI</span>
          </Link>
          <span className="text-[10px] font-mono text-slate-400">[v2.4]</span>
        </div>

        {/* Live Atmospheric Portal Summary Card in Sidebar */}
        <div className="p-4 border-b border-white/55">
          <div className="rounded-2xl sky-portal-gradient p-4 text-white shadow-xs">
            <div className="text-[11px] text-white/85 mb-1 flex items-center justify-between">
              <span>{aqiScale === 'IN_CPCB' ? 'CPCB National' : 'US EPA Scale'}</span>
              <span className="font-mono">LIVE</span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-sm text-white truncate">
                {snapshot?.location.city || activeCity}
              </span>
              <span
                className="text-xl font-light tabular-nums"
                style={{ fontFamily: 'var(--font-display), sans-serif' }}
              >
                AQI{' '}
                {activeAqiResult?.aqi !== undefined ? (
                  <AnimatedNumber value={activeAqiResult.aqi} />
                ) : (
                  '--'
                )}
              </span>
            </div>
            <div className="text-[11px] text-white/90 mt-1 flex items-center justify-between">
              <span>{activeAqiResult?.category || 'Loading'}</span>
              <span className="tabular-nums font-mono">
                PM2.5 {snapshot?.pollutants.pm25 ?? '--'} µg/m³
              </span>
            </div>
          </div>
        </div>

        {/* Primary Navigation Links with Framer Motion whileHover shadow-expansion */}
        <nav
          aria-label="Main Workspace Navigation"
          className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto"
        >
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <motion.div
                key={item.href}
                whileHover={{
                  y: -1.5,
                  scale: 1.015,
                  boxShadow: active
                    ? '0 16px 32px -8px rgba(14, 165, 233, 0.32), 0 8px 20px -6px rgba(15, 23, 42, 0.24)'
                    : '0 12px 26px -8px rgba(14, 165, 233, 0.18), 0 6px 16px -6px rgba(15, 23, 42, 0.08)',
                }}
                whileTap={{ scale: 0.985 }}
                transition={{ type: 'spring', stiffness: 460, damping: 22 }}
                className="rounded-full"
              >
                <Link
                  href={item.href}
                  className={`relative flex items-center justify-between px-3.5 py-2.5 text-xs font-medium rounded-full transition-colors ${
                    active
                      ? 'bg-slate-950 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-white/85 hover:text-slate-950'
                  }`}
                >
                  <span className="flex items-center gap-2.5 whitespace-nowrap">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.href === '/alerts' && unreadAlertsCount > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono tabular-nums ${
                        active ? 'bg-sky-500 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {unreadAlertsCount}
                    </span>
                  )}
                </Link>
              </motion.div>
            );
          })}

          <div className="pt-4 mt-4 border-t border-slate-200/60">
            <div className="px-3.5 pb-2 text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Account &amp; Admin
            </div>
            {ACCOUNT_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(item.href + '/');
              return (
                <motion.div
                  key={item.href}
                  whileHover={{
                    y: -1.5,
                    scale: 1.015,
                    boxShadow: active
                      ? '0 16px 32px -8px rgba(14, 165, 233, 0.32), 0 8px 20px -6px rgba(15, 23, 42, 0.24)'
                      : '0 12px 26px -8px rgba(14, 165, 233, 0.18), 0 6px 16px -6px rgba(15, 23, 42, 0.08)',
                  }}
                  whileTap={{ scale: 0.985 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 22 }}
                  className="rounded-full mb-1"
                >
                  <Link
                    href={item.href}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-medium rounded-full transition-colors ${
                      active
                        ? 'bg-slate-950 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-white/85 hover:text-slate-950'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="whitespace-nowrap">{item.label}</span>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </nav>

        {/* User Footer */}
        <div className="p-4 pl-6 border-t border-white/60 bg-white/45 backdrop-blur-xl flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-900 truncate">
              {profile?.name || 'Arjun Mehta'}
            </div>
            <div className="text-[11px] text-slate-500 truncate">
              <span>
                {currentRole === 'admin'
                  ? 'Full Admin'
                  : currentRole === 'demo_admin'
                  ? 'Demo Admin (View Only)'
                  : currentRole === 'moderator'
                  ? 'Moderator'
                  : currentRole === 'commuter'
                  ? 'Commuter (Explore)'
                  : 'Resident'}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/login"
              title="Login / Switch Role"
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/90 hover:bg-slate-950 hover:text-white text-slate-700 border border-slate-200/80 transition-colors"
            >
              Switch
            </Link>
            <button
              type="button"
              onClick={signOutUser}
              aria-label="Sign out of session"
              title="Sign out"
              className="p-2 rounded-full text-slate-500 hover:text-slate-900 bg-white/80 hover:bg-white transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Floating Glass Workspace Header — Snappy spring scroll-up reveal, stronger backdrop-blur, semi-transparent gradient & subtle border-bottom */}
        <motion.header
          initial={{ y: -18, opacity: 0 }}
          animate={{
            y: headerVisible ? 0 : -88,
            opacity: headerVisible ? 1 : 0,
          }}
          transition={{ type: 'spring', stiffness: 460, damping: 22, mass: 0.5 }}
          className="sticky top-0 z-20 backdrop-blur-[32px] backdrop-saturate-150 bg-gradient-to-r from-white/70 via-white/55 to-sky-50/60 border-b border-white/45 px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4 shadow-[0_10px_36px_-16px_rgba(15,23,42,0.05)]"
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 rounded-full text-slate-800 bg-white/85 border border-white/80"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div>
              <div className="text-[11px] text-slate-400 font-mono">
                <span>aircare.workspace</span>
                <span aria-hidden="true"> / </span>
                <span className="text-slate-600">{snapshot?.location.city || activeCity}</span>
              </div>
              <h1
                className="text-lg sm:text-xl font-normal text-slate-950 tracking-tight"
                style={{ fontFamily: 'var(--font-display), sans-serif' }}
              >
                {title}
              </h1>
            </div>
          </div>

          {/* City Selector + Scale Toggle + Refresh Pill Controls with whileHover shadow-expansion */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <motion.button
                type="button"
                whileHover={{
                  y: -2,
                  scale: 1.025,
                  boxShadow:
                    '0 18px 38px -8px rgba(14, 165, 233, 0.26), 0 10px 22px -6px rgba(15, 23, 42, 0.14)',
                }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 480, damping: 20 }}
                onClick={() => setCityDropdownOpen((prev) => !prev)}
                aria-expanded={cityDropdownOpen}
                aria-haspopup="listbox"
                aria-label="Quick select monitored city"
                className="px-3.5 py-1.5 text-xs font-semibold bg-gradient-to-b from-white/95 to-white/80 hover:from-white hover:to-white/95 backdrop-blur-2xl border border-white/85 border-b-slate-200/40 text-slate-900 rounded-full shadow-[0_8px_20px_-8px_rgba(15,23,42,0.1)] flex items-center gap-1.5 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span>{activeCity}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                    cityDropdownOpen ? 'rotate-180 text-slate-900' : ''
                  }`}
                />
              </motion.button>

              <AnimatePresence>
                {cityDropdownOpen && (
                  <>
                    <div
                      aria-hidden="true"
                      onClick={() => setCityDropdownOpen(false)}
                      className="fixed inset-0 z-40"
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                      role="listbox"
                      aria-label="Monitored Cities"
                      className="absolute right-0 mt-2 w-52 rounded-2xl bg-gradient-to-b from-white/95 to-white/88 backdrop-blur-[32px] border border-white/90 shadow-[0_24px_54px_-12px_rgba(15,23,42,0.22)] p-1.5 z-50"
                    >
                      {QUICK_CITIES.map((c) => {
                        const isSelected = !liveCoords && activeCity.toLowerCase() === c.toLowerCase();
                        return (
                          <button
                            key={c}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              setActiveCity(c);
                              setCityDropdownOpen(false);
                            }}
                            className={`w-full px-3 py-1.5 rounded-xl text-xs font-medium text-left flex items-center justify-between transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-slate-950 text-white'
                                : 'text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isSelected ? 'bg-sky-400' : 'bg-emerald-500'
                                }`}
                              />
                              <span>{c}</span>
                            </span>
                            {isSelected && (
                              <span className="text-[10px] font-mono text-sky-300">LIVE</span>
                            )}
                          </button>
                        );
                      })}
                      <div className="my-1 border-t border-slate-100" />
                      <button
                        type="button"
                        onClick={() => {
                          setCityDropdownOpen(false);
                          void detectLiveLocation();
                        }}
                        className="w-full px-3 py-1.5 rounded-xl text-xs font-semibold text-left flex items-center gap-2 text-sky-700 hover:bg-sky-50 cursor-pointer"
                      >
                        <LocateFixed className="w-3.5 h-3.5 shrink-0" />
                        <span>Use My Live GPS</span>
                      </button>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            <motion.button
              type="button"
              whileHover={{
                y: -2,
                scale: 1.025,
                boxShadow:
                  '0 18px 38px -8px rgba(14, 165, 233, 0.26), 0 10px 22px -6px rgba(15, 23, 42, 0.14)',
              }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 480, damping: 20 }}
              onClick={() => void detectLiveLocation()}
              disabled={locatingUser}
              title={locationError || 'Detect your live GPS air quality'}
              aria-label="Use live GPS location"
              className={`px-3 py-1.5 text-xs font-semibold backdrop-blur-2xl border rounded-full shadow-[0_8px_20px_-8px_rgba(15,23,42,0.1)] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                liveCoords
                  ? 'bg-sky-600 text-white border-sky-500'
                  : 'bg-gradient-to-b from-white/95 to-white/80 hover:from-white hover:to-white/95 border-white/85 border-b-slate-200/40 text-slate-900'
              }`}
            >
              <LocateFixed className={`w-3.5 h-3.5 ${locatingUser ? 'animate-spin' : ''}`} />
              <span>{locatingUser ? 'Locating' : liveCoords ? 'Live GPS' : 'My Location'}</span>
            </motion.button>

            <form onSubmit={handleCitySearch} className="hidden sm:flex items-center">
              <motion.div
                whileHover={{
                  y: -1.5,
                  boxShadow:
                    '0 16px 34px -8px rgba(14, 165, 233, 0.22), 0 8px 20px -6px rgba(15, 23, 42, 0.1)',
                }}
                transition={{ type: 'spring', stiffness: 480, damping: 20 }}
                className="relative rounded-full"
              >
                <input
                  type="text"
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  placeholder="Search any city..."
                  aria-label="Search any city for air quality"
                  className="w-40 pl-3.5 pr-8 py-1.5 text-xs bg-gradient-to-b from-white/95 to-white/80 backdrop-blur-2xl border border-white/85 border-b-slate-200/40 text-slate-900 placeholder:text-slate-400 rounded-full shadow-[0_8px_20px_-8px_rgba(15,23,42,0.08)]"
                />
                <button
                  type="submit"
                  aria-label="Submit city search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-900"
                >
                  <Search className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            </form>

            {/* Segmented AQI Scale Switcher Pill */}
            <motion.div
              role="group"
              aria-label="Select Air Quality Index Methodology Scale"
              whileHover={{
                y: -2,
                scale: 1.02,
                boxShadow:
                  '0 18px 38px -8px rgba(14, 165, 233, 0.24), 0 10px 22px -6px rgba(15, 23, 42, 0.12)',
              }}
              transition={{ type: 'spring', stiffness: 480, damping: 20 }}
              className="flex items-center p-0.5 bg-gradient-to-b from-white/95 to-white/80 backdrop-blur-2xl border border-white/85 border-b-slate-200/40 rounded-full shadow-[0_8px_20px_-8px_rgba(15,23,42,0.08)]"
            >
              <button
                type="button"
                onClick={() => setAqiScale('IN_CPCB')}
                className={`px-3 py-1 text-xs font-medium rounded-full whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  aqiScale === 'IN_CPCB'
                    ? 'bg-slate-950 text-white'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                Indian CPCB
              </button>
              <button
                type="button"
                onClick={() => setAqiScale('US_EPA')}
                className={`px-3 py-1 text-xs font-medium rounded-full whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  aqiScale === 'US_EPA'
                    ? 'bg-slate-950 text-white'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                US EPA
              </button>
            </motion.div>

            <motion.button
              type="button"
              whileHover={{
                y: -2,
                scale: 1.025,
                boxShadow:
                  '0 18px 38px -8px rgba(14, 165, 233, 0.26), 0 10px 22px -6px rgba(15, 23, 42, 0.14)',
              }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 480, damping: 20 }}
              onClick={() => refreshSnapshot(activeCity, true)}
              disabled={loadingSnapshot}
              aria-label="Refresh environmental data"
              className="px-3.5 py-1.5 text-xs font-medium text-slate-900 bg-gradient-to-b from-white/95 to-white/80 hover:from-white hover:to-white/95 backdrop-blur-2xl border border-white/85 border-b-slate-200/40 rounded-full flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-[0_8px_20px_-8px_rgba(15,23,42,0.1)] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingSnapshot ? 'animate-spin' : ''}`} />
              <span>{loadingSnapshot ? 'Syncing' : 'Refresh'}</span>
            </motion.button>
          </div>
        </motion.header>

        {/* Mobile Drawer Navigation with AnimatePresence */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              aria-label="Mobile Navigation Drawer"
              className="lg:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-1 overflow-hidden"
            >
              {PRIMARY_NAV.concat(ACCOUNT_NAV).map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-2 text-xs font-medium rounded-full ${
                      active
                        ? 'bg-slate-950 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </motion.nav>
          )}
        </AnimatePresence>

        {/* Main Workspace Body (with backdrop-filter: blur(16px) and background: rgba(255, 255, 255, 0.7) from globals.css) */}
        <main className="main-page-container flex-1 px-4 sm:px-8 py-6 m-3 sm:m-5 rounded-[32px] border border-white/80 shadow-[0_16px_48px_-16px_rgba(15,23,42,0.06)] max-w-7xl w-full mx-auto">
          {needsLocationPrompt && (
            <div className="mb-5 p-4 rounded-2xl bg-sky-50/90 border border-sky-200 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-sky-950">
                    Where would you like to check air quality?
                  </div>
                  <div className="text-[11px] text-sky-800">
                    {locationError || 'Location permission was denied. Pick a city or search below.'}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void detectLiveLocation()}
                    className="px-3 py-1.5 rounded-full bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <LocateFixed className="w-3.5 h-3.5" />
                    <span>Retry GPS</span>
                  </button>
                  <button
                    type="button"
                    onClick={dismissLocationPrompt}
                    className="p-1.5 rounded-full text-sky-700 hover:bg-sky-100 cursor-pointer"
                    aria-label="Close location prompt"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!cityInput.trim()) return;
                    setActiveCity(cityInput.trim());
                    setCityInput('');
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={cityInput}
                    onChange={(e) => setCityInput(e.target.value)}
                    placeholder="Enter city or neighborhood..."
                    className="px-3 py-1.5 text-xs bg-white border border-sky-200 rounded-full text-slate-900 w-52"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-full bg-slate-950 text-white text-xs font-semibold cursor-pointer"
                  >
                    Find
                  </button>
                </form>
                {QUICK_CITIES.slice(0, 6).map((c) => (
                  <button
                    key={`prompt-${c}`}
                    type="button"
                    onClick={() => setActiveCity(c)}
                    className="px-3 py-1 text-xs font-medium bg-white hover:bg-sky-100 text-slate-800 border border-sky-200 rounded-full cursor-pointer"
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}
          {locationError && !needsLocationPrompt && (
            <div className="mb-4 px-4 py-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-2">
              <span>{locationError}</span>
            </div>
          )}
          {subtitle && (
            <p className="text-xs sm:text-sm text-slate-500 mb-5 max-w-3xl leading-relaxed">
              {subtitle}
            </p>
          )}
          <PixelPageTransition pageKey={pathname}>{children}</PixelPageTransition>
        </main>
      </div>

      {/* Real-Time PM2.5 Threshold Notification Toast (Only on verified data; positioned safely on 390px mobile) */}
      <AnimatePresence>
        {lastDesktopNotification && snapshot?.verification?.canTriggerLiveAlerts !== false && (
          <motion.aside
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.3 }}
            aria-live="polite"
            className="fixed bottom-3 inset-x-3 sm:inset-x-auto sm:bottom-5 sm:right-5 z-50 sm:max-w-md sm:w-full rounded-2xl sm:rounded-3xl bg-white/95 backdrop-blur-2xl border border-rose-200/90 p-3.5 sm:p-4 shadow-[0_22px_50px_-12px_rgba(15,23,42,0.22)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-rose-800">
                <Bell className="w-3.5 h-3.5 text-rose-600" />
                <span>
                  {lastDesktopNotification.deliveredViaBrowserApi
                    ? 'Desktop Notification Dispatched'
                    : 'Real-Time PM2.5 Threshold Alert'}
                </span>
              </div>
              <button
                type="button"
                onClick={dismissLastDesktopNotification}
                aria-label="Dismiss PM2.5 notification"
                className="p-1 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="mt-1.5 text-xs font-bold text-slate-950">
              {lastDesktopNotification.title}
            </div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed line-clamp-2">
              {lastDesktopNotification.message}
            </p>
            <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <Link
                href="/alerts"
                onClick={dismissLastDesktopNotification}
                className="font-semibold text-emerald-900 hover:underline"
              >
                Configure PM2.5 Threshold ({lastDesktopNotification.thresholdPm25} µg/m³) →
              </Link>
              {notificationPermission === 'default' && (
                <button
                  type="button"
                  onClick={() => void requestDesktopNotificationPermission()}
                  className="px-2.5 py-1 rounded-full bg-slate-950 text-white font-medium hover:bg-slate-800"
                >
                  Allow OS Desktop Push
                </button>
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}

