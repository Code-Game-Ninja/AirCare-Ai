import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { z } from 'zod';
import { loadFont as loadDisplay } from '@remotion/google-fonts/PlusJakartaSans';
import { loadFont as loadSans } from '@remotion/google-fonts/Inter';
import { loadFont as loadMono } from '@remotion/google-fonts/JetBrainsMono';
import { KineticText } from './KineticText';
import {
  BeatProgressBar,
  BrowserFrame,
  Cursor,
  DEMO_THEME,
  FloatingMetricPill,
  LowerThirdCallout,
  Spotlight,
  ZoomToRegion,
} from './DemoPrimitives';
import { decayShake, eases, springPop, tween } from './motion';

loadDisplay('normal', { weights: ['400', '600', '700'], subsets: ['latin'] });
loadSans('normal', { weights: ['400', '500', '600', '700'], subsets: ['latin'] });
loadMono('normal', { weights: ['400', '600', '700'], subsets: ['latin'] });

export const AirCareDemoSchema = z.object({
  projectName: z.string(),
  siteUrl: z.string(),
  githubUrl: z.string(),
  observedAqi: z.number(),
  observedPm25: z.number(),
  connectorsCount: z.number(),
  rolesCount: z.number(),
  routesCount: z.number(),
});

export type AirCareDemoProps = z.infer<typeof AirCareDemoSchema>;

const FRAME_W = 1440;
const FRAME_H = 900;
const SHOT_SCALE = FRAME_W / 1280; // 1.125 from 1280x800 viewport

// Captions timed tightly to 120 BPM bars (60 frames = 1 bar @ 30fps)
const getCaptions = (observedAqi: number): Array<{ text: string; in: number; out: number }> => [
  { text: 'AirCare AI — Live Atmospheric & Winter Smog Intelligence', in: 16, out: 112 },
  { text: 'Full-site tour: Dual CPCB/EPA AQI, HEPA CADR & Safe Transit', in: 130, out: 410 },
  { text: '1-Click Direct Login across 5 distinct permission roles', in: 432, out: 590 },
  { text: `Auto GPS locks Raisina Hill, New Delhi (CPCB AQI ${observedAqi})`, in: 612, out: 770 },
  { text: 'Gemini 2.5 Flash delivers live-grounded recommendations', in: 792, out: 950 },
  { text: 'Room HEPA H13 sizing & smog-locked low-CO2 transit', in: 972, out: 1130 },
  { text: 'Live WAQI/OpenAQ stations & View-Only Demo Admin governance', in: 1152, out: 1308 },
  { text: '7/7 live connectors, 26 production routes & SEO ready', in: 1335, out: 1608 },
];

const CaptionPill: React.FC<{ observedAqi: number }> = ({ observedAqi }) => {
  const frame = useCurrentFrame();
  const active = getCaptions(observedAqi).find((c) => frame >= c.in && frame < c.out);
  if (!active) return null;

  const inP = tween(frame, { start: active.in, duration: 10, ease: 'power3Out' });
  const outP = tween(frame, {
    start: active.out - 10,
    duration: 10,
    from: 1,
    to: 0,
    ease: 'power2In',
  });
  const op = inP * outP;

  return (
    <div
      style={{
        position: 'absolute',
        top: 14,
        left: 0,
        right: 0,
        display: 'flex',
        justifyContent: 'center',
        zIndex: 75,
        pointerEvents: 'none',
        opacity: op,
        transform: `translateY(${(1 - inP) * -10}px)`,
      }}
    >
      <div
        style={{
          background: 'rgba(10, 17, 32, 0.88)',
          backdropFilter: 'blur(14px)',
          border: '1px solid rgba(255,255,255,0.16)',
          color: '#F8FAFC',
          fontFamily: DEMO_THEME.fontSans,
          fontSize: 17,
          fontWeight: 500,
          padding: '8px 24px',
          borderRadius: 999,
          boxShadow: '0 10px 30px rgba(2,6,23,0.32)',
        }}
      >
        {active.text}
      </div>
    </div>
  );
};

