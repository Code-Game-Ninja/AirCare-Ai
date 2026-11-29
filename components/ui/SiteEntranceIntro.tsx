'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

type IntroPhase = 'inhale' | 'exhale' | 'done';

const BRAND_LETTERS = [
  { char: 'A', accent: false },
  { char: 'i', accent: false },
  { char: 'r', accent: false },
  { char: 'C', accent: false },
  { char: 'a', accent: false },
  { char: 'r', accent: false },
  { char: 'e', accent: false },
  { char: '\u00A0', accent: false },
  { char: 'A', accent: true },
  { char: 'I', accent: true },
];

let introShownThisLoad = false;

/**
 * Pure Cinematic Typography Entrance — optical letterform focus de-blur & tracking
 * breath over airy frosted morning mist. Zero logos or icons; only pure AirCare AI
 * typography breathing smoothly into the sunlit hero below.
 */
export function SiteEntranceIntro() {
  const prefersReduced = useReducedMotion();
  const [phase, setPhase] = useState<IntroPhase>('inhale');

  useEffect(() => {
    let rafId = 0;
    let exhaleTimer = 0;
    let doneTimer = 0;

    if (introShownThisLoad) {
      rafId = window.requestAnimationFrame(() => setPhase('done'));
      return () => window.cancelAnimationFrame(rafId);
    }

    introShownThisLoad = true;

    if (prefersReduced) {
      exhaleTimer = window.setTimeout(() => setPhase('exhale'), 140);
      doneTimer = window.setTimeout(() => setPhase('done'), 360);
    } else {
      exhaleTimer = window.setTimeout(() => setPhase('exhale'), 760);
      doneTimer = window.setTimeout(() => setPhase('done'), 1460);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (exhaleTimer) window.clearTimeout(exhaleTimer);
      if (doneTimer) window.clearTimeout(doneTimer);
    };
  }, [prefersReduced]);

  const visible = phase !== 'done';
  const isExhaling = phase === 'exhale';

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="aircare-cinematic-type-intro"
          aria-hidden="true"
          initial={{ opacity: 1 }}
          animate={{ opacity: isExhaling ? 0 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReduced ? 0.22 : 0.68, ease: [0.22, 1, 0.36, 1] }}
          className={`fixed inset-0 z-[100] flex items-center justify-center overflow-hidden ${
            isExhaling ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
          style={{
            background:
              'linear-gradient(135deg, rgba(244, 248, 252, 0.96) 0%, rgba(255, 255, 255, 0.92) 52%, rgba(235, 248, 245, 0.96) 100%)',
            backdropFilter: prefersReduced ? 'blur(10px)' : isExhaling ? 'blur(0px)' : 'blur(26px)',
            WebkitBackdropFilter: prefersReduced ? 'blur(10px)' : isExhaling ? 'blur(0px)' : 'blur(26px)',
            transition: 'backdrop-filter 0.68s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* Soft Sunlit Sky & Mint Atmospheric Diffusion */}
          <motion.div
            animate={{
              scale: isExhaling ? 1.35 : 1,
              opacity: isExhaling ? 0 : 0.95,
            }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 28% 28%, rgba(186, 230, 253, 0.55), transparent 55%), radial-gradient(circle at 72% 72%, rgba(167, 243, 208, 0.45), transparent 55%)',
            }}
          />

          {/* Center Pure Editorial Name Effect */}
          <div className="relative z-10 flex flex-col items-center text-center px-6 pointer-events-none select-none">
            {/* Optical Tracking & Center-Out Character De-Blur */}
            <motion.div
              initial={prefersReduced ? { opacity: 0 } : { letterSpacing: '0.24em', scale: 0.96 }}
              animate={
                isExhaling
                  ? prefersReduced
                    ? { opacity: 0 }
                    : { letterSpacing: '0.16em', scale: 1.05, y: -10, opacity: 0, filter: 'blur(8px)' }
                  : prefersReduced
                    ? { opacity: 1 }
                    : { letterSpacing: '-0.03em', scale: 1, y: 0, opacity: 1, filter: 'blur(0px)' }
              }
              transition={{ duration: 0.66, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-baseline justify-center font-semibold leading-none"
              style={{
                fontFamily: 'var(--font-display), sans-serif',
                fontSize: 'clamp(3.1rem, 8.5vw, 6.2rem)',
              }}
            >
              {BRAND_LETTERS.map((item, idx) => {
                const centerDist = Math.abs(idx - (BRAND_LETTERS.length - 1) / 2);
                const delay = prefersReduced ? 0 : centerDist * 0.035;
                return (
                  <motion.span
                    key={`${item.char}-${idx}`}
                    initial={
                      prefersReduced
                        ? { opacity: 0 }
                        : { opacity: 0, y: 24, filter: 'blur(12px)' }
                    }
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    transition={{
                      duration: prefersReduced ? 0.16 : 0.52,
                      delay,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className={
                      item.accent
                        ? 'bg-gradient-to-br from-sky-500 to-emerald-500 bg-clip-text text-transparent'
                        : 'text-slate-900'
                    }
                  >
                    {item.char}
                  </motion.span>
                );
              })}
            </motion.div>

            {/* Whisper-Thin Luminous Hairline Sweep */}
            {!prefersReduced && (
              <motion.div
                initial={{ scaleX: 0, opacity: 0 }}
                animate={
                  isExhaling
                    ? { scaleX: 1.3, opacity: 0 }
                    : { scaleX: 1, opacity: 0.85 }
                }
                transition={{ duration: 0.52, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className="mt-5 h-[1.5px] w-48 sm:w-64 origin-center bg-gradient-to-r from-transparent via-sky-500/65 to-transparent"
              />
            )}

            {/* Condensed Subtitle Mask */}
            <div className="overflow-hidden mt-3.5">
              <motion.p
                initial={prefersReduced ? { opacity: 0 } : { y: '100%', opacity: 0, letterSpacing: '0.32em' }}
                animate={
                  isExhaling
                    ? { opacity: 0, y: -6 }
                    : prefersReduced
                      ? { opacity: 1 }
                      : { y: '0%', opacity: 1, letterSpacing: '0.24em' }
                }
                transition={{ duration: 0.48, delay: prefersReduced ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="text-[11px] sm:text-xs font-mono uppercase text-slate-500"
              >
                Breathe Better · Live Smarter
              </motion.p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
