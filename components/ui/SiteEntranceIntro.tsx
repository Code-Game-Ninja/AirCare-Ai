'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

type MistPhase = 'inhale' | 'clear' | 'done';

interface BreezeMote {
  id: number;
  xPct: number;
  yPct: number;
  size: number;
  tint: string;
}

// Deterministic pale sky & mint oxygen droplets floating softly in sunlit mist
const BREEZE_MOTES: BreezeMote[] = Array.from({ length: 16 }, (_, i) => {
  const angle = i * 2.3999632;
  const radius = 16 + ((i * 29) % 30);
  return {
    id: i,
    xPct: 50 + Math.cos(angle) * radius,
    yPct: 50 + Math.sin(angle) * (radius * 0.68),
    size: 6 + (i % 4) * 3,
    tint: i % 2 === 0 ? 'rgba(56, 189, 248, 0.28)' : 'rgba(52, 211, 153, 0.24)',
  };
});

let introShownThisLoad = false;

/**
 * Morning Breath — Airy, sunlit frosted-mist entrance animation matching AirCare AI's
 * clean architectural glass & sky palette. Gently clears like fresh morning air revealing
 * crisp sunlight and the orbital hero below.
 */
export function SiteEntranceIntro() {
  const prefersReduced = useReducedMotion();
  const [phase, setPhase] = useState<MistPhase>('inhale');

  useEffect(() => {
    let rafId = 0;
    let clearTimer = 0;
    let doneTimer = 0;

    if (introShownThisLoad) {
      rafId = window.requestAnimationFrame(() => setPhase('done'));
      return () => window.cancelAnimationFrame(rafId);
    }

    introShownThisLoad = true;

    if (prefersReduced) {
      clearTimer = window.setTimeout(() => setPhase('clear'), 120);
      doneTimer = window.setTimeout(() => setPhase('done'), 340);
    } else {
      clearTimer = window.setTimeout(() => setPhase('clear'), 680);
      doneTimer = window.setTimeout(() => setPhase('done'), 1420);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (clearTimer) window.clearTimeout(clearTimer);
      if (doneTimer) window.clearTimeout(doneTimer);
    };
  }, [prefersReduced]);

  const visible = phase !== 'done';
  const isClearing = phase === 'clear';

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="aircare-morning-breath"
          aria-hidden="true"
          initial={{ opacity: 1 }}
          animate={{ opacity: isClearing ? 0 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReduced ? 0.22 : 0.72, ease: [0.22, 1, 0.36, 1] }}
          className={`fixed inset-0 z-[100] flex items-center justify-center overflow-hidden ${
            isClearing ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
          style={{
            background:
              'linear-gradient(135deg, rgba(244, 248, 252, 0.94) 0%, rgba(255, 255, 255, 0.90) 50%, rgba(235, 248, 245, 0.94) 100%)',
            backdropFilter: prefersReduced ? 'blur(12px)' : isClearing ? 'blur(0px)' : 'blur(28px)',
            WebkitBackdropFilter: prefersReduced ? 'blur(12px)' : isClearing ? 'blur(0px)' : 'blur(28px)',
            transition: 'backdrop-filter 0.7s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* Soft Daylight Sky & Mint Atmospheric Halo */}
          <motion.div
            animate={{
              scale: isClearing ? 1.45 : 1,
              opacity: isClearing ? 0 : 0.9,
            }}
            transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 35% 30%, rgba(186, 230, 253, 0.55), transparent 55%), radial-gradient(circle at 68% 68%, rgba(167, 243, 208, 0.45), transparent 55%)',
            }}
          />

          {/* Soft Buoyant Clean-Air Droplets */}
          {!prefersReduced && (
            <div className="absolute inset-0 pointer-events-none">
              {BREEZE_MOTES.map((m) => (
                <motion.span
                  key={m.id}
                  initial={{
                    left: `${m.xPct}%`,
                    top: `${m.yPct}%`,
                    scale: 0.6,
                    opacity: 0,
                  }}
                  animate={
                    isClearing
                      ? {
                          y: -48,
                          scale: 1.5,
                          opacity: 0,
                        }
                      : {
                          y: [-8, 6],
                          scale: 1,
                          opacity: 0.85,
                        }
                  }
                  transition={
                    isClearing
                      ? { duration: 0.65, ease: [0.16, 1, 0.3, 1] }
                      : { duration: 0.68, ease: 'easeOut' }
                  }
                  style={{
                    position: 'absolute',
                    width: m.size,
                    height: m.size,
                    borderRadius: '9999px',
                    backgroundColor: m.tint,
                    filter: 'blur(1px)',
                  }}
                />
              ))}
            </div>
          )}

          {/* Expanding Orbital Breath Halo & Glass Identity Centerpiece */}
          <div className="relative z-10 flex flex-col items-center text-center px-6 pointer-events-none">
            <div className="relative mb-5 flex items-center justify-center">
              {/* Outer Delicate Dashed Orbital Halo (Expands Outward as Mist Clears) */}
              {!prefersReduced && (
                <>
                  <motion.div
                    initial={{ scale: 0.72, opacity: 0, rotate: -16 }}
                    animate={
                      isClearing
                        ? { scale: 5.2, opacity: 0, rotate: 24 }
                        : { scale: 1, opacity: 1, rotate: 0 }
                    }
                    transition={{ duration: 0.74, ease: [0.16, 1, 0.3, 1] }}
                    className="w-32 h-32 rounded-full border border-dashed border-sky-500/45 bg-white/30 backdrop-blur-md shadow-[0_12px_40px_-10px_rgba(56,189,248,0.22)]"
                  />
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={
                      isClearing
                        ? { scale: 3.6, opacity: 0 }
                        : { scale: 1.06, opacity: 0.6 }
                    }
                    transition={{ duration: 0.68, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute w-24 h-24 rounded-full border border-emerald-400/35"
                  />
                </>
              )}

              {/* Crisp Frosted Emblem */}
              <motion.div
                initial={prefersReduced ? { opacity: 0 } : { scale: 0.55, opacity: 0 }}
                animate={
                  isClearing
                    ? { scale: 1.15, opacity: 0 }
                    : { scale: 1, opacity: 1 }
                }
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="absolute w-14 h-14 rounded-full bg-white/95 border border-white shadow-[0_14px_34px_-6px_rgba(14,165,233,0.28)] flex items-center justify-center"
              >
                <span className="w-5 h-5 rounded-full bg-gradient-to-br from-sky-400 to-emerald-400 shadow-xs" />
              </motion.div>
            </div>

            {/* Frosted AirCare Pill */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={isClearing ? { opacity: 0, y: -8 } : { opacity: 1, y: 0 }}
              transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center gap-1.5"
            >
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/85 border border-slate-200/80 shadow-xs text-[11px] font-mono font-semibold uppercase tracking-[0.18em] text-sky-600">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live Atmospheric Clarity
              </span>
              <div
                className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 mt-1"
                style={{ fontFamily: 'var(--font-display), sans-serif' }}
              >
                AirCare AI
              </div>
              <p className="text-xs sm:text-sm font-medium text-slate-500">
                Breathe Better · Live Smarter
              </p>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
