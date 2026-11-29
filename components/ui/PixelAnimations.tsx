'use client';

import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';

/**
 * Zero-re-render 60/120fps DOM-direct AnimatedNumber counter.
 * Updates textContent via ref inside requestAnimationFrame so React never re-renders on intermediate frames.
 */
export function AnimatedNumber({
  value,
  decimals = 0,
  durationMs = 480,
}: {
  value: number | null | undefined;
  decimals?: number;
  durationMs?: number;
}) {
  const isValid = typeof value === 'number' && !Number.isNaN(value);
  const target = isValid ? value : 0;
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const currentValRef = useRef<number>(target);

  useEffect(() => {
    if (!isValid || !spanRef.current) return;

    const startVal = currentValRef.current;
    const delta = target - startVal;
    if (Math.abs(delta) < 0.01) {
      spanRef.current.textContent = target.toFixed(decimals);
      currentValRef.current = target;
      return;
    }

    let frameId: number;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Smooth cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = startVal + delta * eased;
      currentValRef.current = nextVal;

      if (spanRef.current) {
        spanRef.current.textContent =
          progress < 1 ? nextVal.toFixed(decimals) : target.toFixed(decimals);
      }

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        currentValRef.current = target;
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [target, decimals, durationMs, isValid]);

  if (!isValid) {
    return <span>--</span>;
  }

  return <span ref={spanRef}>{target.toFixed(decimals)}</span>;
}

/**
 * Page & Workspace Transition Wrapper with 0.5s slide-up (y: 10 -> 0) and fade entry animation.
 * Uses direct GPU-composited motion.div without blocking exit waits for instant, lag-free navigation.
 */
export function PixelPageTransition({
  children,
  pageKey,
}: {
  children: React.ReactNode;
  pageKey?: string;
}) {
  return (
    <motion.div
      key={pageKey}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.5,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="will-change-[transform,opacity]"
    >
      {children}
    </motion.div>
  );
}

/**
 * Cinematic Page Section Entry Animation Wrapper
 * Combines a smooth vertical glide (y: 28 -> 0), subtle depth scale (0.985 -> 1), and optical focus de-blur
 * on an editorial cubic-bezier curve [0.16, 1, 0.3, 1] for all sections across the application.
 */
export function PixelSection({
  children,
  className = '',
  as = 'section',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  as?: 'section' | 'div';
  delay?: number;
}) {
  const Component = as === 'section' ? motion.section : motion.div;
  return (
    <Component
      initial={{ opacity: 0, y: 28, scale: 0.985, filter: 'blur(6px)' }}
      whileInView={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{
        duration: 0.72,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={`will-change-[transform,opacity,filter] ${className}`}
    >
      {children}
    </Component>
  );
}

/**
 * Staggered Container & Card Item for cinematic cascading reveals
 */
export function PixelStaggerGrid({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: { opacity: 0, y: 24, scale: 0.988, filter: 'blur(4px)' },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          filter: 'blur(0px)',
          transition: {
            duration: 0.72,
            ease: [0.16, 1, 0.3, 1],
            staggerChildren: 0.055,
          },
        },
      }}
      className={`will-change-[transform,opacity,filter] ${className}`}
    >
      {children}
    </motion.div>
  );
}

/**
 * Tactile PixelCard with 0.5s slide-up + fade entry animation, whileHover={{ scale: 1.02, y: -4 }},
 * and refined glassmorphism (backdrop-filter: blur(20px) + semi-transparent atmospheric gradients).
 */
export function PixelCard({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const isDarkSurface =
    className.includes('bg-slate-950') || className.includes('bg-slate-900');
  const isCustomGradientOrTint =
    className.includes('sky-portal-gradient') ||
    className.includes('bg-[#7F95A3]') ||
    className.includes('bg-[#D6E4EE]');

  const glassSurfaceClass = isDarkSurface
    ? 'pixel-glass-card-dark'
    : isCustomGradientOrTint
      ? 'backdrop-blur-[20px]'
      : 'pixel-glass-card';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      variants={{
        hidden: { opacity: 0, y: 10 },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.5,
            delay,
            ease: [0.22, 1, 0.36, 1],
          },
        },
      }}
      whileHover={{ scale: 1.02, y: -4 }}
      transition={{
        duration: 0.5,
        delay,
        ease: [0.22, 1, 0.36, 1],
        scale: { type: 'spring', stiffness: 420, damping: 28, mass: 0.6 },
        y: { type: 'spring', stiffness: 420, damping: 28, mass: 0.6 },
      }}
      className={`will-change-transform ${glassSurfaceClass} ${className}`}
    >
      {children}
    </motion.div>
  );
}

/**
 * Smooth 20-Segment Atmospheric AQI Capsule Bar Meter (0 to 500)
 */
export function PixelSegmentedAQIMeter({ aqi }: { aqi: number }) {
  const totalBlocks = 20;
  const activeBlocks = Math.min(
    totalBlocks,
    Math.max(1, Math.round((Math.min(500, Math.max(0, aqi)) / 500) * totalBlocks))
  );

  const getBlockColor = (idx: number) => {
    if (idx < 2) return 'bg-emerald-500';
    if (idx < 4) return 'bg-lime-500';
    if (idx < 8) return 'bg-amber-400';
    if (idx < 12) return 'bg-orange-500';
    if (idx < 16) return 'bg-rose-500';
    return 'bg-rose-900';
  };

  return (
    <div>
      <div className="grid grid-cols-[repeat(20,minmax(0,1fr))] gap-1.5 p-1.5 bg-slate-100 rounded-full border border-slate-200/80">
        {Array.from({ length: totalBlocks }, (_, idx) => {
          const isLit = idx < activeBlocks;
          return (
            <div
              key={idx}
              className={`h-2.5 rounded-full transition-opacity duration-300 ${getBlockColor(idx)} ${
                isLit ? 'opacity-100' : 'opacity-20'
              }`}
            />
          );
        })}
      </div>
      <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1.5 px-1 tabular-nums">
        <span>0</span>
        <span>50</span>
        <span>100</span>
        <span>200</span>
        <span>300</span>
        <span>400</span>
        <span>500</span>
      </div>
    </div>
  );
}

/**
 * Clean Editorial Atmospheric Vector Icon
 */
export function PixelWeatherSprite({
  type = 'leaf',
  className = 'w-5 h-5',
}: {
  type?: 'leaf' | 'smog' | 'shield';
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full bg-sky-500/15 text-sky-600 ${className}`}
      aria-hidden="true"
    >
      {type === 'smog' ? '☁' : type === 'shield' ? '⊕' : '✦'}
    </span>
  );
}
