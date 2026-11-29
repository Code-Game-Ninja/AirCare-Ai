'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useSpring,
  useMotionValueEvent,
} from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Cloud,
  Compass,
  MapPin,
  ShieldAlert,
  Sparkles,
  Sun,
  Wind,
  Zap,
  Clock,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  Download,
} from 'lucide-react';
import { useAirCare } from '@/components/layout/AirCareProvider';
import {
  AnimatedNumber,
  PixelCard,
  PixelSection,
  PixelSegmentedAQIMeter,
} from '@/components/ui/PixelAnimations';

const SERVICE_TABS = [
  {
    id: 'daily',
    label: 'daily data',
    tag: '/daily data',
    icon: Cloud,
    headline: 'Stay prepared for upcoming winter smog with accurate daily atmospheric data.',
    description:
      'AirCare AI orchestrates Open-Meteo CAMS, Indian CPCB National AQI breakpoints, and boundary-layer meteorology into a unified 5-step explanation engine.',
    ctaHref: '/dashboard',
    ctaText: 'Open Dashboard',
  },
  {
    id: 'tracker',
    label: 'smog tracker',
    tag: '/smog tracker',
    icon: Zap,
    headline: 'Track PM2.5, PM10, NO2, and temperature inversion layers in real time.',
    description:
      'Distinguishes authentic Indian CPCB 6-pollutant sub-indices from US EPA scales without ever mislabeling raw gravimetric readings (µg/m³).',
    ctaHref: '/map',
    ctaText: 'Explore Station Map',
  },
  {
    id: 'warnings',
    label: 'health warnings',
    tag: '/health warnings',
    icon: ShieldAlert,
    headline: 'Protect children, seniors, and sensitive lungs with N95 & HEPA guidance.',
    description:
      'Calculates room-specific Clean Air Delivery Rate (CADR in m³/h) for 4.8–6.0 ACH and locks high-ventilation outdoor cycling when smog turns severe.',
    ctaHref: '/indoor-air',
    ctaText: 'Calculate Room CADR',
  },
  {
    id: 'slots',
    label: 'time slots',
    tag: '/time slots',
    icon: Clock,
    headline: 'Time your outdoor walks and home ventilation to the afternoon solar trough.',
    description:
      'Identifies the 01:30 PM – 04:30 PM boundary-layer expansion window when PM2.5 drops by 30–45%, cutting your household particulate dose.',
    ctaHref: '/daily-plan',
    ctaText: 'View Daily Routine',
  },
] as const;

const FAQ_ITEMS = [
  {
    q: 'Why does Indian CPCB National AQI differ from the US EPA AQI at the same PM2.5 reading?',
    a: 'The US EPA scale assigns an AQI of 100 at 35.4 µg/m³ of PM2.5 and 150 at 55.4 µg/m³, whereas the Indian Central Pollution Control Board (CPCB) National AQI assigns 100 at 60 µg/m³ and 200 at 90 µg/m³. AirCare AI calculates both scales authentically from raw pollutant concentrations (µg/m³) using official linear breakpoint interpolation.',
  },
  {
    q: 'How does AirCare AI automatically select which environmental APIs to query?',
    a: 'When you ask a question like "Is it safe to exercise outside in Delhi tomorrow morning?", our API Orchestrator parses spatial, temporal, and physiological requirements and automatically queries OpenStreetMap Nominatim, Open-Meteo CAMS Air Quality, Boundary Layer Meteorology, and the CPCB/SPCB station catalog.',
  },
  {
    q: 'Can indoor houseplants replace a HEPA air purifier during winter smog?',
    a: 'No. Controlled chamber studies demonstrate that houseplants have negligible particulate matter (PM2.5) removal rates in real homes. Achieving 4.8 to 6 Air Changes per Hour (ACH) requires mechanical True HEPA H13 filtration properly sized to your room volume (CADR in m³/h).',
  },
  {
    q: 'Does personal carbon (CO2) reduction immediately lower my city’s PM2.5 reading?',
    a: 'AirCare AI strictly distinguishes greenhouse gas emissions (CO2) from local ambient particulate pollution (PM2.5) and personal inhalation exposure. Switching from a solo petrol car to the Metro immediately avoids ~150 g CO2/km and cuts your personal in-transit PM2.5 exposure by ~62%.',
  },
];

const MONITORED_CITIES = [
  { name: 'New Delhi', region: 'Delhi NCR, India', tag: 'CPCB Hub' },
  { name: 'Mumbai', region: 'Maharashtra, India', tag: 'Coastal Airshed' },
  { name: 'Bengaluru', region: 'Karnataka, India', tag: 'Deccan Plateau' },
  { name: 'Kolkata', region: 'West Bengal, India', tag: 'Indo-Gangetic' },
  { name: 'Chennai', region: 'Tamil Nadu, India', tag: 'Bay Corridor' },
  { name: 'Hyderabad', region: 'Telangana, India', tag: 'Urban Basin' },
  { name: 'Pune', region: 'Maharashtra, India', tag: 'Western Ghats' },
  { name: 'London', region: 'United Kingdom', tag: 'Global Reference' },
] as const;