const AnimatedBackdrop: React.FC<{ dark?: boolean; beatReactive?: boolean }> = ({
  dark = false,
  beatReactive = true,
}) => {
  const frame = useCurrentFrame();
  const driftX = Math.sin(frame * 0.018) * 55;
  const driftY = Math.cos(frame * 0.014) * 40;
  // Subtle glow pulse locked to 120 BPM (15 frames = 1 beat @ 30fps)
  const beat = beatReactive ? Math.exp(-((frame % 15) / 5.5)) : 0;
  const glowScale = 1 + beat * 0.06;

  return (
    <AbsoluteFill
      style={{
        background: dark
          ? 'radial-gradient(circle at 22% 18%, #0F2B46 0%, #060B15 55%, #030610 100%)'
          : 'linear-gradient(135deg, #D8E6F4 0%, #EDF3F9 48%, #D4EBE9 100%)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: 820,
          height: 820,
          borderRadius: '50%',
          background: dark ? `rgba(56, 189, 248, ${0.14 + beat * 0.06})` : `rgba(56, 189, 248, ${0.24 + beat * 0.05})`,
          filter: 'blur(115px)',
          left: 100 + driftX,
          top: -200 + driftY,
          transform: `scale(${glowScale})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 760,
          height: 760,
          borderRadius: '50%',
          background: dark ? `rgba(16, 185, 129, ${0.12 + beat * 0.06})` : `rgba(16, 185, 129, ${0.18 + beat * 0.05})`,
          filter: 'blur(120px)',
          right: 70 - driftX,
          bottom: -220 - driftY,
          transform: `scale(${glowScale})`,
        }}
      />
    </AbsoluteFill>
  );
};

/* ============================================================================
 * ACT 1 (0 - 120 frames / Bars 1-2 / 0 - 4s): ATMOSPHERIC PURIFICATION PORTAL + HERO
 * ============================================================================ */
const PORTAL_PARTICLES = Array.from({ length: 22 }, (_, i) => {
  const angle = i * 2.3999632;
  const radius = 14 + ((i * 37) % 34);
  return {
    id: i,
    xPct: 50 + Math.cos(angle) * radius,
    yPct: 50 + Math.sin(angle) * (radius * 0.72),
    size: 5 + (i % 4) * 2,
  };
});

const ActHook: React.FC<AirCareDemoProps> = ({ siteUrl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardRise = tween(frame, { start: 14, duration: 26, ease: 'power3Out' });
  const cardScale = 0.88 + 0.12 * cardRise;
  const tiltX = tween(frame, { start: 14, duration: 40, from: 9, to: 0, ease: 'expoOut' });
  const badgePop = springPop(frame, fps, 6);
  const shake = decayShake(frame, 16, 4.5);
  const exitWhip = tween(frame, { start: 106, duration: 14, from: 0, to: -1920, ease: 'power3InOut' });

  // Atmospheric Purification Portal phases inside Hero Browser:
  // 0..32: Smog haze with amber PM2.5 motes; 32..56: Purify vacuum + shockwave + horizon beam; 56..78: Dual split shutter open!
  const purifyP = tween(frame, { start: 30, duration: 24, from: 0, to: 1, ease: 'power3InOut' });
  const partP = tween(frame, { start: 54, duration: 22, from: 0, to: 1, ease: 'power3InOut' });
  const topY = -partP * 105;
  const botY = partP * 105;
  const ringRotate = interpolate(frame, [0, 56], [0, 195], { extrapolateRight: 'clamp' });
  const shockScale = interpolate(frame, [32, 58], [0.4, 6.4], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: eases.power3Out });
  const shockOp = interpolate(frame, [32, 42, 58], [0, 0.85, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const seamScale = tween(frame, { start: 34, duration: 18, from: 0.1, to: 1, ease: 'power2Out' });
  const centerFade = tween(frame, { start: 52, duration: 10, from: 1, to: 0, ease: 'power2In' });

  return (
    <AbsoluteFill style={{ transform: `translateX(${exitWhip + shake.x}px) translateY(${shake.y}px)` }}>
      <AnimatedBackdrop dark />

      {/* Top Kinetic Eyebrow */}
      <div
        style={{
          position: 'absolute',
          top: 72,
          left: 0,
          right: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
          zIndex: 20,
        }}
      >
        <div
          style={{
            transform: `scale(${badgePop})`,
            padding: '8px 22px',
            borderRadius: 999,
            background: 'rgba(56, 189, 248, 0.16)',
            border: '1px solid rgba(56, 189, 248, 0.45)',
            color: '#7DD3FC',
            fontFamily: DEMO_THEME.fontMono,
            fontSize: 15,
            fontWeight: 600,
            letterSpacing: '0.09em',
          }}
        >
          PRODUCTION LIVE · 7+ ENVIRONMENTAL APIS · GEMINI 2.5 FLASH
        </div>

        <KineticText
          text="Air Quality, Precisely For You."
          split="words"
          from="center"
          enter="clip"
          startFrame={8}
          perItem={3}
          duration={16}
          ease="power4Out"
          accentWords={['Precisely', 'You.']}
          accentColor="#38BDF8"
          style={{
            fontFamily: DEMO_THEME.fontDisplay,
            fontSize: 78,
            fontWeight: 700,
            color: '#F8FAFC',
            letterSpacing: '-0.03em',
            textAlign: 'center',
          }}
        />
      </div>

      {/* 3D Perspective Browser Stage + Atmospheric Purification Portal Opening */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 258,
          transform: `translateX(-50%) translateY(${(1 - cardRise) * 140}px) perspective(1800px) rotateX(${tiltX}deg) scale(${cardScale * 0.8})`,
          transformOrigin: 'top center',
          opacity: cardRise,
        }}
      >
        <BrowserFrame url={`https://${siteUrl}`} width={FRAME_W} height={FRAME_H} badge="LIVE TELEMETRY">
          <div style={{ position: 'relative', width: FRAME_W, height: FRAME_H, overflow: 'hidden' }}>
            <Img
              src={staticFile('assets/shots/01-hero.png')}
              style={{
                width: FRAME_W,
                height: FRAME_H,
                objectFit: 'cover',
                transform: `scale(${tween(frame, { start: 54, duration: 28, from: 1.08, to: 1, ease: 'power3Out' })})`,
              }}
            />

            {partP < 0.995 && (
              <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', zIndex: 12 }}>
                {/* Top & Bottom Dual Horizon Shutters */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: 0,
                    height: '50%',
                    background: 'linear-gradient(180deg, #060C18 0%, #0D1E32 100%)',
                    transform: `translateY(${topY}%)`,
                    borderBottom: `1px solid rgba(56, 189, 248, ${0.25 + purifyP * 0.4})`,
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    height: '50%',
                    background: 'linear-gradient(0deg, #040811 0%, #0D1E32 100%)',
                    transform: `translateY(${botY}%)`,
                    borderTop: `1px solid rgba(52, 211, 153, ${0.25 + purifyP * 0.4})`,
                  }}
                />

                {/* PM2.5 Motes vacuumed cleanly into central HEPA turbine */}
                {PORTAL_PARTICLES.map((p) => {
                  const px = p.xPct + (50 - p.xPct) * purifyP;
                  const py = p.yPct + (50 - p.yPct) * purifyP;
                  const pScale = (1 - purifyP) * (1 - partP);
                  return (
                    <div
                      key={p.id}
                      style={{
                        position: 'absolute',
                        left: `${px}%`,
                        top: `${py}%`,
                        width: p.size,
                        height: p.size,
                        borderRadius: '50%',
                        background: purifyP > 0.45 ? '#38BDF8' : '#F59E0B',
                        boxShadow: purifyP > 0.45 ? '0 0 12px #38BDF8' : '0 0 10px rgba(245,158,11,0.75)',
                        transform: `translate(-50%, -50%) scale(${pScale})`,
                        opacity: (1 - purifyP * 0.7) * centerFade,
                      }}
                    />
                  );
                })}

                {/* Expanding Shockwave */}
                {shockOp > 0.01 && (
                  <div
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: '50%',
                      width: 110,
                      height: 110,
                      borderRadius: '50%',
                      border: '2px solid rgba(56, 189, 248, 0.85)',
                      boxShadow: '0 0 40px rgba(56, 189, 248, 0.45)',
                      transform: `translate(-50%, -50%) scale(${shockScale})`,
                      opacity: shockOp,
                    }}
                  />
                )}

                {/* Horizon Beam Before Parting */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: '50%',
                    height: 2,
                    background: 'linear-gradient(90deg, transparent, #7DD3FC, transparent)',
                    transform: `translateY(-50%) scaleX(${seamScale})`,
                    opacity: (0.35 + purifyP * 0.65) * centerFade,
                    boxShadow: '0 0 22px rgba(56, 189, 248, 0.85)',
                  }}
                />

                {/* Orbital HEPA Core & Brand Wordmark */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 16,
                    opacity: centerFade,
                  }}
                >
                  <div
                    style={{
                      width: 112,
                      height: 112,
                      borderRadius: '50%',
                      border: `2px dashed ${purifyP > 0.45 ? 'rgba(56,189,248,0.85)' : 'rgba(245,158,11,0.65)'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: `rotate(${ringRotate}deg)`,
                    }}
                  >
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #38BDF8, #34D399)',
                        boxShadow: '0 0 40px rgba(56, 189, 248, 0.7)',
                      }}
                    />
                  </div>
                  <div
                    style={{
                      fontFamily: DEMO_THEME.fontMono,
                      fontSize: 13,
                      letterSpacing: '0.2em',
                      color: purifyP > 0.45 ? '#7DD3FC' : '#FCD34D',
                    }}
                  >
                    {purifyP > 0.45 ? 'AIRSHED PURIFIED · CLEAN CORRIDOR CLEAR' : 'FILTERING PM2.5 PARTICULATE FIELD...'}
                  </div>
                  <div
                    style={{
                      fontFamily: DEMO_THEME.fontDisplay,
                      fontSize: 48,
                      fontWeight: 700,
                      color: '#FFFFFF',
                      letterSpacing: '-0.025em',
                    }}
                  >
                    AirCare AI
                  </div>
                </div>
              </div>
            )}
          </div>
        </BrowserFrame>
      </div>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * ACT 2 (120 - 420 frames / Bars 3-7 / 4 - 14s): FULL-SITE EASED SCROLL TOUR
 * ============================================================================ */
const ActScrollTour: React.FC<AirCareDemoProps> = ({ siteUrl, observedAqi }) => {
  const frame = useCurrentFrame(); // 0..300

  const enterX = tween(frame, { start: 0, duration: 14, from: 1920, to: 0, ease: 'power3Out' });
  const enterTiltY = tween(frame, { start: 0, duration: 18, from: 5, to: 0, ease: 'power3Out' });
  const exitWhip = tween(frame, { start: 286, duration: 14, from: 0, to: -1920, ease: 'power3InOut' });

  // Full landing PNG is 2560x8670 -> at width 1440, height is 4877px. Viewport 900px -> max scroll 3977px.
  const maxScroll = 3977;
  const scrollY = interpolate(
    frame,
    [14, 78, 102, 168, 192, 260, 286],
    [0, maxScroll * 0.34, maxScroll * 0.34, maxScroll * 0.68, maxScroll * 0.68, maxScroll, maxScroll],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: eases.power2InOut,
    }
  );

  return (
    <AbsoluteFill
      style={{
        transform: `translateX(${enterX + exitWhip}px) perspective(1800px) rotateY(${enterTiltY}deg)`,
      }}
    >
      <AnimatedBackdrop />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          paddingTop: 12,
          transform: 'scale(0.95)',
        }}
      >
        <BrowserFrame url={`https://${siteUrl}`} width={FRAME_W} height={FRAME_H} badge="FULL SITE">
          <Img
            src={staticFile('assets/shots/02-landing-full.png')}
            style={{
              width: FRAME_W,
              height: 4877,
              transform: `translateY(${-scrollY}px)`,
              willChange: 'transform',
            }}
          />
        </BrowserFrame>
      </div>

      <FloatingMetricPill
        badge="LIVE DATA"
        title={`CPCB ${observedAqi} · Boundary Layer Active`}
        startFrame={18}
        endFrame={110}
        position={{ top: 82, right: 66 }}
        accent="#38BDF8"
      />
      <FloatingMetricPill
        badge="DUAL SCALES"
        title="Authentic Indian CPCB & US EPA Math"
        startFrame={120}
        endFrame={284}
        position={{ top: 82, right: 66 }}
        accent="#34D399"
      />

      <LowerThirdCallout tag="01 · HERO & ORCHESTRATION" title="Live Atmospheric Telemetry" startFrame={14} endFrame={98} />
      <LowerThirdCallout tag="02 · DUAL SCALES" title="Indian CPCB & US EPA Sub-Indices" startFrame={102} endFrame={190} />
      <LowerThirdCallout tag="03 · WORKFLOW" title="HEPA Sizing, Routines & Transit" startFrame={194} endFrame={288} />
    </AbsoluteFill>
  );
};

/* ============================================================================
 * ACT 3 (420 - 1320 frames / Bars 8-22 / 14 - 44s): FULL DEMO WALKTHROUGH
 * ============================================================================ */
const ActLoginStep: React.FC<AirCareDemoProps> = ({ siteUrl }) => {
  const frame = useCurrentFrame(); // 0..180
  const enterX = tween(frame, { start: 0, duration: 14, from: 1920, to: 0, ease: 'power3Out' });
  const zoomOut = tween(frame, { start: 166, duration: 14, from: 1, to: 1.12, ease: 'power2In' });
  const fadeOut = tween(frame, { start: 166, duration: 14, from: 1, to: 0, ease: 'power2In' });

  const target = { x: Math.round(989 * SHOT_SCALE), y: Math.round(402 * SHOT_SCALE) };

  return (
    <AbsoluteFill style={{ transform: `translateX(${enterX}px) scale(${zoomOut})`, opacity: fadeOut }}>
      <AnimatedBackdrop />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 12, transform: 'scale(0.95)' }}>
        <BrowserFrame url={`https://${siteUrl}/login`} width={FRAME_W} height={FRAME_H} badge="5 ROLES">
          <ZoomToRegion target={{ x: target.x - 140, y: target.y }} scale={1.58} inStart={56} inDur={26} outStart={148} outDur={14}>
            <Img src={staticFile('assets/shots/03-login.png')} style={{ width: FRAME_W, height: FRAME_H }} />
            <Spotlight rect={{ x: 966, y: 380, w: 304, h: 126 }} startFrame={54} endFrame={150} />
            <Cursor from={{ x: 480, y: 700 }} to={target} startFrame={16} dur={28} clickAt={48} fadeOutAt={66} />
          </ZoomToRegion>
        </BrowserFrame>
      </div>
      <FloatingMetricPill
        badge="RBAC ACCESS"
        title="Full Admin · Demo Admin · Mod · Resident · Commuter"
        startFrame={24}
        endFrame={164}
        position={{ top: 82, right: 66 }}
        accent="#FBBF24"
      />
      <LowerThirdCallout tag="AUTH & ROLES" title="1-Click Direct Login & Scoped Permissions" startFrame={12} endFrame={166} />
    </AbsoluteFill>
  );
};

