'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

type IntroPhase = 'smog' | 'purify' | 'parting' | 'done';

interface ParticleSpec {
  id: number;
  xPct: number;
  yPct: number;
  size: number;
  driftX: number;
  driftY: number;
  delay: number;
}

// Deterministic PM2.5 mote field (zero SSR/CSR hydration mismatch)
const PARTICLES: ParticleSpec[] = Array.from({ length: 24 }, (_, i) => {
  const angle = i * 2.3999632; // Golden-angle radial distribution
  const radius = 14 + ((i * 37) % 36);
  return {
    id: i,
    xPct: 50 + Math.cos(angle) * radius,
    yPct: 50 + Math.sin(angle) * (radius * 0.72),
    size: 3 + (i % 4) * 1.5,
    driftX: Math.cos(angle + 1.1) * 18,
    driftY: Math.sin(angle + 0.7) * 14,
    delay: (i % 6) * 0.035,
  };
});

let introPlayedForDocumentLoad = false;

/**
 * Atmospheric Purification Portal — custom Framer Motion site-load entrance.
 * Begins in suspended winter-smog haze, ignites the central orbital HEPA turbine
 * to sweep/purify the airshed, and parts open along a glowing clean-air horizon seam.
 */
export function SiteEntranceIntro() {
  const prefersReduced = useReducedMotion();
  const [phase, setPhase] = useState<IntroPhase>('smog');

  useEffect(() => {
    let rafId = 0;
    let tPurify = 0;
    let tPart = 0;
    let tDone = 0;

    if (introPlayedForDocumentLoad) {
      rafId = window.requestAnimationFrame(() => setPhase('done'));
      return () => window.cancelAnimationFrame(rafId);
    }

    introPlayedForDocumentLoad = true;

    if (prefersReduced) {
      tPart = window.setTimeout(() => setPhase('parting'), 140);
      tDone = window.setTimeout(() => setPhase('done'), 380);
    } else {
      tPurify = window.setTimeout(() => setPhase('purify'), 420);
      tPart = window.setTimeout(() => setPhase('parting'), 1080);
      tDone = window.setTimeout(() => setPhase('done'), 1760);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (tPurify) window.clearTimeout(tPurify);
      if (tPart) window.clearTimeout(tPart);
      if (tDone) window.clearTimeout(tDone);
    };
  }, [prefersReduced]);

  const visible = phase !== 'done';
  const isPurifying = phase === 'purify' || phase === 'parting';
  const isParting = phase === 'parting';

  return (
    <AnimatePresence>
      {visible && (
        <div
          aria-hidden="true"
          className={`fixed inset-0 z-[100] overflow-hidden ${
            isParting ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
        >
          {/* Upper Atmospheric Dome Shutter */}
          <motion.div
            initial={{ y: '0%', opacity: 1 }}
            animate={
              isParting
                ? prefersReduced
                  ? { opacity: 0 }
                  : { y: '-104%' }
                : { y: '0%', opacity: 1 }
            }
            transition={{ duration: prefersReduced ? 0.22 : 0.68, ease: [0.77, 0, 0.175, 1] }}
            className="absolute inset-x-0 top-0 h-1/2 overflow-hidden bg-gradient-to-b from-[#060C18] via-[#0B1728] to-[#0D1E32]"
            style={{
              borderBottom: isParting ? '1px solid rgba(56, 189, 248, 0.45)' : '1px solid rgba(255,255,255,0.06)',
            }}
          >
            {/* Ambient Warm Haze transitioning to Clean Sky */}
            <motion.div
              animate={{
                opacity: isPurifying ? 0.95 : 0.45,
                scale: isPurifying ? 1.12 : 1,
              }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
              className="absolute -bottom-32 left-1/2 -translate-x-1/2 w-[780px] h-[340px] rounded-full blur-[95px]"
              style={{
                background: isPurifying
                  ? 'radial-gradient(circle, rgba(56, 189, 248, 0.34), rgba(16, 185, 129, 0.18), transparent 70%)'
                  : 'radial-gradient(circle, rgba(245, 158, 11, 0.22), rgba(51, 65, 85, 0.2), transparent 70%)',
              }}
            />
          </motion.div>

          {/* Lower Earth & Skyline Shutter */}
          <motion.div
            initial={{ y: '0%', opacity: 1 }}
            animate={
              isParting
                ? prefersReduced
                  ? { opacity: 0 }
                  : { y: '104%' }
                : { y: '0%', opacity: 1 }
            }
            transition={{ duration: prefersReduced ? 0.22 : 0.68, ease: [0.77, 0, 0.175, 1] }}
            className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden bg-gradient-to-t from-[#040811] via-[#091423] to-[#0D1E32]"
            style={{
              borderTop: isParting ? '1px solid rgba(52, 211, 153, 0.45)' : '1px solid rgba(255,255,255,0.04)',
            }}
          >
            <motion.div
              animate={{ opacity: isPurifying ? 0.9 : 0.35 }}
              transition={{ duration: 0.65 }}
              className="absolute -top-32 left-1/2 -translate-x-1/2 w-[720px] h-[320px] rounded-full blur-[95px]"
              style={{
                background:
                  'radial-gradient(circle, rgba(16, 185, 129, 0.28), rgba(56, 189, 248, 0.12), transparent 70%)',
              }}
            />
          </motion.div>

          {/* Suspended PM2.5 Particulate Field -> Vacuumed & Purified Inward */}
          {!prefersReduced && (
            <motion.div
              animate={{ opacity: isParting ? 0 : 1 }}
              transition={{ duration: 0.25 }}
              className="absolute inset-0 pointer-events-none"
            >
              {PARTICLES.map((p) => (
                <motion.span
                  key={p.id}
                  initial={{
                    left: `${p.xPct}%`,
                    top: `${p.yPct}%`,
                    scale: 0.9,
                    opacity: 0.72,
                    backgroundColor: '#F59E0B',
                  }}
                  animate={
                    isPurifying
                      ? {
                          left: '50%',
                          top: '50%',
                          scale: 0,
                          opacity: 0,
                          backgroundColor: '#38BDF8',
                        }
                      : {
                          x: [0, p.driftX, -p.driftX * 0.5],
                          y: [0, p.driftY, -p.driftY * 0.5],
                          opacity: [0.35, 0.8, 0.55],
                        }
                  }
                  transition={
                    isPurifying
                      ? { duration: 0.58, delay: p.delay, ease: [0.32, 0, 0.15, 1] }
                      : { duration: 2.2, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }
                  }
                  style={{
                    position: 'absolute',
                    width: p.size,
                    height: p.size,
                    borderRadius: '9999px',
                    boxShadow: isPurifying
                      ? '0 0 12px rgba(56, 189, 248, 0.9)'
                      : '0 0 10px rgba(245, 158, 11, 0.65)',
                  }}
                />
              ))}
            </motion.div>
          )}

          {/* Expanding Purification Shockwave Ring */}
          {!prefersReduced && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <motion.div
                initial={{ scale: 0.4, opacity: 0 }}
                animate={
                  isPurifying
                    ? { scale: 6.2, opacity: [0, 0.7, 0] }
                    : { scale: 0.4, opacity: 0 }
                }
                transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                className="w-28 h-28 rounded-full border-2 border-sky-400/70 shadow-[0_0_50px_rgba(56,189,248,0.5)]"
              />
            </div>
          )}

          {/* Luminous Horizon Seam Sweep Before Split */}
          {!prefersReduced && (
            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              animate={
                isParting
                  ? { scaleX: 1, opacity: 0 }
                  : isPurifying
                    ? { scaleX: 1, opacity: 1 }
                    : { scaleX: 0.12, opacity: 0.35 }
              }
              transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
              className="absolute top-1/2 inset-x-0 -translate-y-1/2 h-[2px] origin-center bg-gradient-to-r from-transparent via-sky-300 to-transparent shadow-[0_0_24px_rgba(56,189,248,0.85)]"
            />
          )}

          {/* Center Orbital HEPA Airshed Core & Kinetic Wordmark */}
          <motion.div
            animate={
              isParting
                ? { opacity: 0, scale: prefersReduced ? 1 : 1.08 }
                : { opacity: 1, scale: 1 }
            }
            transition={{ duration: 0.3, ease: 'easeIn' }}
            className="relative z-10 flex h-full flex-col items-center justify-center text-center px-6 pointer-events-none"
          >
            {/* Dual Counter-Rotating Orbital HEPA Rings */}
            <div className="relative mb-6 flex items-center justify-center">
              {!prefersReduced && (
                <>
                  <motion.div
                    initial={{ rotate: 0, scale: 0.7, opacity: 0 }}
                    animate={{
                      rotate: isPurifying ? 180 : 35,
                      scale: isPurifying ? 1.08 : 0.96,
                      opacity: 0.85,
                      borderColor: isPurifying ? 'rgba(56,189,248,0.75)' : 'rgba(245,158,11,0.45)',
                    }}
                    transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                    className="w-28 h-28 rounded-full border border-dashed"
                  />
                  <motion.div
                    initial={{ rotate: 0, scale: 0.82, opacity: 0 }}
                    animate={{
                      rotate: isPurifying ? -120 : -20,
                      scale: 1,
                      opacity: 0.75,
                    }}
                    transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute w-20 h-20 rounded-full border border-emerald-400/50"
                  />
                </>
              )}

              <motion.div
                initial={prefersReduced ? { opacity: 0 } : { scale: 0.4, opacity: 0 }}
                animate={
                  prefersReduced
                    ? { opacity: 1 }
                    : {
                        scale: isPurifying ? 1.06 : 1,
                        opacity: 1,
                      }
                }
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                className="absolute w-12 h-12 rounded-full bg-gradient-to-br from-sky-400 via-cyan-300 to-emerald-400 shadow-[0_0_44px_rgba(56,189,248,0.7)] flex items-center justify-center"
              >
                <span className="w-3.5 h-3.5 rounded-full bg-slate-950" />
              </motion.div>
            </div>

            {/* Live Purification Status Pill */}
            <motion.div
              animate={{
                color: isPurifying ? '#7DD3FC' : '#FCD34D',
              }}
              transition={{ duration: 0.35 }}
              className="mb-2.5 text-[11px] font-mono tracking-[0.22em] uppercase"
            >
              {isPurifying ? 'Airshed Purified · Clean Corridor Clear' : 'Filtering PM2.5 Particulate Field...'}
            </motion.div>

            {/* Masked Brand Wordmark Reveal */}
            <div className="overflow-hidden mb-1.5">
              <motion.div
                initial={prefersReduced ? { opacity: 0 } : { y: '105%', opacity: 0 }}
                animate={prefersReduced ? { opacity: 1 } : { y: '0%', opacity: 1 }}
                transition={{ duration: 0.52, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="text-3xl sm:text-5xl font-semibold tracking-tight text-white"
                style={{ fontFamily: 'var(--font-display), sans-serif' }}
              >
                AirCare AI
              </motion.div>
            </div>

            {/* Tagline */}
            <div className="overflow-hidden">
              <motion.p
                initial={prefersReduced ? { opacity: 0 } : { y: '100%', opacity: 0 }}
                animate={prefersReduced ? { opacity: 1 } : { y: '0%', opacity: 1 }}
                transition={{ duration: 0.48, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="text-xs sm:text-sm font-medium tracking-wide text-slate-300"
              >
                Breathe Better. Live Smarter.
              </motion.p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
