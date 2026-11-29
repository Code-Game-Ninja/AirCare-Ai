import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { eases, tween } from './motion';

export const DEMO_THEME = {
  bgDark: '#070E1A',
  bgLight: '#EEF2F6',
  chrome: '#151B26',
  chromeBar: '#1E2736',
  accentSky: '#38BDF8',
  accentEmerald: '#10B981',
  fontDisplay: '"Plus Jakarta Sans", system-ui, sans-serif',
  fontSans: '"Inter", system-ui, sans-serif',
  fontMono: '"JetBrains Mono", monospace',
};

export const BrowserFrame: React.FC<{
  url: string;
  width: number;
  height: number;
  badge?: string;
  children: React.ReactNode;
}> = ({ url, width, height, badge, children }) => {
  return (
    <div
      style={{
        width,
        borderRadius: 20,
        overflow: 'hidden',
        background: DEMO_THEME.chrome,
        boxShadow:
          '0 45px 110px -15px rgba(2, 6, 23, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.14)',
      }}
    >
      {/* Top Browser Chrome */}
      <div
        style={{
          height: 46,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 18px',
          background: 'linear-gradient(180deg, #1E2634 0%, #151B26 100%)',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => (
            <span
              key={c}
              style={{ width: 12, height: 12, borderRadius: '50%', background: c }}
            />
          ))}
        </div>
        <div
          style={{
            flex: 1,
            maxWidth: 640,
            margin: '0 24px',
            height: 28,
            borderRadius: 999,
            background: 'rgba(255,255,255,0.08)',
            border: '1px solid rgba(255,255,255,0.08)',
            color: '#CBD5E1',
            fontSize: 13,
            fontFamily: DEMO_THEME.fontMono,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            padding: '0 14px',
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: '#34D399',
              boxShadow: '0 0 8px #34D399',
            }}
          />
          <span>{url}</span>
        </div>
        <div
          style={{
            fontSize: 11,
            fontFamily: DEMO_THEME.fontMono,
            color: '#7DD3FC',
            minWidth: 110,
            textAlign: 'right',
          }}
        >
          {badge || 'LIVE HTTPS'}
        </div>
      </div>

      {/* Viewport */}
      <div
        style={{
          width,
          height,
          overflow: 'hidden',
          position: 'relative',
          background: '#F8FAFC',
        }}
      >
        {children}
      </div>
    </div>
  );
};

export const Cursor: React.FC<{
  from: { x: number; y: number };
  to: { x: number; y: number };
  startFrame: number;
  dur: number;
  clickAt: number;
  visibleFrom?: number;
  fadeOutAt?: number;
}> = ({ from, to, startFrame, dur, clickAt, visibleFrom = 0, fadeOutAt }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (frame < visibleFrom) return null;
  if (fadeOutAt !== undefined && frame > fadeOutAt + 14) return null;

  const enterOp = tween(frame, { start: Math.max(0, startFrame - 4), duration: 8, ease: 'power2Out' });
  const exitOp =
    fadeOutAt !== undefined
      ? tween(frame, { start: fadeOutAt, duration: 12, from: 1, to: 0, ease: 'power2In' })
      : 1;
  const cursorOp = enterOp * exitOp;

  const t = interpolate(frame, [startFrame, startFrame + dur], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: eases.smoothstep,
  });

  // Gentle natural arc rather than flat straight line
  const arcOffset = Math.sin(Math.PI * t) * -28;
  const x = from.x + (to.x - from.x) * t;
  const y = from.y + (to.y - from.y) * t + arcOffset;

  const since = frame - clickAt;
  const showRipple = since >= 0 && since < 20;
  const ripple = spring({
    frame: Math.max(0, since),
    fps,
    config: { damping: 16, stiffness: 180 },
    durationInFrames: 20,
  });
  const press = since >= 0 && since < 6 ? 0.86 : 1;

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 40, opacity: cursorOp }}>
      {showRipple && (
        <>
          <div
            style={{
              position: 'absolute',
              left: x,
              top: y,
              transform: 'translate(-50%, -50%)',
              width: 14 + ripple * 76,
              height: 14 + ripple * 76,
              borderRadius: '50%',
              border: '3px solid rgba(56, 189, 248, 0.95)',
              opacity: Math.max(0, 1 - ripple),
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: x,
              top: y,
              transform: 'translate(-50%, -50%)',
              width: 8 + ripple * 36,
              height: 8 + ripple * 36,
              borderRadius: '50%',
              background: 'rgba(56, 189, 248, 0.35)',
              opacity: Math.max(0, 1 - ripple * 1.15),
            }}
          />
        </>
      )}
      <svg
        width="34"
        height="34"
        viewBox="0 0 28 28"
        style={{
          position: 'absolute',
          left: x,
          top: y,
          transform: `scale(${press})`,
          transformOrigin: '3px 2px',
          filter: 'drop-shadow(0 4px 8px rgba(2, 6, 23, 0.5))',
        }}
      >
        <path
          d="M3 2 L3 21 L9 15 L13 24 L16 23 L12 14 L20 14 Z"
          fill="#FFFFFF"
          stroke="#0F172A"
          strokeWidth="1.6"
        />
      </svg>
    </div>
  );
};