const ActDashboardStep: React.FC<AirCareDemoProps> = ({ siteUrl, observedAqi, observedPm25 }) => {
  const frame = useCurrentFrame(); // 0..180
  const enterScale = tween(frame, { start: 0, duration: 14, from: 0.9, to: 1, ease: 'power3Out' });
  const enterOp = tween(frame, { start: 0, duration: 12, from: 0, to: 1, ease: 'power2Out' });
  const exitWhip = tween(frame, { start: 166, duration: 14, from: 0, to: -1920, ease: 'power3InOut' });

  const gpsTarget = { x: Math.round(543 * SHOT_SCALE), y: Math.round(90 * SHOT_SCALE) };

  return (
    <AbsoluteFill style={{ transform: `translateX(${exitWhip}px) scale(${enterScale})`, opacity: enterOp }}>
      <AnimatedBackdrop />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 12, transform: 'scale(0.95)' }}>
        <BrowserFrame url={`https://${siteUrl}/dashboard`} width={FRAME_W} height={FRAME_H} badge={`CPCB ${observedAqi}`}>
          <ZoomToRegion target={{ x: 560, y: 440 }} scale={1.48} inStart={50} inDur={26} outStart={146} outDur={16}>
            <Img src={staticFile('assets/shots/04-dashboard.png')} style={{ width: FRAME_W, height: FRAME_H }} />
            <Spotlight rect={{ x: 328, y: 215, w: 465, h: 525 }} startFrame={48} endFrame={148} />
            <Cursor from={{ x: 820, y: 300 }} to={gpsTarget} startFrame={10} dur={20} clickAt={32} fadeOutAt={46} />
          </ZoomToRegion>
        </BrowserFrame>
      </div>
      <FloatingMetricPill
        badge="LIVE TELEMETRY"
        title={`PM2.5 ${observedPm25} µg/m³ · Wind 3.6 km/h`}
        startFrame={36}
        endFrame={164}
        position={{ top: 82, right: 66 }}
        accent="#38BDF8"
      />
      <LowerThirdCallout tag="LIVE GPS" title={`Auto-Locked Raisina Hill · CPCB AQI ${observedAqi}`} startFrame={12} endFrame={166} />
    </AbsoluteFill>
  );
};

