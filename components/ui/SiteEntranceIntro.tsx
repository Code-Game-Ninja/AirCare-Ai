'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

/**
 * Unmistakable Framer Motion site-load entrance curtain & orbital telemetry reveal.
 * Renders cleanly on first session paint (zero flash), lifts smoothly with hardware-
 * accelerated clip-transform, releases pointer events immediately, and honors reduced-motion.
 */
export function SiteEntranceIntro() {
  const prefersReduced = useReducedMotion();
  const [phase, setPhase] = useState<'loading' | 'lifting' | 'done'>('loading');

  useEffect(() => {
    let rafId = 0;
    let liftTimer = 0;
    let unmountTimer = 0;

    try {
      const alreadySeen = window.sessionStorage.getItem('aircare_intro_seen');
      if (alreadySeen) {
        rafId = window.requestAnimationFrame(() => setPhase('done'));
        return () => window.cancelAnimationFrame(rafId);
      }

      const liftDelay = prefersReduced ? 160 : 760;
      const unmountDelay = prefersReduced ? 360 : 1380;

      liftTimer = window.setTimeout(() => {
        setPhase('lifting');
        try {
          window.sessionStorage.setItem('aircare_intro_seen', '1');
        } catch {}
      }, liftDelay);

      unmountTimer = window.setTimeout(() => {
        setPhase('done');
      }, unmountDelay);
    } catch {
      rafId = window.requestAnimationFrame(() => setPhase('done'));
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (liftTimer) window.clearTimeout(liftTimer);
      if (unmountTimer) window.clearTimeout(unmountTimer);
    };
  }, [prefersReduced]);

  const visible = phase !== 'done';
  const exiting = phase === 'lifting';

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="aircare-site-intro"
          aria-hidden="true"
          initial={{ y: '0%', opacity: 1 }}
          animate={
            exiting
              ? prefersReduced
                ? { opacity: 0 }
                : { y: '-100%', borderBottomLeftRadius: 36, borderBottomRightRadius: 36 }
              : { y: '0%', opacity: 1 }
          }
          exit={{ opacity: 0 }}
          transition={{
            duration: prefersReduced ? 0.2 : 0.62,
            ease: [0.76, 0, 0.24, 1],
          }}
          className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-slate-950 text-white ${
            exiting ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
        >
          {/* Ambient Atmospheric Radial Glow */}
          <div
            className="absolute inset-0 opacity-65 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 30% 25%, rgba(56, 189, 248, 0.18), transparent 55%), radial-gradient(circle at 75% 75%, rgba(16, 185, 129, 0.14), transparent 55%)',
            }}
          />

          <div className="relative z-10 flex flex-col items-center text-center px-6">
            {/* Orbital Sensor Emblem */}
            <div className="relative mb-6 flex items-center justify-center">
              {!prefersReduced && (
                <>
                  <motion.div
                    initial={{ scale: 0.55, opacity: 0, rotate: -40 }}
                    animate={{ scale: 1, opacity: 0.65, rotate: 0 }}
                    transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
                    className="w-24 h-24 rounded-full border border-dashed border-sky-400/60"
                  />
                  <motion.div
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1.35, opacity: 0 }}
                    transition={{ duration: 0.9, repeat: 1, ease: 'easeOut' }}
                    className="absolute w-20 h-20 rounded-full border border-emerald-400/45"
                  />
                </>
              )}
              <motion.div
                initial={prefersReduced ? { opacity: 0 } : { scale: 0.4, opacity: 0 }}
                animate={prefersReduced ? { opacity: 1 } : { scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 320, damping: 20, delay: 0.05 }}
                className="absolute w-12 h-12 rounded-full bg-gradient-to-br from-sky-400 to-emerald-400 shadow-[0_0_40px_rgba(56,189,248,0.55)] flex items-center justify-center"
              >
                <span className="w-3.5 h-3.5 rounded-full bg-slate-950" />
              </motion.div>
            </div>

            {/* Masked Brand Wordmark Reveal */}
            <div className="overflow-hidden mb-2">
              <motion.div
                initial={prefersReduced ? { opacity: 0 } : { y: '105%', opacity: 0 }}
                animate={prefersReduced ? { opacity: 1 } : { y: '0%', opacity: 1 }}
                transition={{ duration: 0.55, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                className="text-3xl sm:text-5xl font-semibold tracking-tight text-white"
                style={{ fontFamily: 'var(--font-display), sans-serif' }}
              >
                AirCare AI
              </motion.div>
            </div>

            {/* Masked Tagline */}
            <div className="overflow-hidden mb-6">
              <motion.p
                initial={prefersReduced ? { opacity: 0 } : { y: '100%', opacity: 0 }}
                animate={prefersReduced ? { opacity: 1 } : { y: '0%', opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="text-xs sm:text-sm font-mono tracking-[0.2em] uppercase text-sky-300/90"
              >
                Breathe Better · Live Smarter
              </motion.p>
            </div>

            {/* Calibrating Sweep Hairline */}
            <div className="w-44 h-[2px] rounded-full bg-white/10 overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: prefersReduced ? 0.16 : 0.72, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="w-full h-full origin-left bg-gradient-to-r from-sky-400 via-emerald-400 to-sky-300"
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
