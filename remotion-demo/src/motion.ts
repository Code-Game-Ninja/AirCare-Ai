import { Easing, interpolate, spring } from 'remotion';

export const eases = {
  power2Out: Easing.bezier(0.25, 1, 0.5, 1),
  power3Out: Easing.bezier(0.16, 1, 0.3, 1),
  power4Out: Easing.bezier(0.12, 1, 0.22, 1),
  expoOut: Easing.bezier(0.16, 1, 0.3, 1),
  backOut: Easing.bezier(0.34, 1.56, 0.64, 1),
  backOutSoft: Easing.bezier(0.34, 1.24, 0.64, 1),
  power2InOut: Easing.bezier(0.65, 0, 0.35, 1),
  power3InOut: Easing.bezier(0.76, 0, 0.24, 1),
  power2In: Easing.bezier(0.7, 0, 0.84, 0),
  sineInOut: Easing.inOut(Easing.sin),
  smoothstep: (x: number) => x * x * (3 - 2 * x),
};

export type EaseName = keyof typeof eases;

export function tween(
  frame: number,
  opts: {
    start: number;
    duration: number;
    from?: number;
    to?: number;
    ease?: EaseName;
  }
): number {
  const from = opts.from ?? 0;
  const to = opts.to ?? 1;
  const easeFn = eases[opts.ease ?? 'power3Out'];
  return interpolate(frame, [opts.start, opts.start + Math.max(1, opts.duration)], [from, to], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: easeFn,
  });
}

export function staggerDelay(
  index: number,
  total: number,
  opts: { each?: number; amount?: number; from?: 'start' | 'center' | 'edges' } = {}
): number {
  const from = opts.from ?? 'start';
  const step = opts.each ?? (opts.amount ? opts.amount / Math.max(1, total - 1) : 3);
  if (from === 'center') {
    const mid = (total - 1) / 2;
    return Math.round(Math.abs(index - mid) * step);
  }
  if (from === 'edges') {
    const mid = (total - 1) / 2;
    return Math.round((mid - Math.abs(index - mid)) * step);
  }
  return Math.round(index * step);
}

export function springPop(frame: number, fps: number, startFrame = 0): number {
  if (frame < startFrame) return 0;
  return spring({
    frame: frame - startFrame,
    fps,
    config: { damping: 14, stiffness: 220, mass: 0.7 },
  });
}

export function decayShake(frame: number, atFrame: number, strength = 8): { x: number; y: number } {
  const dt = frame - atFrame;
  if (dt < 0 || dt > 16) return { x: 0, y: 0 };
  const decay = Math.exp(-dt * 0.28);
  return {
    x: Math.sin(dt * 2.7) * strength * decay,
    y: Math.cos(dt * 3.4) * strength * 0.65 * decay,
  };
}