const ActAssistantStep: React.FC<AirCareDemoProps> = ({ siteUrl }) => {
  const frame = useCurrentFrame(); // 0..180
  const enterX = tween(frame, { start: 0, duration: 14, from: 1920, to: 0, ease: 'power3Out' });
  const exitX = tween(frame, { start: 166, duration: 14, from: 0, to: -1920, ease: 'power3InOut' });

  const clickAt = 44;
  const isAfter = frame >= clickAt;
  const target = { x: Math.round(406 * SHOT_SCALE), y: Math.round(311 * SHOT_SCALE) };

  return (
    <AbsoluteFill style={{ transform: `translateX(${enterX + exitX}px)` }}>
      <AnimatedBackdrop />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 12, transform: 'scale(0.95)' }}>
        <BrowserFrame url={`https://${siteUrl}/assistant`} width={FRAME_W} height={FRAME_H} badge="GEMINI 2.5">
          <ZoomToRegion target={{ x: 700, y: 635 }} scale={1.42} inStart={64} inDur={24} outStart={148} outDur={16}>
            <Img
              src={staticFile(isAfter ? 'assets/shots/06-assistant-after.png' : 'assets/shots/05-assistant-before.png')}
              style={{ width: FRAME_W, height: FRAME_H }}
            />
            {isAfter && (
              <Spotlight rect={{ x: 348, y: 438, w: 710, h: 435 }} startFrame={62} endFrame={150} />
            )}
            <Cursor from={{ x: 640, y: 620 }} to={target} startFrame={14} dur={26} clickAt={clickAt} fadeOutAt={60} />
          </ZoomToRegion>
        </BrowserFrame>
      </div>
      <FloatingMetricPill
        badge="ORCHESTRATOR"
        title="Grounded in Live CPCB, Weather & User Profile"
        startFrame={52}
        endFrame={164}
        position={{ top: 82, right: 66 }}
        accent="#A78BFA"
      />
      <LowerThirdCallout tag="ASK AI" title="Gemini 2.5 Flash Advice + 1-Click Saved Actions" startFrame={12} endFrame={166} />
    </AbsoluteFill>
  );
};