export default function LandingPage() {
  const { activeCity, setActiveCity, snapshot, aqiScale, setAqiScale } = useAirCare();
  const [activeTabIdx, setActiveTabIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [cityMenuOpen, setCityMenuOpen] = useState(false);

  // Smart scroll-up sticky navbar state
  const [navVisible, setNavVisible] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);
  const lastScrollY = useRef(0);

  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const prev = lastScrollY.current;
    const delta = latest - prev;
    setIsScrolled(latest > 48);

    if (latest <= 64) {
      setNavVisible(true);
    } else if (delta < -4) {
      // Scrolling UP -> reveal sticky navbar smoothly
      setNavVisible(true);
    } else if (delta > 6 && latest > 120) {
      // Scrolling DOWN past hero top -> tuck navbar away & close open dropdown
      setNavVisible(false);
      setCityMenuOpen(false);
    }
    lastScrollY.current = latest;
  });

  // Unified, ultra-fluid critically-damped physics spring for Hero card shrink
  const smoothScrollY = useSpring(scrollY, {
    stiffness: 105,
    damping: 38,
    mass: 0.78,
    restDelta: 0.0001,
  });

  // Weightier, higher-inertia useSpring configuration (increased damping & mass) for Hero background image parallax
  const weightyParallaxScrollY = useSpring(scrollY, {
    stiffness: 88,
    damping: 46,
    mass: 1.18,
    restDelta: 0.0001,
  });

  // At scrollY=0: full-bleed 100vw x 100vh (scale 1, borderRadius 0px).
  // As user scrolls down to 400px: smoothly morphs into a floating rounded card (scale 0.915, borderRadius 36px)
  const heroScale = useTransform(smoothScrollY, [0, 400], [1, 0.915]);
  const heroRadius = useTransform(smoothScrollY, [0, 400], [0, 36]);
  const heroY = useTransform(smoothScrollY, [0, 400], [0, -6]);

  // Frame-rate-optimized multi-plane parallax driven by the weightier parallax spring
  const heroBgY = useTransform(weightyParallaxScrollY, [0, 700], [0, 84]);
  const heroBgScale = useTransform(weightyParallaxScrollY, [0, 700], [1.15, 1.0]);
  const heroRingY = useTransform(weightyParallaxScrollY, [0, 580], [0, -28]);
  const heroRingScale = useTransform(weightyParallaxScrollY, [0, 480], [1, 0.9]);
  const heroContentY = useTransform(weightyParallaxScrollY, [0, 580], [0, -18]);
  const secondaryBgY = useTransform(weightyParallaxScrollY, [200, 1400], [-18, 24]);

  const activeAqi = aqiScale === 'IN_CPCB' ? snapshot?.indianAqi : snapshot?.usAqi;
  const activeService = SERVICE_TABS[activeTabIdx];
  const ServiceIcon = activeService.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-screen bg-[#F3F5F7] text-slate-900 pb-10"
    >
      {/* ====================================================================
          SMART SCROLL-UP STICKY NAVBAR — DETACHED FLOATING PILL ISLANDS
          Snappy spring scroll-up reveal + Framer Motion whileHover shadow-expansion
          ==================================================================== */}
      <motion.header
        initial={{ y: -28, opacity: 0 }}
        animate={{
          y: navVisible ? 0 : -110,
          opacity: navVisible ? 1 : 0,
        }}
        transition={{
          type: 'spring',
          stiffness: 460,
          damping: 22,
          mass: 0.5,
        }}
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 pointer-events-none ${
          isScrolled
            ? 'py-3 backdrop-blur-[32px] backdrop-saturate-150 bg-gradient-to-r from-white/65 via-white/50 to-sky-50/55 border-b border-white/40 shadow-[0_10px_36px_-16px_rgba(15,23,42,0.08)]'
            : 'py-4 sm:py-6 bg-transparent border-b border-transparent'
        }`}
      >
        <div className="mx-auto max-w-[1380px] px-4 sm:px-8 flex flex-wrap items-center justify-between gap-3">
          {/* LEFT ISLAND: Circular Quick-Action Button + Brand Pill with Status Badges */}
          <div className="pointer-events-auto flex items-center gap-2">
            <motion.div
              whileHover={{
                y: -2,
                scale: 1.05,
                boxShadow:
                  '0 20px 42px -8px rgba(14, 165, 233, 0.34), 0 10px 24px -6px rgba(15, 23, 42, 0.28)',
              }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 480, damping: 20 }}
              className="rounded-full"
            >
              <Link
                href="/dashboard"
                aria-label="Open Live Telemetry Workspace"
                className="w-10 h-10 rounded-full bg-slate-950/90 hover:bg-slate-950 text-white backdrop-blur-2xl border border-white/20 shadow-[0_10px_24px_-8px_rgba(15,23,42,0.24)] flex items-center justify-center"
              >
                <Compass className="w-4 h-4 text-sky-400" />
              </Link>
            </motion.div>

            <motion.div
              whileHover={{
                y: -2,
                scale: 1.02,
                boxShadow:
                  '0 20px 44px -8px rgba(14, 165, 233, 0.24), 0 12px 28px -6px rgba(15, 23, 42, 0.16)',
              }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 480, damping: 20 }}
              className="rounded-full"
            >
              <Link
                href="/"
                className="h-10 pl-4 pr-1.5 rounded-full backdrop-blur-[28px] bg-gradient-to-b from-white/95 to-white/80 border border-white/85 border-b-slate-200/40 shadow-[0_10px_26px_-10px_rgba(15,23,42,0.14)] flex items-center gap-2.5"
                style={{ fontFamily: 'var(--font-display), sans-serif' }}
              >
                <span className="text-xs font-semibold tracking-tight text-slate-950">
                  AirCare AI
                </span>
                <span className="text-[11px] font-medium text-slate-500 hidden sm:inline">
                  Breathe Better
                </span>
                <span className="flex items-center gap-1 pl-1">
                  <span className="w-6 h-6 rounded-full bg-slate-100/90 text-slate-700 flex items-center justify-center text-[10px] font-mono font-semibold">
                    IN
                  </span>
                  <span className="w-7 h-7 rounded-full bg-slate-950 text-sky-400 flex items-center justify-center shadow-2xs">
                    <span className="w-2.5 h-2.5 rounded-full border-2 border-sky-400" />
                  </span>
                </span>
              </Link>
            </motion.div>
          </div>

          {/* CENTER ISLAND: Custom Glass City Selector Popover + Live Temp + Scale & AQI Badges */}
          <div className="pointer-events-auto relative">
            <motion.div
              whileHover={{
                y: -2,
                scale: 1.015,
                boxShadow:
                  '0 20px 44px -8px rgba(14, 165, 233, 0.24), 0 12px 28px -6px rgba(15, 23, 42, 0.16)',
              }}
              transition={{ type: 'spring', stiffness: 480, damping: 20 }}
              className="h-10 p-1 pl-3.5 rounded-full backdrop-blur-[28px] bg-gradient-to-b from-white/95 to-white/80 border border-white/85 border-b-slate-200/40 shadow-[0_10px_26px_-10px_rgba(15,23,42,0.16)] flex items-center gap-2"
            >
              <button
                type="button"
                onClick={() => setCityMenuOpen((prev) => !prev)}
                aria-expanded={cityMenuOpen}
                aria-haspopup="listbox"
                aria-label="Select monitored city"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:text-sky-700 transition-colors cursor-pointer py-1 pr-1"
              >
                <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span className="whitespace-nowrap">
                  {activeCity}
                  <span className="hidden sm:inline font-normal text-slate-500">
                    , {snapshot?.location.country || 'India'}
                  </span>
                </span>
                <span className="font-mono tabular-nums font-bold text-slate-950 pl-1">
                  <AnimatedNumber value={snapshot?.weather.temperatureC ?? 16} decimals={0} />
                  °C
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                    cityMenuOpen ? 'rotate-180 text-slate-900' : ''
                  }`}
                />
              </button>

              {/* Circular AQI Scale Switcher & Live AQI Pill inside Center Capsule */}
              <div className="flex items-center gap-1 pl-1 border-l border-slate-200/70">
                <button
                  type="button"
                  onClick={() => setAqiScale(aqiScale === 'IN_CPCB' ? 'US_EPA' : 'IN_CPCB')}
                  title="Switch between Indian CPCB and US EPA AQI scales"
                  className="h-7 px-2.5 rounded-full bg-slate-100/90 hover:bg-slate-200/80 text-slate-800 text-[11px] font-mono font-semibold tabular-nums flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <span>{aqiScale === 'IN_CPCB' ? 'CPCB' : 'EPA'}</span>
                  <AnimatedNumber value={activeAqi?.aqi ?? 312} />
                </button>
                <Link
                  href="/map"
                  aria-label="Explore Air Quality Station Map"
                  title="Explore Station Map"
                  className="w-7 h-7 rounded-full bg-slate-100/90 hover:bg-slate-950 text-slate-700 hover:text-white flex items-center justify-center transition-colors"
                >
                  <Sun className="w-3.5 h-3.5" />
                </Link>
              </div>
            </motion.div>

            {/* Custom Animated Frosted Glass City Popover Menu */}
            <AnimatePresence>
              {cityMenuOpen && (
                <>
                  <div
                    aria-hidden="true"
                    onClick={() => setCityMenuOpen(false)}
                    className="fixed inset-0 z-40"
                  />
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                    role="listbox"
                    aria-label="Monitored Cities"
                    className="absolute left-1/2 -translate-x-1/2 mt-2.5 w-72 rounded-3xl bg-gradient-to-b from-white/95 to-white/88 backdrop-blur-[32px] border border-white/90 shadow-[0_24px_60px_-12px_rgba(15,23,42,0.26)] p-2 z-50"
                  >
                    <div className="px-3 py-1.5 flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      <span>Select Monitored Airshed</span>
                      <span className="text-sky-600 font-semibold">LIVE CAMS</span>
                    </div>
                    <div className="space-y-0.5 max-h-64 overflow-y-auto">
                      {MONITORED_CITIES.map((cityObj) => {
                        const isSelected =
                          activeCity.toLowerCase() === cityObj.name.toLowerCase();
                        return (
                          <button
                            key={cityObj.name}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              setActiveCity(cityObj.name);
                              setCityMenuOpen(false);
                            }}
                            className={`w-full px-3 py-2 rounded-2xl text-left flex items-center justify-between transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-slate-950 text-white shadow-xs'
                                : 'text-slate-800 hover:bg-slate-100/90'
                            }`}
                          >
                            <div>
                              <div className="text-xs font-semibold flex items-center gap-1.5">
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    isSelected ? 'bg-sky-400' : 'bg-emerald-500'
                                  }`}
                                />
                                <span>{cityObj.name}</span>
                              </div>
                              <div
                                className={`text-[10px] pl-3 ${
                                  isSelected ? 'text-slate-300' : 'text-slate-400'
                                }`}
                              >
                                {cityObj.region}
                              </div>
                            </div>
                            <span
                              className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                                isSelected
                                  ? 'bg-white/15 text-sky-300'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {cityObj.tag}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {/* RIGHT ISLAND: Detached Floating Navigation Pills with whileHover shadow-expansion */}
          <nav
            aria-label="Primary Navigation"
            className="pointer-events-auto hidden md:flex items-center gap-2"
          >
            <motion.div
              whileHover={{
                y: -2,
                scale: 1.03,
                boxShadow:
                  '0 20px 44px -8px rgba(14, 165, 233, 0.35), 0 12px 26px -6px rgba(15, 23, 42, 0.3)',
              }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 480, damping: 20 }}
              className="rounded-full"
            >
              <Link
                href="/assistant"
                className="h-10 px-4 rounded-full bg-slate-950/90 hover:bg-slate-950 text-white text-xs font-medium backdrop-blur-[28px] border border-white/15 shadow-[0_10px_26px_-10px_rgba(15,23,42,0.22)] flex items-center gap-2"
              >
                <span>aircare.ai</span>
                <Sparkles className="w-3.5 h-3.5 text-sky-400" />
              </Link>
            </motion.div>

            <motion.div
              whileHover={{
                y: -2,
                scale: 1.03,
                boxShadow:
                  '0 20px 44px -8px rgba(14, 165, 233, 0.26), 0 12px 26px -6px rgba(15, 23, 42, 0.16)',
              }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 480, damping: 20 }}
              className="rounded-full"
            >
              <Link
                href="/daily-plan"
                className="h-10 px-4 rounded-full text-xs font-semibold backdrop-blur-[28px] bg-gradient-to-b from-white/95 to-white/80 hover:from-white hover:to-white/95 text-slate-900 border border-white/85 border-b-slate-200/40 shadow-[0_10px_26px_-10px_rgba(15,23,42,0.14)] flex items-center"
              >
                Daily Plan
              </Link>
            </motion.div>

            <motion.div
              whileHover={{
                y: -2,
                scale: 1.03,
                boxShadow:
                  '0 20px 44px -8px rgba(14, 165, 233, 0.26), 0 12px 26px -6px rgba(15, 23, 42, 0.16)',
              }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 480, damping: 20 }}
              className="rounded-full"
            >
              <Link
                href="/indoor-air"
                className="h-10 px-4 rounded-full text-xs font-semibold backdrop-blur-[28px] bg-gradient-to-b from-white/95 to-white/80 hover:from-white hover:to-white/95 text-slate-900 border border-white/85 border-b-slate-200/40 shadow-[0_10px_26px_-10px_rgba(15,23,42,0.14)] flex items-center"
              >
                Indoor HEPA
              </Link>
            </motion.div>

            <motion.div
              whileHover={{
                y: -2,
                scale: 1.03,
                boxShadow:
                  '0 20px 44px -8px rgba(14, 165, 233, 0.26), 0 12px 26px -6px rgba(15, 23, 42, 0.16)',
              }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 480, damping: 20 }}
              className="rounded-full"
            >
              <Link
                href="/login"
                className="h-10 px-4 rounded-full text-xs font-semibold backdrop-blur-[28px] bg-gradient-to-b from-white/95 to-white/80 hover:from-white hover:to-white/95 text-slate-900 border border-white/85 border-b-slate-200/40 shadow-[0_10px_26px_-10px_rgba(15,23,42,0.14)] flex items-center"
              >
                Login
              </Link>
            </motion.div>

            <motion.div
              whileHover={{
                y: -2,
                scale: 1.03,
                boxShadow:
                  '0 20px 44px -8px rgba(14, 165, 233, 0.26), 0 12px 26px -6px rgba(15, 23, 42, 0.16)',
              }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 480, damping: 20 }}
              className="rounded-full"
            >
              <Link
                href="/signup"
                className="h-10 px-4 rounded-full text-xs font-semibold backdrop-blur-[28px] bg-gradient-to-b from-white/95 to-white/80 hover:from-white hover:to-white/95 text-slate-900 border border-white/85 border-b-slate-200/40 shadow-[0_10px_26px_-10px_rgba(15,23,42,0.14)] flex items-center"
              >
                Sign Up
              </Link>
            </motion.div>

            <motion.div
              whileHover={{
                y: -2,
                scale: 1.03,
                boxShadow:
                  '0 20px 44px -8px rgba(14, 165, 233, 0.28), 0 12px 26px -6px rgba(15, 23, 42, 0.18)',
              }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 480, damping: 20 }}
              className="rounded-full"
            >
              <Link
                href="/dashboard"
                className="h-10 pl-4 pr-1.5 rounded-full text-xs font-semibold backdrop-blur-[28px] bg-gradient-to-b from-white/95 to-white/80 hover:from-white hover:to-white/95 text-slate-950 border border-white/85 border-b-slate-200/40 shadow-[0_10px_26px_-10px_rgba(15,23,42,0.14)] flex items-center gap-2"
              >
                <span>Dashboard</span>
                <span className="w-7 h-7 rounded-full bg-slate-950 text-white flex items-center justify-center">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            </motion.div>
          </nav>
        </div>
      </motion.header>

      {/* ====================================================================
          HERO SECTION — STICKY SCROLL STAGE: STARTS FULL-BLEED 100VW/100VH,
          SHRINKS SMOOTHLY ON SCROLL DOWN WITH ZERO JITTER OR TRANSFORM CONFLICT
          ==================================================================== */}
      <div className="relative w-full h-[114vh] sm:h-[118vh]">
        <div className="sticky top-0 h-screen w-full overflow-hidden flex items-center justify-center">
          {/* Outer Scroll-Driven Shrink Frame (purely driven by smoothScrollY MotionValues, no competing animate={{ scale }}) */}
          <motion.section
            style={{
              scale: heroScale,
              borderRadius: heroRadius,
              y: heroY,
            }}
            className="relative w-full h-full overflow-hidden flex flex-col justify-between px-5 sm:px-10 lg:px-16 pt-24 pb-8 sm:pt-28 sm:pb-10 text-white shadow-[0_28px_70px_-15px_rgba(15,23,42,0.24)] will-change-transform origin-center transform-gpu"
          >
            {/* Dedicated Scroll Parallax Layer (purely driven by smoothScrollY MotionValues) */}
            <motion.div
              style={{ y: heroBgY, scale: heroBgScale }}
              className="absolute -inset-y-20 inset-x-0 will-change-transform transform-gpu pointer-events-none"
            >
              {/* Separate Site-Load Entrance Wrapper so entrance scale never fights scroll scale */}
              <motion.div
                initial={{ scale: 1.08, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                className="relative w-full h-full will-change-transform"
              >
                <Image
                  src="/images/hero_clean_air_city_1795888550324.jpg"
                  alt="Architectural urban towers under an atmospheric sky"
                  fill
                  priority
                  sizes="100vw"
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
              </motion.div>
            </motion.div>

            {/* Atmospheric Sky & Horizon Vignette */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#1E3A5F]/65 via-[#2C5270]/42 to-[#0F172A]/82 pointer-events-none" />

            {/* Centered Dashed Orbital Rings (Scroll Parallax Wrapper decoupled from Site-Load Entrance Wrapper) */}
            <motion.div
              aria-hidden="true"
              style={{ scale: heroRingScale, y: heroRingY }}
              className="pointer-events-none absolute inset-0 flex items-center justify-center will-change-transform transform-gpu"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.72, rotate: -12 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ duration: 1.0, delay: 0.65, ease: [0.16, 1, 0.3, 1] }}
                className="w-[330px] h-[330px] sm:w-[490px] sm:h-[490px] rounded-full border border-dashed border-white/35"
              />
            </motion.div>
            <motion.div
              aria-hidden="true"
              style={{ scale: heroRingScale, y: heroRingY }}
              className="pointer-events-none absolute inset-0 flex items-center justify-center will-change-transform transform-gpu"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 1.1, delay: 0.74, ease: [0.16, 1, 0.3, 1] }}
                className="w-[460px] h-[460px] sm:w-[660px] sm:h-[660px] rounded-full border border-white/12"
              />
            </motion.div>

            {/* Top Spacer for Floating Sticky Navbar */}
            <div className="h-4" />

            {/* Center Orbital Display Headline & Frosted CTA with Staggered Entrance & Subtle Foreground Parallax */}
            <motion.div
              style={{ y: heroContentY }}
              className="relative z-10 my-auto py-12 text-center max-w-3xl mx-auto will-change-transform transform-gpu"
            >
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.65, delay: 0.72, ease: [0.22, 1, 0.36, 1] }}
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-pill text-xs font-medium text-white/95 mb-6"
              >
                <span>Live Atmospheric &amp; Winter Smog Companion</span>
                <span>·</span>
                <span className="font-mono tabular-nums">
                  PM2.5 <AnimatedNumber value={snapshot?.pollutants.pm25 ?? 168} decimals={1} /> µg/m³
                </span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, delay: 0.76, ease: [0.16, 1, 0.3, 1] }}
                className="font-normal tracking-tight text-white mb-9"
                style={{
                  fontFamily: 'var(--font-display), sans-serif',
                  fontSize: 'clamp(2.65rem, 5.6vw, 4.75rem)',
                  lineHeight: 1.06,
                  textWrap: 'balance',
                }}
              >
                <span className="inline-block overflow-hidden align-bottom">
                  <motion.span
                    initial={{ y: '100%' }}
                    animate={{ y: '0%' }}
                    transition={{ duration: 0.7, delay: 0.76, ease: [0.16, 1, 0.3, 1] }}
                    className="inline-block"
                  >
                    Precise
                  </motion.span>
                </span>{' '}
                <motion.span
                  initial={{ scale: 0, rotate: -45 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{
                    type: 'spring',
                    stiffness: 260,
                    damping: 18,
                    delay: 0.98,
                  }}
                  className="inline-flex items-center justify-center w-11 h-11 sm:w-13 sm:h-13 rounded-full border border-dashed border-white/60 bg-white/15 backdrop-blur-md align-middle mx-1"
                >
                  <Sun className="w-5 h-5 sm:w-6 sm:h-6 text-sky-200" />
                </motion.span>{' '}
                <span className="inline-block overflow-hidden align-bottom">
                  <motion.span
                    initial={{ y: '100%' }}
                    animate={{ y: '0%' }}
                    transition={{ duration: 0.7, delay: 0.84, ease: [0.16, 1, 0.3, 1] }}
                    className="inline-block"
                  >
                    air quality,
                  </motion.span>
                </span>
                <br />
                <span className="inline-block overflow-hidden align-bottom">
                  <motion.span
                    initial={{ y: '100%' }}
                    animate={{ y: '0%' }}
                    transition={{ duration: 0.7, delay: 0.92, ease: [0.16, 1, 0.3, 1] }}
                    className="inline-block"
                  >
                    precisely for you.
                  </motion.span>
                </span>
              </motion.h1>

              <motion.div
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.96, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-wrap items-center justify-center gap-3.5"
              >
                <Link
                  href="/dashboard"
                  className="group pl-6 pr-2 py-2 rounded-full glass-pill hover:bg-white/30 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-4"
                >
                  <span className="tracking-wider uppercase font-semibold">Let&apos;s Start</span>
                  <span className="w-9 h-9 rounded-full bg-white text-slate-950 flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </Link>

                <Link
                  href="/assistant"
                  className="px-5 py-3 rounded-full bg-slate-950/75 hover:bg-slate-950/90 border border-white/25 text-white text-xs sm:text-sm font-medium backdrop-blur-md"
                >
                  Ask AI Assistant
                </Link>
              </motion.div>
            </motion.div>

            {/* Bottom Floating Bar: Left Assistant Card & Right Telemetry Link */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.48, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 max-w-[1340px] w-full mx-auto flex flex-wrap items-end justify-between gap-4"
            >
              <PixelCard className="bg-white text-slate-900 rounded-full p-2 pr-5 flex items-center gap-3 max-w-sm shadow-lg">
                <div className="flex items-center gap-1">
                  <span className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-600">
                    <Compass className="w-4 h-4" />
                  </span>
                  <span className="w-8 h-8 rounded-full bg-slate-950 text-white flex items-center justify-center">
                    <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                  </span>
                </div>
                <div className="text-[11px] leading-tight text-slate-600">
                  <strong className="text-slate-950 font-semibold">AirCare AI Agent</strong> — 12
                  autonomous tools for CPCB AQI, HEPA CADR &amp; safe transit.
                </div>
              </PixelCard>

              <Link
                href="/impact"
                className="px-4 py-2 rounded-full bg-white/95 hover:bg-white text-slate-950 text-xs font-semibold flex items-center gap-1.5 shadow-md"
              >
                <span>aircare-impact.org</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </motion.div>
          </motion.section>
        </div>
      </div>

      {/* ====================================================================
          MAIN PAGE CONTAINER — FROSTED GLASS ELEVATION (blur(16px) & rgba(255,255,255,0.7))
          ==================================================================== */}
      <main className="main-page-container relative z-10 max-w-[1380px] mx-auto mt-2 px-4 sm:px-8 lg:px-12 py-12 rounded-[36px] border border-white/80 shadow-[0_20px_60px_-20px_rgba(15,23,42,0.07)] space-y-20">
        {/* ====================================================================
            SECTION 01 (about [01]) — "Don't [guess ☉] the air quality!"
            + 5-Card Staggered Editorial Showcase
            ==================================================================== */}
        <PixelSection delay={0.08} className="relative pt-4 pb-8">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium mb-6 px-2">
            <div>
              about <sup className="text-[10px] font-mono">[01]</sup>
            </div>
            <div className="font-mono text-[11px] text-slate-500">
              7+ Integrated Sources · Indian CPCB & US EPA Scales
            </div>
          </div>

          {/* Editorial Headline with Inline Rounded Word-Capsule */}
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2
              className="font-normal text-slate-900 tracking-tight mb-4"
              style={{
                fontFamily: 'var(--font-display), sans-serif',
                fontSize: 'clamp(2rem, 4vw, 3.25rem)',
                lineHeight: 1.15,
              }}
            >
              Don&apos;t{' '}
              <span className="inline-flex items-center gap-2 px-4 py-1 rounded-2xl bg-white border border-slate-200/90 shadow-xs align-middle">
                <span>guess</span>
                <span className="w-6 h-6 rounded-full border border-slate-300 flex items-center justify-center text-slate-500 text-xs">
                  ☉
                </span>
              </span>{' '}
              the
              <br />
              air quality!
            </h2>

            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed mb-6">
              Rely on AirCare AI for year-round Indian CPCB & global pollution forecasts, indoor
              HEPA filtration sizing, and low-exposure routines for your family.
            </p>

            <Link
              href="/dashboard"
              className="inline-flex items-center gap-3 pl-5 pr-1.5 py-1.5 rounded-full bg-white border border-slate-200/90 shadow-xs hover:shadow-md text-xs font-semibold text-slate-900"
            >
              <span>Explore benefits</span>
              <span className="w-7 h-7 rounded-full bg-slate-950 text-white flex items-center justify-center">
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          </div>

          {/* 5-Card Staggered Bento Showcase (Matching the Reference Image Layout) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 items-end">
            {/* Card 1: Dark Night/Morning Smog Outlook Card */}
            <PixelCard className="relative rounded-3xl overflow-hidden bg-slate-950 text-white p-6 min-h-[290px] flex flex-col justify-between">
              <motion.div
                style={{ y: secondaryBgY }}
                className="absolute -inset-y-6 inset-x-0 pointer-events-none will-change-transform"
              >
                <Image
                  src="/images/hero_clean_air_city_1795888550324.jpg"
                  alt="Evening urban smog horizon"
                  fill
                  sizes="(max-width: 1024px) 50vw, 20vw"
                  referrerPolicy="no-referrer"
                  className="object-cover opacity-35"
                />
              </motion.div>
              <div className="relative z-10 flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-[11px] font-mono tabular-nums">
                  07:30 AM · <AnimatedNumber value={snapshot?.pollutants.pm25 ?? 168} decimals={0} /> µg/m³
                </span>
              </div>
              <div className="relative z-10">
                <p
                  className="text-lg font-normal leading-snug text-white"
                  style={{ fontFamily: 'var(--font-display), sans-serif' }}
                >
                  Daily morning &amp; evening winter smog outlooks.
                </p>
                <div className="text-[11px] text-slate-300 mt-2">
                  Inversion Risk: {snapshot?.weather.inversionRisk ?? 'High'}
                </div>
              </div>
            </PixelCard>

            {/* Card 2: Interactive Device Telemetry Preview Card */}
            <PixelCard
              delay={0.05}
              className="rounded-3xl sky-portal-gradient p-5 min-h-[250px] flex flex-col justify-between text-slate-950 border border-white/60"
            >
              <div className="bg-slate-900/90 text-white rounded-2xl p-4 shadow-md">
                <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
                  <span>{snapshot?.location.city || activeCity}</span>
                  <span className="font-mono">CPCB</span>
                </div>
                <div
                  className="text-3xl font-light tabular-nums"
                  style={{ fontFamily: 'var(--font-display), sans-serif' }}
                >
                  <AnimatedNumber value={activeAqi?.aqi ?? 312} />{' '}
                  <span className="text-xs font-normal text-sky-300">AQI</span>
                </div>
                <div className="text-xs text-slate-200 mt-1 font-medium">
                  {activeAqi?.category || 'Very Poor'} · Wear N95
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between px-2 py-1.5 rounded-full bg-white/90 text-[11px] font-medium text-slate-800">
                <span>Live Telemetry</span>
                <Link
                  href="/dashboard"
                  className="w-6 h-6 rounded-full bg-sky-500 text-white flex items-center justify-center"
                  aria-label="Open live telemetry dashboard"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </PixelCard>

            {/* Card 3: Sustainable Commute Visual Card */}
            <PixelCard
              delay={0.1}
              className="relative rounded-3xl overflow-hidden bg-slate-200 min-h-[270px] flex flex-col justify-end p-4"
            >
              <Image
                src="/images/sustainable_transit_commute_1795888552705.jpg"
                alt="Clean electric transit corridor"
                fill
                sizes="(max-width: 1024px) 50vw, 20vw"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
              <div className="relative z-10 flex items-center justify-between text-white">
                <span className="text-xs font-medium">Metro Transit (-87% CO2)</span>
                <div className="flex items-center gap-1.5">
                  <span className="w-7 h-7 rounded-full bg-white/85 text-slate-900 flex items-center justify-center">
                    <Download className="w-3.5 h-3.5" />
                  </span>
                  <span className="w-7 h-7 rounded-full bg-white/85 text-slate-900 flex items-center justify-center">
                    <Bookmark className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </PixelCard>

            {/* Card 4: Slate-Blue Atmospheric Warning Card */}
            <PixelCard
              delay={0.15}
              className="rounded-3xl bg-[#7F95A3] text-white p-6 min-h-[235px] flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-medium">
                  ☾ smog warning!
                </span>
                <Link
                  href="/alerts"
                  aria-label="View smog alerts"
                  className="w-8 h-8 rounded-full bg-white text-slate-900 flex items-center justify-center"
                >
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
              <p className="text-sm leading-relaxed text-white/95 font-normal">
                Use the <strong className="font-semibold text-white">family protection</strong>{' '}
                scheduler to time school runs and warn your household before PM2.5 peaks.
              </p>
            </PixelCard>

            {/* Card 5: Indoor Clean Sanctuary Visual Card */}
            <PixelCard
              delay={0.2}
              className="relative rounded-3xl overflow-hidden bg-slate-900 min-h-[290px] flex flex-col justify-between p-4"
            >
              <Image
                src="/images/indoor_hepa_sanctuary_1795888551495.jpg"
                alt="Sunlit apartment with True HEPA filtration"
                fill
                sizes="(max-width: 1024px) 50vw, 20vw"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
              <div className="relative z-10 flex justify-end">
                <span className="w-7 h-7 rounded-full bg-white text-rose-600 text-[10px] font-bold flex items-center justify-center shadow-sm">
                  H13
                </span>
              </div>
              <div className="relative z-10">
                <Link
                  href="/indoor-air"
                  className="w-full px-3.5 py-2 rounded-full bg-white/95 text-slate-950 text-[11px] font-semibold flex items-center justify-between shadow-sm"
                >
                  <span>hepa-cadr.guide</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </PixelCard>
          </div>
        </PixelSection>

        {/* ====================================================================
            SECTION 02 (services [02]) — SPLIT ORBITAL PORTAL & INTERACTIVE TABS
            ==================================================================== */}
        <PixelSection delay={0.16} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Column: Sky-Slate Gradient Card with Vertical Dashed Elliptical Portal */}
          <PixelCard className="lg:col-span-6 rounded-[32px] sky-portal-gradient p-8 sm:p-10 relative min-h-[540px] flex flex-col justify-between overflow-hidden">
            <div className="relative z-10 flex items-center justify-between text-xs text-white/90 font-medium">
              <div>
                services <sup className="text-[10px] font-mono">[02]</sup>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAqiScale('IN_CPCB')}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all ${
                    aqiScale === 'IN_CPCB'
                      ? 'bg-slate-950 text-white'
                      : 'bg-white/30 text-white hover:bg-white/40'
                  }`}
                >
                  Indian CPCB
                </button>
                <button
                  type="button"
                  onClick={() => setAqiScale('US_EPA')}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all ${
                    aqiScale === 'US_EPA'
                      ? 'bg-slate-950 text-white'
                      : 'bg-white/30 text-white hover:bg-white/40'
                  }`}
                >
                  US EPA
                </button>
              </div>
            </div>

            {/* Center Elliptical Portal with Floating Frosted Telemetry Pills */}
            <div className="relative my-auto py-6 flex items-center justify-center">
              {/* Outer Dashed Ellipse */}
              <div className="relative w-64 h-80 sm:w-72 sm:h-96 rounded-full border border-dashed border-white/70 p-3 flex items-center justify-center">
                <div className="relative w-full h-full rounded-full overflow-hidden shadow-inner">
                  <motion.div
                    style={{ y: secondaryBgY }}
                    className="absolute -inset-y-6 inset-x-0 pointer-events-none will-change-transform"
                  >
                    <Image
                      src="/images/hero_clean_air_city_1795888550324.jpg"
                      alt="Urban atmospheric column"
                      fill
                      sizes="(max-width: 1024px) 60vw, 30vw"
                      referrerPolicy="no-referrer"
                      className="object-cover"
                    />
                  </motion.div>
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-sky-900/20" />
                </div>

                {/* Floating Left Frosted Pill: Wind Speed */}
                <div className="absolute -left-6 sm:-left-12 top-1/2 -translate-y-1/2 px-4 py-2.5 rounded-2xl glass-pill text-white shadow-sm">
                  <div className="flex items-center gap-1.5 text-xs font-medium">
                    <Wind className="w-3.5 h-3.5" />
                    <span>Wind</span>
                  </div>
                  <div className="text-sm font-mono font-semibold tabular-nums mt-0.5">
                    <AnimatedNumber value={snapshot?.weather.windSpeedKmh ?? 6.4} decimals={1} />{' '}
                    km/h
                  </div>
                </div>

                {/* Floating Right Frosted Pill: AQI Index */}
                <div className="absolute -right-6 sm:-right-12 top-1/3 px-4 py-2.5 rounded-2xl glass-pill text-white shadow-sm">
                  <div className="flex items-center gap-1.5 text-xs font-medium">
                    <Sun className="w-3.5 h-3.5" />
                    <span>{aqiScale === 'IN_CPCB' ? 'CPCB AQI' : 'US EPA AQI'}</span>
                  </div>
                  <div className="text-sm font-mono font-semibold tabular-nums mt-0.5">
                    ↓ <AnimatedNumber value={activeAqi?.aqi ?? 312} /> ({activeAqi?.category ?? 'Very Poor'})
                  </div>
                </div>
              </div>
            </div>

            <div className="relative z-10 text-center text-xs font-medium text-slate-700 flex items-center justify-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-700" />
              <span>
                {snapshot?.location.city || activeCity}, {snapshot?.location.region || 'India'}
              </span>
            </div>
          </PixelCard>

          {/* Right Column: Interactive Service & Telemetry Card */}
          <PixelCard
            delay={0.06}
            className="lg:col-span-6 rounded-[32px] bg-[#EAEEF2] p-8 sm:p-10 flex flex-col justify-between min-h-[540px]"
          >
            {/* Top Pill Tabs */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {SERVICE_TABS.map((tab, idx) => {
                const Icon = tab.icon;
                const isSelected = idx === activeTabIdx;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTabIdx(idx)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-all ${
                      isSelected
                        ? 'bg-white text-slate-950 shadow-xs font-semibold'
                        : 'bg-white/50 text-slate-500 hover:bg-white/80 hover:text-slate-800'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>

            {/* Center Feature Explanation with Left/Right Carousel Controls */}
            <div className="my-auto py-8 flex items-center justify-between gap-4">
              <button
                type="button"
                aria-label="Previous service tab"
                onClick={() =>
                  setActiveTabIdx((prev) => (prev - 1 + SERVICE_TABS.length) % SERVICE_TABS.length)
                }
                className="w-9 h-9 rounded-full bg-white/80 hover:bg-white text-slate-700 flex items-center justify-center shrink-0 shadow-2xs"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeService.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                  className="text-center max-w-md mx-auto"
                >
                  <div className="w-12 h-12 rounded-full bg-white shadow-xs flex items-center justify-center mx-auto mb-4 text-slate-800">
                    <ServiceIcon className="w-5 h-5" />
                  </div>
                  <div className="text-xs font-mono text-slate-400 mb-2">{activeService.tag}</div>
                  <h3
                    className="text-xl sm:text-2xl font-normal text-slate-900 leading-snug mb-3"
                    style={{ fontFamily: 'var(--font-display), sans-serif' }}
                  >
                    {activeService.headline}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 leading-relaxed mb-6">
                    {activeService.description}
                  </p>

                  {/* Live Multi-Pollutant Strip */}
                  <div className="mb-6 bg-white/80 rounded-2xl p-3.5 border border-white">
                    <PixelSegmentedAQIMeter aqi={activeAqi?.aqi ?? 312} />
                  </div>

                  <Link
                    href={activeService.ctaHref}
                    className="inline-flex items-center gap-3 pl-5 pr-1.5 py-1.5 rounded-full bg-white border border-slate-200/90 shadow-xs hover:shadow-md text-xs font-semibold text-slate-900"
                  >
                    <span>{activeService.ctaText}</span>
                    <span className="w-7 h-7 rounded-full bg-slate-950 text-white flex items-center justify-center">
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </Link>
                </motion.div>
              </AnimatePresence>

              <button
                type="button"
                aria-label="Next service tab"
                onClick={() => setActiveTabIdx((prev) => (prev + 1) % SERVICE_TABS.length)}
                className="w-9 h-9 rounded-full bg-white/80 hover:bg-white text-slate-700 flex items-center justify-center shrink-0 shadow-2xs"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Bottom City Switcher Pills */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {['New Delhi', 'Mumbai', 'Bengaluru', 'Kolkata', 'London'].map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => setActiveCity(city)}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium transition-all ${
                    activeCity.toLowerCase() === city.toLowerCase()
                      ? 'bg-slate-900 text-white'
                      : 'bg-white/70 text-slate-600 hover:bg-white'
                  }`}
                >
                  {city}
                </button>
              ))}
            </div>
          </PixelCard>
        </PixelSection>

        {/* ====================================================================
            SECTION 03 (our app [03]) — "Clean-air ☁ forecast in your [pocket ↗]"
            RADIAL ORBITAL DIAGRAM
            ==================================================================== */}
        <PixelSection delay={0.22} className="pt-4 pb-8">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium mb-6 px-2">
            <div>
              our app <sup className="text-[10px] font-mono">[03]</sup>
            </div>
            <div className="font-mono text-[11px] text-slate-500">
              Autonomous 12-Tool Environmental AI Agent
            </div>
          </div>

          <div className="text-center max-w-xl mx-auto mb-14">
            <h2
              className="font-normal text-slate-900 tracking-tight"
              style={{
                fontFamily: 'var(--font-display), sans-serif',
                fontSize: 'clamp(2rem, 3.8vw, 3.1rem)',
                lineHeight: 1.15,
              }}
            >
              Clean-air <Cloud className="inline-block w-7 h-7 text-slate-700 align-middle mx-1" />{' '}
              forecast
              <br />
              in your{' '}
              <span className="inline-flex items-center gap-2 pl-4 pr-2 py-1 rounded-full bg-white border border-slate-200/90 shadow-xs align-middle">
                <span>pocket</span>
                <span className="w-7 h-7 rounded-full bg-sky-500 text-white flex items-center justify-center">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </span>
            </h2>
          </div>

          {/* Radial Orbital Diagram (3 Left Callouts + Center Pocket Device + 3 Right Callouts) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center max-w-6xl mx-auto">
            {/* Left 3 Callouts */}
            <div className="lg:col-span-4 space-y-8 text-left lg:text-right">
              <PixelCard className="bg-white/80 rounded-2xl p-4 border border-slate-200/70">
                <div className="text-xs font-semibold text-slate-900">
                  24-hour diurnal PM2.5 forecast
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Pinpoints the afternoon solar mixing trough (01:30 PM – 04:30 PM) for safe
                  ventilation and walks.
                </p>
              </PixelCard>

              <PixelCard delay={0.05} className="bg-white/80 rounded-2xl p-4 border border-slate-200/70">
                <div className="text-xs font-semibold text-slate-900">
                  Authentic Indian CPCB &amp; US EPA AQI
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Linear breakpoint interpolation across PM2.5, PM10, NO2, O3, CO, and SO2 without
                  scale confusion.
                </p>
              </PixelCard>

              <PixelCard delay={0.1} className="bg-white/80 rounded-2xl p-4 border border-slate-200/70">
                <div className="text-xs font-semibold text-slate-900">
                  Boundary-layer temperature in your location
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Detects calm winter wind inversions that trap surface vehicular and biomass smoke.
                </p>
              </PixelCard>
            </div>

            {/* Center Orbital Ring & Sleek Atmospheric Pocket Device Mockup */}
            <div className="lg:col-span-4 flex items-center justify-center relative py-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute w-80 h-80 sm:w-96 sm:h-96 rounded-full border border-dashed border-slate-300"
              />
              <PixelCard className="relative z-10 w-64 rounded-[36px] p-3 bg-[#D6E4EE] border-4 border-white shadow-xl">
                <div className="rounded-[28px] sky-portal-gradient p-5 text-white min-h-[360px] flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[11px] text-white/90">
                    <span className="font-semibold">{snapshot?.location.city || activeCity}</span>
                    <span className="px-2 py-0.5 rounded-full bg-white/20 font-mono">LIVE</span>
                  </div>

                  <div className="my-4">
                    <div
                      className="text-4xl font-light tabular-nums"
                      style={{ fontFamily: 'var(--font-display), sans-serif' }}
                    >
                      <AnimatedNumber value={snapshot?.weather.temperatureC ?? 16} decimals={0} />
                      °C
                    </div>
                    <div
                      className="text-lg font-medium text-white/95 mt-2 leading-snug"
                      style={{ fontFamily: 'var(--font-display), sans-serif' }}
                    >
                      It&apos;s {activeAqi?.category || 'Very Poor'} Air Today
                    </div>
                    <div className="text-[11px] text-white/80 mt-1 font-mono tabular-nums">
                      CPCB AQI <AnimatedNumber value={activeAqi?.aqi ?? 312} /> · PM2.5{' '}
                      <AnimatedNumber value={snapshot?.pollutants.pm25 ?? 168} decimals={0} /> µg/m³
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/25 text-center text-[10px]">
                    <div className="bg-white/15 rounded-xl p-2">
                      <div className="text-white/75">09 AM</div>
                      <div className="font-mono font-semibold mt-0.5">340</div>
                    </div>
                    <div className="bg-white/25 rounded-xl p-2">
                      <div className="text-white/90">02 PM</div>
                      <div className="font-mono font-semibold mt-0.5">185</div>
                    </div>
                    <div className="bg-white/15 rounded-xl p-2">
                      <div className="text-white/75">08 PM</div>
                      <div className="font-mono font-semibold mt-0.5">310</div>
                    </div>
                  </div>
                </div>
              </PixelCard>
            </div>

            {/* Right 3 Callouts */}
            <div className="lg:col-span-4 space-y-8 text-left">
              <PixelCard className="bg-white/80 rounded-2xl p-4 border border-slate-200/70">
                <div className="text-xs font-semibold text-slate-900">
                  ASHRAE Room HEPA CADR Sizing
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Computes exact m³/h and CFM airflow for 4.8–6.0 Air Changes per Hour in bedrooms.
                </p>
              </PixelCard>

              <PixelCard delay={0.05} className="bg-white/80 rounded-2xl p-4 border border-slate-200/70">
                <div className="text-xs font-semibold text-slate-900">
                  Animated wind &amp; commute safety lock
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Compares Metro, Bus, Carpool &amp; EV CO2 savings while locking cycling during
                  severe smog.
                </p>
              </PixelCard>

              <PixelCard delay={0.1} className="bg-white/80 rounded-2xl p-4 border border-slate-200/70">
                <div className="text-xs font-semibold text-slate-900">
                  Hourly household protection outlook
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Adapts school runs, senior walks, and N95 mask alerts to your lifestyle profile.
                </p>
              </PixelCard>
            </div>
          </div>
        </PixelSection>

        {/* ====================================================================
            SECTION 04 (faq [04]) — SCIENTIFIC TRANSPARENCY & FAQ
            ==================================================================== */}
        <PixelSection delay={0.28} className="max-w-4xl mx-auto pt-4 pb-8">
          <div className="text-center mb-8">
            <div className="text-xs text-slate-400 font-medium mb-2">
              methodology <sup className="text-[10px] font-mono">[04]</sup>
            </div>
            <h2
              className="text-2xl sm:text-3xl font-normal text-slate-900"
              style={{ fontFamily: 'var(--font-display), sans-serif' }}
            >
              Scientific transparency &amp; methodology FAQ
            </h2>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <PixelCard
                  key={item.q}
                  delay={idx * 0.04}
                  className="bg-white rounded-2xl p-5 border border-slate-200/80"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-4 text-left text-sm font-semibold text-slate-900"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.22 }}
                        className="overflow-hidden"
                      >
                        <p className="pt-3 mt-3 border-t border-slate-100 text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </PixelCard>
              );
            })}
          </div>
        </PixelSection>

        {/* ====================================================================
            EDITORIAL FOOTER — "Know [🏙️] more about aircare."
            ==================================================================== */}
        <motion.footer
          initial={{ opacity: 0, y: 28, scale: 0.985, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 0.8, delay: 0.34, ease: [0.16, 1, 0.3, 1] }}
          className="pt-10 pb-12 border-t border-slate-200/80 text-center will-change-[transform,opacity,filter]"
        >
          <h2
            className="font-normal text-slate-900 tracking-tight mb-6"
            style={{
              fontFamily: 'var(--font-display), sans-serif',
              fontSize: 'clamp(2.2rem, 4.5vw, 3.6rem)',
              lineHeight: 1.12,
            }}
          >
            Know{' '}
            <span className="relative inline-block w-24 h-10 sm:w-32 sm:h-12 rounded-full overflow-hidden align-middle mx-1 border-2 border-white shadow-sm">
              <Image
                src="/images/hero_clean_air_city_1795888550324.jpg"
                alt="Clean sky horizon"
                fill
                sizes="140px"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
            </span>{' '}
            more
            <br />
            <span className="text-slate-400">about aircare.</span>
          </h2>

          <div className="mb-10">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-3 pl-5 pr-1.5 py-1.5 rounded-full bg-white border border-slate-200/90 shadow-xs hover:shadow-md text-xs font-semibold text-slate-900"
            >
              <span>Launch Workspace</span>
              <span className="w-7 h-7 rounded-full bg-slate-950 text-white flex items-center justify-center">
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 pt-6 border-t border-slate-200/60">
            <div>Copyright © 2026 AirCare AI — Breathe Better. Live Smarter.</div>
            <div className="flex flex-wrap items-center justify-center gap-5 font-medium text-slate-600">
              <Link href="/dashboard" className="hover:text-slate-950">
                Dashboard
              </Link>
              <Link href="/assistant" className="hover:text-slate-950">
                AI Assistant
              </Link>
              <Link href="/daily-plan" className="hover:text-slate-950">
                Daily Routine
              </Link>
              <Link href="/indoor-air" className="hover:text-slate-950">
                Indoor Air
              </Link>
              <Link href="/impact" className="hover:text-slate-950">
                Impact Tracker
              </Link>
              <Link href="/map" className="hover:text-slate-950">
                Station Map
              </Link>
              <Link href="/admin" className="hover:text-slate-950">
                Admin Console
              </Link>
            </div>
          </div>
        </motion.footer>
      </main>
    </motion.div>
  );
}