export const ZoomToRegion: React.FC<{
  target: { x: number; y: number };
  scale?: number;
  inStart: number;
  inDur?: number;
  outStart?: number;
  outDur?: number;
  children: React.ReactNode;
}> = ({ target, scale = 1.9, inStart, inDur = 24, outStart, outDur = 20, children }) => {
  const frame = useCurrentFrame();

  const zoomIn = interpolate(frame, [inStart, inStart + inDur], [1, scale], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: eases.power3Out,
  });

  const s =
    outStart !== undefined
      ? interpolate(frame, [outStart, outStart + outDur], [zoomIn, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: eases.power2InOut,
        })
      : zoomIn;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        transform: `scale(${s})`,
        transformOrigin: `${target.x}px ${target.y}px`,
        willChange: 'transform',
      }}
    >
      {children}
    </div>
  );
};

export const Spotlight: React.FC<{
  rect: { x: number; y: number; w: number; h: number };
  startFrame: number;
  endFrame?: number;
}> = ({ rect, startFrame, endFrame }) => {
  const frame = useCurrentFrame();
  const inP = tween(frame, { start: startFrame, duration: 14, ease: 'power3Out' });
  const outP =
    endFrame !== undefined
      ? tween(frame, { start: endFrame, duration: 12, from: 1, to: 0, ease: 'power2In' })
      : 1;
  const p = inP * outP;
  if (p <= 0.01) return null;

  return (
    <div
      style={{
        position: 'absolute',
        left: rect.x,
        top: rect.y,
        width: rect.w,
        height: rect.h,
        borderRadius: 16,
        boxShadow: `0 0 0 9999px rgba(4, 9, 20, ${0.42 * p})`,
        outline: `2.5px solid rgba(56, 189, 248, ${0.9 * p})`,
        pointerEvents: 'none',
        zIndex: 25,
      }}
    />
  );
};

export const FloatingMetricPill: React.FC<{
  badge: string;
  title: string;
  startFrame: number;
  endFrame: number;
  position?: { top?: number; bottom?: number; left?: number; right?: number };
  accent?: string;
}> = ({ badge, title, startFrame, endFrame, position = { top: 96, right: 64 }, accent = '#34D399' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < startFrame || frame > endFrame) return null;

  const pop = spring({
    frame: Math.max(0, frame - startFrame),
    fps,
    config: { damping: 16, stiffness: 220 },
  });
  const outP = tween(frame, {
    start: endFrame - 10,
    duration: 10,
    from: 1,
    to: 0,
    ease: 'power2In',
  });

  return (
    <div
      style={{
        position: 'absolute',
        ...position,
        zIndex: 62,
        opacity: pop * outP,
        transform: `translateY(${(1 - pop) * 18}px) scale(${0.92 + 0.08 * pop})`,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        background: 'rgba(10, 17, 32, 0.90)',
        backdropFilter: 'blur(18px)',
        border: `1px solid ${accent}55`,
        borderRadius: 16,
        padding: '10px 18px',
        boxShadow: `0 18px 44px rgba(2, 6, 23, 0.42), 0 0 24px ${accent}22`,
      }}
    >
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: accent,
          boxShadow: `0 0 10px ${accent}`,
        }}
      />
      <span
        style={{
          fontFamily: DEMO_THEME.fontMono,
          fontSize: 12,
          fontWeight: 700,
          letterSpacing: '0.07em',
          color: accent,
          textTransform: 'uppercase',
        }}
      >
        {badge}
      </span>
      <span
        style={{
          fontFamily: DEMO_THEME.fontSans,
          fontSize: 15,
          fontWeight: 600,
          color: '#F8FAFC',
        }}
      >
        {title}
      </span>
    </div>
  );
};

export const BeatProgressBar: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const pct = Math.min(100, (frame / durationInFrames) * 100);
  const beatGlow = Math.exp(-((frame % 15) / 5));

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 4,
        background: 'rgba(255, 255, 255, 0.08)',
        zIndex: 80,
      }}
    >
      <div
        style={{
          width: `${pct}%`,
          height: '100%',
          background: 'linear-gradient(90deg, #38BDF8 0%, #34D399 55%, #A78BFA 100%)',
          boxShadow: `0 0 ${10 + beatGlow * 14}px rgba(56, 189, 248, ${0.45 + beatGlow * 0.45})`,
        }}
      />
    </div>
  );
};

export const LowerThirdCallout: React.FC<{
  tag: string;
  title: string;
  startFrame: number;
  endFrame: number;
}> = ({ tag, title, startFrame, endFrame }) => {
  const frame = useCurrentFrame();
  if (frame < startFrame || frame > endFrame) return null;

  const enterP = tween(frame, { start: startFrame, duration: 14, ease: 'power3Out' });
  const exitP = tween(frame, {
    start: endFrame - 12,
    duration: 12,
    from: 1,
    to: 0,
    ease: 'power2In',
  });
  const p = enterP * exitP;

  return (
    <div
      style={{
        position: 'absolute',
        left: 84,
        bottom: 28,
        zIndex: 60,
        opacity: p,
        transform: `translateY(${(1 - enterP) * 24}px)`,
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        background: 'rgba(9, 14, 26, 0.90)',
        backdropFilter: 'blur(16px)',
        border: '1px solid rgba(255,255,255,0.16)',
        borderRadius: 999,
        padding: '10px 24px 10px 14px',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.38)',
      }}
    >
      <span
        style={{
          fontFamily: DEMO_THEME.fontMono,
          fontSize: 13,
          fontWeight: 700,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: '#06121F',
          background: '#38BDF8',
          padding: '6px 14px',
          borderRadius: 999,
        }}
      >
        {tag}
      </span>
      <span
        style={{
          fontFamily: DEMO_THEME.fontDisplay,
          fontSize: 22,
          fontWeight: 600,
          color: '#F8FAFC',
          letterSpacing: '-0.01em',
        }}
      >
        {title}
      </span>
    </div>
  );
};