const ActIndoorImpactStep: React.FC<AirCareDemoProps> = ({ siteUrl }) => {
  const frame = useCurrentFrame(); // 0..180
  const enterX = tween(frame, { start: 0, duration: 14, from: 1920, to: 0, ease: 'power3Out' });
  const exitX = tween(frame, { start: 166, duration: 14, from: 0, to: -1920, ease: 'power3InOut' });

  // Smooth diagonal luma/clip wipe transition from /indoor-air -> /impact on beat
  const wipe = tween(frame, { start: 82, duration: 16, ease: 'power3InOut' });

  return (
    <AbsoluteFill style={{ transform: `translateX(${enterX + exitX}px)` }}>
      <AnimatedBackdrop />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 12, transform: 'scale(0.95)' }}>
        <BrowserFrame
          url={`https://${siteUrl}${wipe < 0.5 ? '/indoor-air' : '/impact'}`}
          width={FRAME_W}
          height={FRAME_H}
          badge={wipe < 0.5 ? 'HEPA CADR' : 'CO2 + SAFETY'}
        >
          <div style={{ position: 'relative', width: FRAME_W, height: FRAME_H, overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0 }}>
              <ZoomToRegion target={{ x: 650, y: 495 }} scale={1.24} inStart={22} inDur={24} outStart={72} outDur={12}>
                <Img src={staticFile('assets/shots/08-indoor-air.png')} style={{ width: FRAME_W, height: FRAME_H }} />
                <Spotlight rect={{ x: 342, y: 185, w: 622, h: 645 }} startFrame={22} endFrame={74} />
                <Cursor from={{ x: 960, y: 400 }} to={{ x: 495, y: 720 }} startFrame={12} dur={20} clickAt={36} fadeOutAt={54} />
              </ZoomToRegion>
            </div>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                clipPath: `inset(0 0 0 ${(1 - wipe) * 100}%)`,
              }}
            >
              <ZoomToRegion target={{ x: 860, y: 440 }} scale={1.22} inStart={102} inDur={22} outStart={154} outDur={12}>
                <Img src={staticFile('assets/shots/09-impact.png')} style={{ width: FRAME_W, height: FRAME_H }} />
                <Spotlight rect={{ x: 342, y: 205, w: 1045, h: 525 }} startFrame={102} endFrame={156} />
              </ZoomToRegion>
            </div>
          </div>
        </BrowserFrame>
      </div>
      <FloatingMetricPill
        badge="HEPA H13"
        title="Indoor PM2.5 Cut 72.6 → 8 µg/m³ (-89%)"
        startFrame={16}
        endFrame={82}
        position={{ top: 82, right: 66 }}
        accent="#34D399"
      />
      <FloatingMetricPill
        badge="SAFETY LOCK"
        title="Walking/Cycling Locked @ AQI > 150 · -6.10 kg CO2"
        startFrame={92}
        endFrame={166}
        position={{ top: 82, right: 66 }}
        accent="#38BDF8"
      />
      <LowerThirdCallout tag="INDOOR HEPA" title="Room-Sized CADR & Controlled Ventilation" startFrame={10} endFrame={84} />
      <LowerThirdCallout tag="SAFE TRANSIT" title="Smog Safety Lock + Metro CO2 Savings" startFrame={92} endFrame={168} />
    </AbsoluteFill>
  );
};

const ActMapAdminStep: React.FC<AirCareDemoProps> = ({ siteUrl, connectorsCount }) => {
  const frame = useCurrentFrame(); // 0..180
  const enterX = tween(frame, { start: 0, duration: 14, from: 1920, to: 0, ease: 'power3Out' });
  // Suction beat pull-back on 158..180 right into the Impact Beat drop at global 1320!
  const breakScale = tween(frame, { start: 158, duration: 22, from: 1, to: 0.92, ease: 'power2In' });
  const exitOp = tween(frame, { start: 168, duration: 12, from: 1, to: 0, ease: 'power2In' });

  const wipe = tween(frame, { start: 78, duration: 16, ease: 'power3InOut' });
  const mapTarget = { x: 433, y: 270 };

  return (
    <AbsoluteFill style={{ transform: `translateX(${enterX}px) scale(${breakScale})`, opacity: exitOp }}>
      <AnimatedBackdrop />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 12, transform: 'scale(0.95)' }}>
        <BrowserFrame
          url={`https://${siteUrl}${wipe < 0.5 ? '/map' : '/admin'}`}
          width={FRAME_W}
          height={FRAME_H}
          badge={wipe < 0.5 ? 'WAQI + OPENAQ' : 'DEMO ADMIN'}
        >
          <div style={{ position: 'relative', width: FRAME_W, height: FRAME_H, overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0 }}>
              <ZoomToRegion target={{ x: 880, y: 550 }} scale={1.24} inStart={38} inDur={22} outStart={70} outDur={10}>
                <Img src={staticFile('assets/shots/10-map.png')} style={{ width: FRAME_W, height: FRAME_H }} />
                <Spotlight rect={{ x: 1055, y: 400, w: 335, h: 465 }} startFrame={38} endFrame={72} />
                <Cursor from={{ x: 760, y: 540 }} to={mapTarget} startFrame={10} dur={20} clickAt={32} fadeOutAt={48} />
              </ZoomToRegion>
            </div>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                clipPath: `inset(0 0 0 ${(1 - wipe) * 100}%)`,
              }}
            >
              <ZoomToRegion target={{ x: 860, y: 325 }} scale={1.32} inStart={96} inDur={24}>
                <Img src={staticFile('assets/shots/11-admin-demo.png')} style={{ width: FRAME_W, height: FRAME_H }} />
                <Spotlight rect={{ x: 338, y: 175, w: 1054, h: 350 }} startFrame={98} endFrame={164} />
              </ZoomToRegion>
            </div>
          </div>
        </BrowserFrame>
      </div>
      <FloatingMetricPill
        badge="6 MONITORS"
        title="Mandir Marg Station · CPCB 331 Live"
        startFrame={14}
        endFrame={78}
        position={{ top: 82, right: 66 }}
        accent="#FBBF24"
      />
      <FloatingMetricPill
        badge="VIEW ONLY"
        title="SSRF Guarded · Zero Keys Exposed"
        startFrame={92}
        endFrame={162}
        position={{ top: 82, right: 66 }}
        accent="#34D399"
      />
      <LowerThirdCallout tag="STATION MAP" title="Live WAQI & OpenAQ Ground Monitors" startFrame={10} endFrame={78} />
      <LowerThirdCallout
        tag="DEMO ADMIN"
        title={`View-Only Governance · ${connectorsCount}/${connectorsCount} Connectors Healthy`}
        startFrame={88}
        endFrame={164}
      />
    </AbsoluteFill>
  );
};

/* ============================================================================
 * ACT 4 (1320 - 1620 frames / Bars 23-27 / 44 - 54s): BEAT-DROP IMPACT SUMMARY
 * ============================================================================ */
const ActResultsBeat: React.FC<AirCareDemoProps> = ({
  observedAqi,
  observedPm25,
  connectorsCount,
  rolesCount,
  routesCount,
}) => {
  const frame = useCurrentFrame(); // 0..300
  const { fps } = useVideoConfig();

  const shake = decayShake(frame, 14, 7.5);
  const exitOp = tween(frame, { start: 284, duration: 16, from: 1, to: 0, ease: 'power2In' });
  const beatGlow = Math.exp(-((frame % 15) / 5));

  const stats = [
    {
      value: Math.round(tween(frame, { start: 12, duration: 36, from: 0, to: connectorsCount, ease: 'expoOut' })),
      suffix: `/${connectorsCount}`,
      label: 'Live Data Connectors',
      sub: 'Open-Meteo, WAQI, OpenAQ, WeatherAPI, Gemini',
      color: '#38BDF8',
    },
    {
      value: Math.round(tween(frame, { start: 20, duration: 40, from: 0, to: observedAqi, ease: 'expoOut' })),
      suffix: ' AQI',
      label: 'Real-Time CPCB Telemetry',
      sub: `Observed ${observedPm25} µg/m³ PM2.5 via Auto GPS`,
      color: '#34D399',
    },
    {
      value: Math.round(tween(frame, { start: 28, duration: 32, from: 0, to: rolesCount, ease: 'expoOut' })),
      suffix: ' Roles',
      label: 'Role-Based Access Control',
      sub: 'Admin, Demo Admin (View-Only), Mod, Resident, Commuter',
      color: '#FBBF24',
    },
    {
      value: Math.round(tween(frame, { start: 36, duration: 36, from: 0, to: routesCount, ease: 'expoOut' })),
      suffix: ' Routes',
      label: 'Production Build & SEO',
      sub: 'Vercel Live + GitHub Main + sitemap.xml + robots.txt',
      color: '#A78BFA',
    },
  ];

  return (
    <AbsoluteFill
      style={{
        transform: `translate(${shake.x}px, ${shake.y}px)`,
        opacity: exitOp,
      }}
    >
      <AnimatedBackdrop dark />

      <div
        style={{
          position: 'relative',
          zIndex: 10,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '0 120px',
          gap: 50,
        }}
      >
        <div>
          <div
            style={{
              fontFamily: DEMO_THEME.fontMono,
              fontSize: 16,
              letterSpacing: '0.14em',
              color: '#38BDF8',
              marginBottom: 14,
            }}
          >
            VERIFIED PRODUCTION ARCHITECTURE
          </div>
          <KineticText
            text="Built For Speed, Accuracy & Safety."
            split="words"
            enter="flip3d"
            startFrame={4}
            perItem={3}
            duration={16}
            accentWords={['Accuracy', 'Safety.']}
            accentColor="#34D399"
            style={{
              fontFamily: DEMO_THEME.fontDisplay,
              fontSize: 68,
              fontWeight: 700,
              color: '#FFFFFF',
              letterSpacing: '-0.025em',
            }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 28 }}>
          {stats.map((st, idx) => {
            const pop = springPop(frame, fps, 12 + idx * 8);
            return (
              <div
                key={st.label}
                style={{
                  transform: `scale(${0.92 + 0.08 * pop})`,
                  opacity: pop,
                  background: 'rgba(255, 255, 255, 0.055)',
                  border: `1px solid rgba(255, 255, 255, ${0.14 + beatGlow * 0.08})`,
                  borderRadius: 28,
                  padding: '34px 38px',
                  backdropFilter: 'blur(20px)',
                  boxShadow: `0 24px 60px rgba(2, 6, 23, 0.4), inset 0 1px 0 rgba(255,255,255,0.1)`,
                }}
              >
                <div
                  style={{
                    fontFamily: DEMO_THEME.fontDisplay,
                    fontSize: 70,
                    fontWeight: 700,
                    color: st.color,
                    lineHeight: 1.05,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {st.value}
                  {st.suffix}
                </div>
                <div
                  style={{
                    fontFamily: DEMO_THEME.fontDisplay,
                    fontSize: 24,
                    fontWeight: 600,
                    color: '#F8FAFC',
                    marginTop: 10,
                  }}
                >
                  {st.label}
                </div>
                <div
                  style={{
                    fontFamily: DEMO_THEME.fontSans,
                    fontSize: 16,
                    color: '#94A3B8',
                    marginTop: 6,
                  }}
                >
                  {st.sub}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * ACT 5 (1620 - 1800 frames / Bars 28-30 / 54 - 60s): END CARD CTA
 * ============================================================================ */
const ActEndCard: React.FC<AirCareDemoProps> = ({ projectName, siteUrl, githubUrl }) => {
  const frame = useCurrentFrame(); // 0..180
  const { fps } = useVideoConfig();

  const emblemPop = springPop(frame, fps, 6);
  const ctaPop = springPop(frame, fps, 36);
  const beat = Math.exp(-((frame % 15) / 5.5));

  return (
    <AbsoluteFill>
      <AnimatedBackdrop dark />

      <div
        style={{
          position: 'relative',
          zIndex: 10,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 28,
          padding: '0 80px',
          textAlign: 'center',
        }}
      >
        {/* Orbital Brand Emblem pulsing gently on the beat */}
        <div
          style={{
            transform: `scale(${emblemPop * (1 + beat * 0.04)})`,
            width: 110,
            height: 110,
            borderRadius: '50%',
            border: '2px dashed rgba(56, 189, 248, 0.78)',
            background: 'rgba(56, 189, 248, 0.14)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: `0 0 ${48 + beat * 28}px rgba(56, 189, 248, 0.38)`,
          }}
        >
          <div
            style={{
              width: 46,
              height: 46,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #38BDF8, #34D399)',
            }}
          />
        </div>

        <KineticText
          text={projectName}
          split="chars"
          from="center"
          enter="pop"
          startFrame={10}
          perItem={2}
          duration={14}
          ease="backOut"
          style={{
            fontFamily: DEMO_THEME.fontDisplay,
            fontSize: 92,
            fontWeight: 700,
            color: '#FFFFFF',
            letterSpacing: '-0.03em',
            textAlign: 'center',
          }}
        />

        <KineticText
          text="Breathe Better. Live Smarter."
          split="words"
          from="center"
          enter="rise"
          startFrame={26}
          perItem={3}
          duration={14}
          accentWords={['Smarter.']}
          accentColor="#34D399"
          style={{
            fontFamily: DEMO_THEME.fontDisplay,
            fontSize: 40,
            fontWeight: 500,
            color: '#CBD5E1',
            textAlign: 'center',
          }}
        />

        <div
          style={{
            marginTop: 18,
            transform: `scale(${ctaPop})`,
            opacity: ctaPop,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 18,
          }}
        >
          <div
            style={{
              padding: '16px 36px',
              borderRadius: 999,
              background: '#FFFFFF',
              color: '#0F172A',
              fontFamily: DEMO_THEME.fontMono,
              fontSize: 22,
              fontWeight: 700,
              boxShadow: '0 20px 60px rgba(56, 189, 248, 0.28)',
            }}
          >
            https://{siteUrl}
          </div>
          <div
            style={{
              padding: '16px 32px',
              borderRadius: 999,
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.22)',
              color: '#E2E8F0',
              fontFamily: DEMO_THEME.fontMono,
              fontSize: 20,
              fontWeight: 500,
            }}
          >
            {githubUrl}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * MAIN COMPOSITION (1800 FRAMES = 60.0 SECONDS @ 30 FPS / 120 BPM DOWNBEATS)
 * ============================================================================ */
export const AirCareDemo: React.FC<AirCareDemoProps> = (props) => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#060B15' }}>
      {/* Act 1: Bars 1-2 (0 - 4s) */}
      <Sequence from={0} durationInFrames={120}>
        <ActHook {...props} />
      </Sequence>

      {/* Act 2: Bars 3-7 (4 - 14s) */}
      <Sequence from={120} durationInFrames={300}>
        <ActScrollTour {...props} />
      </Sequence>

      {/* Act 3: Bars 8-22 (14 - 44s, 5 demo beats aligned on 180-frame 3-bar multiples) */}
      <Sequence from={420} durationInFrames={180}>
        <ActLoginStep {...props} />
      </Sequence>
      <Sequence from={600} durationInFrames={180}>
        <ActDashboardStep {...props} />
      </Sequence>
      <Sequence from={780} durationInFrames={180}>
        <ActAssistantStep {...props} />
      </Sequence>
      <Sequence from={960} durationInFrames={180}>
        <ActIndoorImpactStep {...props} />
      </Sequence>
      <Sequence from={1140} durationInFrames={180}>
        <ActMapAdminStep {...props} />
      </Sequence>

      {/* Act 4: Bars 23-27 (44 - 54s) */}
      <Sequence from={1320} durationInFrames={300}>
        <ActResultsBeat {...props} />
      </Sequence>

      {/* Act 5: Bars 28-30 (54 - 60s) */}
      <Sequence from={1620} durationInFrames={180}>
        <ActEndCard {...props} />
      </Sequence>

      {/* Global Title-Safe Captions & Beat-Synced Progress Bar */}
      <CaptionPill observedAqi={props.observedAqi} />
      <BeatProgressBar />

      {/* 120 BPM Vibing Electronic Groove + Subtle Frame-Locked SFX */}
      <Audio src={staticFile('assets/sfx/vibing_track.wav')} volume={0.62} />

      <Sequence from={44} durationInFrames={18}>
        <Audio src={staticFile('assets/sfx/whoosh.wav')} volume={0.34} />
      </Sequence>
      <Sequence from={112} durationInFrames={18}>
        <Audio src={staticFile('assets/sfx/whoosh.wav')} volume={0.34} />
      </Sequence>
      <Sequence from={412} durationInFrames={18}>
        <Audio src={staticFile('assets/sfx/whoosh.wav')} volume={0.34} />
      </Sequence>
      <Sequence from={468} durationInFrames={10}>
        <Audio src={staticFile('assets/sfx/click.wav')} volume={0.55} />
      </Sequence>
      <Sequence from={592} durationInFrames={18}>
        <Audio src={staticFile('assets/sfx/whoosh.wav')} volume={0.32} />
      </Sequence>
      <Sequence from={632} durationInFrames={10}>
        <Audio src={staticFile('assets/sfx/click.wav')} volume={0.55} />
      </Sequence>
      <Sequence from={772} durationInFrames={18}>
        <Audio src={staticFile('assets/sfx/whoosh.wav')} volume={0.32} />
      </Sequence>
      <Sequence from={824} durationInFrames={10}>
        <Audio src={staticFile('assets/sfx/click.wav')} volume={0.55} />
      </Sequence>
      <Sequence from={838} durationInFrames={10}>
        <Audio src={staticFile('assets/sfx/pop.wav')} volume={0.38} />
      </Sequence>
      <Sequence from={952} durationInFrames={18}>
        <Audio src={staticFile('assets/sfx/whoosh.wav')} volume={0.32} />
      </Sequence>
      <Sequence from={996} durationInFrames={10}>
        <Audio src={staticFile('assets/sfx/click.wav')} volume={0.52} />
      </Sequence>
      <Sequence from={1044} durationInFrames={18}>
        <Audio src={staticFile('assets/sfx/whoosh.wav')} volume={0.32} />
      </Sequence>
      <Sequence from={1132} durationInFrames={18}>
        <Audio src={staticFile('assets/sfx/whoosh.wav')} volume={0.32} />
      </Sequence>
      <Sequence from={1172} durationInFrames={10}>
        <Audio src={staticFile('assets/sfx/click.wav')} volume={0.55} />
      </Sequence>
      <Sequence from={1320} durationInFrames={20}>
        <Audio src={staticFile('assets/sfx/impact.wav')} volume={0.45} />
      </Sequence>
      <Sequence from={1624} durationInFrames={35}>
        <Audio src={staticFile('assets/sfx/chime.wav')} volume={0.45} />
      </Sequence>
    </AbsoluteFill>
  );
};
