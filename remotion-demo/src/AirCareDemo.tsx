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
  BrowserFrame,
  Cursor,
  DEMO_THEME,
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

const getCaptions = (observedAqi: number): Array<{ text: string; in: number; out: number }> => [
  { text: 'AirCare AI — Live Environmental & Winter Smog Intelligence', in: 18, out: 112 },
  { text: 'Full-site tour: CPCB AQI, HEPA CADR & Safe Transit', in: 132, out: 438 },
  { text: '1-Click Direct Login across 5 distinct user roles', in: 462, out: 590 },
  { text: `Auto GPS detects Raisina Hill, New Delhi (CPCB AQI ${observedAqi})`, in: 612, out: 770 },
  { text: 'Gemini 2.5 Flash delivers concise, live-grounded advice', in: 792, out: 980 },
  { text: 'Room HEPA sizing & smog-locked low-CO2 commuting', in: 1002, out: 1160 },
  { text: 'Live WAQI/OpenAQ stations & View-Only Demo Admin governance', in: 1182, out: 1340 },
  { text: '7/7 live connectors, 26 routes & production SEO ready', in: 1365, out: 1640 },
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
        top: 12,
        left: 0,
        right: 0,
        display: 'flex',
        justifyContent: 'center',
        zIndex: 70,
        pointerEvents: 'none',
        opacity: op,
        transform: `translateY(${(1 - inP) * -10}px)`,
      }}
    >
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.84)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(255,255,255,0.14)',
          color: '#F8FAFC',
          fontFamily: DEMO_THEME.fontSans,
          fontSize: 17,
          fontWeight: 500,
          padding: '8px 22px',
          borderRadius: 999,
          boxShadow: '0 10px 30px rgba(2,6,23,0.28)',
        }}
      >
        {active.text}
      </div>
    </div>
  );
};

const AnimatedBackdrop: React.FC<{ dark?: boolean }> = ({ dark = false }) => {
  const frame = useCurrentFrame();
  const driftX = Math.sin(frame * 0.015) * 45;
  const driftY = Math.cos(frame * 0.012) * 35;

  return (
    <AbsoluteFill
      style={{
        background: dark
          ? 'radial-gradient(circle at 20% 20%, #0F2942 0%, #060B14 55%, #030712 100%)'
          : 'linear-gradient(135deg, #DCE8F5 0%, #EDF3F9 45%, #D7ECEB 100%)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: 780,
          height: 780,
          borderRadius: '50%',
          background: dark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(56, 189, 248, 0.25)',
          filter: 'blur(110px)',
          left: 120 + driftX,
          top: -180 + driftY,
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 720,
          height: 720,
          borderRadius: '50%',
          background: dark ? 'rgba(16, 185, 129, 0.12)' : 'rgba(16, 185, 129, 0.18)',
          filter: 'blur(120px)',
          right: 80 - driftX,
          bottom: -200 - driftY,
        }}
      />
    </AbsoluteFill>
  );
};

/* ============================================================================
 * ACT 1 (0 - 120 frames / 0 - 4s): KINETIC HOOK + HERO BROWSER REVEAL
 * ============================================================================ */
const ActHook: React.FC<AirCareDemoProps> = ({ siteUrl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardRise = tween(frame, { start: 34, duration: 28, ease: 'power3Out' });
  const cardScale = 0.86 + 0.14 * cardRise;
  const badgePop = springPop(frame, fps, 6);
  const shake = decayShake(frame, 18, 5);
  const exitWhip = tween(frame, { start: 106, duration: 14, from: 0, to: -1920, ease: 'power3InOut' });

  return (
    <AbsoluteFill style={{ transform: `translateX(${exitWhip + shake.x}px) translateY(${shake.y}px)` }}>
      <AnimatedBackdrop dark />

      {/* Top Kinetic Eyebrow */}
      <div
        style={{
          position: 'absolute',
          top: 76,
          left: 0,
          right: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 16,
          zIndex: 20,
        }}
      >
        <div
          style={{
            transform: `scale(${badgePop})`,
            padding: '8px 20px',
            borderRadius: 999,
            background: 'rgba(56, 189, 248, 0.15)',
            border: '1px solid rgba(56, 189, 248, 0.45)',
            color: '#7DD3FC',
            fontFamily: DEMO_THEME.fontMono,
            fontSize: 15,
            fontWeight: 600,
            letterSpacing: '0.08em',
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
            fontSize: 76,
            fontWeight: 600,
            color: '#F8FAFC',
            letterSpacing: '-0.03em',
            textAlign: 'center',
          }}
        />
      </div>

      {/* Hero Browser Frame Rising Into View */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 265,
          transform: `translateX(-50%) translateY(${(1 - cardRise) * 140}px) scale(${cardScale * 0.78})`,
          transformOrigin: 'top center',
          opacity: cardRise,
        }}
      >
        <BrowserFrame url={`https://${siteUrl}`} width={FRAME_W} height={FRAME_H} badge="LIVE TELEMETRY">
          <Img
            src={staticFile('assets/shots/01-hero.png')}
            style={{ width: FRAME_W, height: FRAME_H, objectFit: 'cover' }}
          />
        </BrowserFrame>
      </div>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * ACT 2 (120 - 450 frames / 4 - 15s): FULL-SITE EASED VERTICAL SCROLL TOUR
 * ============================================================================ */
const ActScrollTour: React.FC<AirCareDemoProps> = ({ siteUrl }) => {
  const frame = useCurrentFrame();

  const enterX = tween(frame, { start: 0, duration: 14, from: 1920, to: 0, ease: 'power3Out' });
  const exitWhip = tween(frame, { start: 316, duration: 14, from: 0, to: -1920, ease: 'power3InOut' });

  // Full landing PNG is 2560x8670 -> at width 1440, height is 4877px. Viewport is 900px -> max scroll = 3977px.
  const maxScroll = 3977;
  const scrollY = interpolate(
    frame,
    [16, 85, 115, 185, 215, 285, 314],
    [0, maxScroll * 0.34, maxScroll * 0.34, maxScroll * 0.68, maxScroll * 0.68, maxScroll, maxScroll],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: eases.power2InOut,
    }
  );

  return (
    <AbsoluteFill style={{ transform: `translateX(${enterX + exitWhip}px)` }}>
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

      <LowerThirdCallout tag="01 · HERO & ORCHESTRATION" title="Live Atmospheric Telemetry" startFrame={14} endFrame={105} />
      <LowerThirdCallout tag="02 · DUAL SCALES" title="Indian CPCB & US EPA Sub-Indices" startFrame={108} endFrame={205} />
      <LowerThirdCallout tag="03 · WORKFLOW" title="HEPA Sizing, Routines & Transit" startFrame={208} endFrame={315} />
    </AbsoluteFill>
  );
};

/* ============================================================================
 * ACT 3 (450 - 1350 frames / 15 - 45s): FULL LOGGED-IN DEMO WALKTHROUGH
 * ============================================================================ */
const ActLoginStep: React.FC<AirCareDemoProps> = ({ siteUrl }) => {
  const frame = useCurrentFrame(); // 0..150
  const enterX = tween(frame, { start: 0, duration: 14, from: 1920, to: 0, ease: 'power3Out' });
  const zoomOut = tween(frame, { start: 136, duration: 14, from: 1, to: 1.12, ease: 'power2In' });
  const fadeOut = tween(frame, { start: 136, duration: 14, from: 1, to: 0, ease: 'power2In' });

  const target = { x: Math.round(989 * SHOT_SCALE), y: Math.round(402 * SHOT_SCALE) };

  return (
    <AbsoluteFill style={{ transform: `translateX(${enterX}px) scale(${zoomOut})`, opacity: fadeOut }}>
      <AnimatedBackdrop />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 12, transform: 'scale(0.95)' }}>
        <BrowserFrame url={`https://${siteUrl}/login`} width={FRAME_W} height={FRAME_H} badge="5 ROLES">
          <ZoomToRegion target={{ x: target.x - 140, y: target.y }} scale={1.58} inStart={58} inDur={26} outStart={124} outDur={14}>
            <Img src={staticFile('assets/shots/03-login.png')} style={{ width: FRAME_W, height: FRAME_H }} />
            <Spotlight rect={{ x: 966, y: 380, w: 304, h: 126 }} startFrame={56} endFrame={126} />
            <Cursor from={{ x: 480, y: 700 }} to={target} startFrame={16} dur={30} clickAt={52} fadeOutAt={68} />
          </ZoomToRegion>
        </BrowserFrame>
      </div>
      <LowerThirdCallout tag="AUTH & ROLES" title="1-Click Login: Admin, Demo Admin & 3 User Roles" startFrame={12} endFrame={140} />
    </AbsoluteFill>
  );
};

const ActDashboardStep: React.FC<AirCareDemoProps> = ({ siteUrl, observedAqi }) => {
  const frame = useCurrentFrame(); // 0..180
  const enterScale = tween(frame, { start: 0, duration: 14, from: 0.9, to: 1, ease: 'power3Out' });
  const enterOp = tween(frame, { start: 0, duration: 12, from: 0, to: 1, ease: 'power2Out' });
  const exitWhip = tween(frame, { start: 166, duration: 14, from: 0, to: -1920, ease: 'power3InOut' });

  const gpsTarget = { x: Math.round(543 * SHOT_SCALE), y: Math.round(90 * SHOT_SCALE) };
  const zoomTarget = { x: 560, y: 440 };

  return (
    <AbsoluteFill style={{ transform: `translateX(${exitWhip}px) scale(${enterScale})`, opacity: enterOp }}>
      <AnimatedBackdrop />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 12, transform: 'scale(0.95)' }}>
        <BrowserFrame url={`https://${siteUrl}/dashboard`} width={FRAME_W} height={FRAME_H} badge={`CPCB ${observedAqi}`}>
          <ZoomToRegion target={zoomTarget} scale={1.48} inStart={50} inDur={26} outStart={144} outDur={18}>
            <Img src={staticFile('assets/shots/04-dashboard.png')} style={{ width: FRAME_W, height: FRAME_H }} />
            <Spotlight rect={{ x: 328, y: 215, w: 465, h: 525 }} startFrame={48} endFrame={148} />
            <Cursor from={{ x: 820, y: 300 }} to={gpsTarget} startFrame={10} dur={20} clickAt={32} fadeOutAt={46} />
          </ZoomToRegion>
        </BrowserFrame>
      </div>
      <LowerThirdCallout tag="LIVE GPS" title={`Auto-Locked Location · CPCB AQI ${observedAqi}`} startFrame={12} endFrame={168} />
    </AbsoluteFill>
  );
};

const ActAssistantStep: React.FC<AirCareDemoProps> = ({ siteUrl }) => {
  const frame = useCurrentFrame(); // 0..210
  const enterX = tween(frame, { start: 0, duration: 14, from: 1920, to: 0, ease: 'power3Out' });
  const exitX = tween(frame, { start: 196, duration: 14, from: 0, to: -1920, ease: 'power3InOut' });

  const clickAt = 46;
  const isAfter = frame >= clickAt;
  const target = { x: Math.round(406 * SHOT_SCALE), y: Math.round(311 * SHOT_SCALE) };

  return (
    <AbsoluteFill style={{ transform: `translateX(${enterX + exitX}px)` }}>
      <AnimatedBackdrop />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 12, transform: 'scale(0.95)' }}>
        <BrowserFrame url={`https://${siteUrl}/assistant`} width={FRAME_W} height={FRAME_H} badge="GEMINI 2.5">
          <ZoomToRegion target={{ x: 700, y: 635 }} scale={1.42} inStart={68} inDur={28} outStart={176} outDur={18}>
            <Img
              src={staticFile(isAfter ? 'assets/shots/06-assistant-after.png' : 'assets/shots/05-assistant-before.png')}
              style={{ width: FRAME_W, height: FRAME_H }}
            />
            {isAfter && (
              <Spotlight rect={{ x: 348, y: 438, w: 710, h: 435 }} startFrame={66} endFrame={178} />
            )}
            <Cursor from={{ x: 640, y: 620 }} to={target} startFrame={14} dur={26} clickAt={clickAt} fadeOutAt={62} />
          </ZoomToRegion>
        </BrowserFrame>
      </div>
      <LowerThirdCallout tag="ASK AI" title="Real-Time Gemini Advice & Actionable Suggestions" startFrame={14} endFrame={196} />
    </AbsoluteFill>
  );
};

const ActIndoorImpactStep: React.FC<AirCareDemoProps> = ({ siteUrl }) => {
  const frame = useCurrentFrame(); // 0..180
  const enterX = tween(frame, { start: 0, duration: 14, from: 1920, to: 0, ease: 'power3Out' });
  const exitX = tween(frame, { start: 166, duration: 14, from: 0, to: -1920, ease: 'power3InOut' });

  const slideProgress = tween(frame, { start: 82, duration: 16, ease: 'power3InOut' });

  return (
    <AbsoluteFill style={{ transform: `translateX(${enterX + exitX}px)` }}>
      <AnimatedBackdrop />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 12, transform: 'scale(0.95)' }}>
        <BrowserFrame
          url={`https://${siteUrl}${slideProgress < 0.5 ? '/indoor-air' : '/impact'}`}
          width={FRAME_W}
          height={FRAME_H}
          badge={slideProgress < 0.5 ? 'HEPA CADR' : 'CO2 + SAFETY'}
        >
          <div style={{ position: 'relative', width: FRAME_W, height: FRAME_H, overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0, transform: `translateX(${-slideProgress * FRAME_W}px)` }}>
              <ZoomToRegion target={{ x: 650, y: 495 }} scale={1.24} inStart={22} inDur={24} outStart={72} outDur={12}>
                <Img src={staticFile('assets/shots/08-indoor-air.png')} style={{ width: FRAME_W, height: FRAME_H }} />
                <Spotlight rect={{ x: 342, y: 185, w: 622, h: 645 }} startFrame={22} endFrame={74} />
                <Cursor from={{ x: 960, y: 400 }} to={{ x: 495, y: 720 }} startFrame={12} dur={20} clickAt={36} fadeOutAt={54} />
              </ZoomToRegion>
            </div>
            <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(1 - slideProgress) * FRAME_W}px)` }}>
              <ZoomToRegion target={{ x: 860, y: 440 }} scale={1.22} inStart={102} inDur={24} outStart={154} outDur={14}>
                <Img src={staticFile('assets/shots/09-impact.png')} style={{ width: FRAME_W, height: FRAME_H }} />
                <Spotlight rect={{ x: 342, y: 205, w: 1045, h: 525 }} startFrame={102} endFrame={156} />
              </ZoomToRegion>
            </div>
          </div>
        </BrowserFrame>
      </div>
      <LowerThirdCallout tag="INDOOR HEPA" title="Room-Sized CADR & Budget Protection" startFrame={10} endFrame={84} />
      <LowerThirdCallout tag="SAFE TRANSIT" title="Smog Safety Lock + CO2 Savings Tracker" startFrame={92} endFrame={170} />
    </AbsoluteFill>
  );
};

const ActMapAdminStep: React.FC<AirCareDemoProps> = ({ siteUrl, connectorsCount }) => {
  const frame = useCurrentFrame(); // 0..180
  const enterX = tween(frame, { start: 0, duration: 14, from: 1920, to: 0, ease: 'power3Out' });
  const exitScale = tween(frame, { start: 166, duration: 14, from: 1, to: 1.1, ease: 'power2In' });
  const exitOp = tween(frame, { start: 166, duration: 14, from: 1, to: 0, ease: 'power2In' });

  const slideToAdmin = tween(frame, { start: 78, duration: 16, ease: 'power3InOut' });
  const mapTarget = { x: 433, y: 270 };

  return (
    <AbsoluteFill style={{ transform: `translateX(${enterX}px) scale(${exitScale})`, opacity: exitOp }}>
      <AnimatedBackdrop />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 12, transform: 'scale(0.95)' }}>
        <BrowserFrame
          url={`https://${siteUrl}${slideToAdmin < 0.5 ? '/map' : '/admin'}`}
          width={FRAME_W}
          height={FRAME_H}
          badge={slideToAdmin < 0.5 ? 'WAQI + OPENAQ' : 'DEMO ADMIN'}
        >
          <div style={{ position: 'relative', width: FRAME_W, height: FRAME_H, overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0, transform: `translateX(${-slideToAdmin * FRAME_W}px)` }}>
              <ZoomToRegion target={{ x: 880, y: 550 }} scale={1.24} inStart={38} inDur={22} outStart={70} outDur={10}>
                <Img src={staticFile('assets/shots/10-map.png')} style={{ width: FRAME_W, height: FRAME_H }} />
                <Spotlight rect={{ x: 1055, y: 400, w: 335, h: 465 }} startFrame={38} endFrame={72} />
                <Cursor from={{ x: 760, y: 540 }} to={mapTarget} startFrame={10} dur={20} clickAt={32} fadeOutAt={48} />
              </ZoomToRegion>
            </div>
            <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(1 - slideToAdmin) * FRAME_W}px)` }}>
              <ZoomToRegion target={{ x: 860, y: 325 }} scale={1.32} inStart={96} inDur={24}>
                <Img src={staticFile('assets/shots/11-admin-demo.png')} style={{ width: FRAME_W, height: FRAME_H }} />
                <Spotlight rect={{ x: 338, y: 175, w: 1054, h: 350 }} startFrame={98} endFrame={164} />
              </ZoomToRegion>
            </div>
          </div>
        </BrowserFrame>
      </div>
      <LowerThirdCallout tag="STATION MAP" title="Live WAQI & OpenAQ Ground Monitors" startFrame={10} endFrame={78} />
      <LowerThirdCallout
        tag="DEMO ADMIN"
        title={`View-Only Governance · ${connectorsCount}/${connectorsCount} Connectors Healthy`}
        startFrame={88}
        endFrame={168}
      />
    </AbsoluteFill>
  );
};

/* ============================================================================
 * ACT 4 (1350 - 1650 frames / 45 - 55s): INVERTED HIGH-CONTRAST IMPACT BEAT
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

  const shake = decayShake(frame, 18, 7);
  const exitOp = tween(frame, { start: 284, duration: 16, from: 1, to: 0, ease: 'power2In' });

  const stats = [
    {
      value: Math.round(tween(frame, { start: 18, duration: 36, from: 0, to: connectorsCount, ease: 'expoOut' })),
      suffix: `/${connectorsCount}`,
      label: 'Live Data Connectors',
      sub: 'Open-Meteo, WAQI, OpenAQ, WeatherAPI, Gemini',
      color: '#38BDF8',
    },
    {
      value: Math.round(tween(frame, { start: 26, duration: 40, from: 0, to: observedAqi, ease: 'expoOut' })),
      suffix: ' AQI',
      label: 'Real-Time CPCB Telemetry',
      sub: `Observed ${observedPm25} µg/m³ PM2.5 via Auto GPS`,
      color: '#34D399',
    },
    {
      value: Math.round(tween(frame, { start: 34, duration: 32, from: 0, to: rolesCount, ease: 'expoOut' })),
      suffix: ' Roles',
      label: 'Role-Based Access Control',
      sub: 'Admin, Demo Admin (View-Only), Mod, Resident, Commuter',
      color: '#FBBF24',
    },
    {
      value: Math.round(tween(frame, { start: 42, duration: 36, from: 0, to: routesCount, ease: 'expoOut' })),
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
          gap: 54,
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
              fontSize: 66,
              fontWeight: 600,
              color: '#FFFFFF',
              letterSpacing: '-0.025em',
            }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 28 }}>
          {stats.map((st, idx) => {
            const pop = springPop(frame, fps, 16 + idx * 8);
            return (
              <div
                key={st.label}
                style={{
                  transform: `scale(${0.92 + 0.08 * pop})`,
                  opacity: pop,
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  borderRadius: 28,
                  padding: '34px 38px',
                  backdropFilter: 'blur(20px)',
                }}
              >
                <div
                  style={{
                    fontFamily: DEMO_THEME.fontDisplay,
                    fontSize: 68,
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
 * ACT 5 (1650 - 1800 frames / 55 - 60s): END CARD CTA (HOLDS ON FINAL FRAME)
 * ============================================================================ */
const ActEndCard: React.FC<AirCareDemoProps> = ({ projectName, siteUrl, githubUrl }) => {
  const frame = useCurrentFrame(); // 0..150
  const { fps } = useVideoConfig();

  const emblemPop = springPop(frame, fps, 6);
  const ctaPop = springPop(frame, fps, 36);
  const pulse = 1 + Math.sin(Math.max(0, frame - 60) * 0.08) * 0.018;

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
        {/* Orbital Brand Emblem */}
        <div
          style={{
            transform: `scale(${emblemPop})`,
            width: 104,
            height: 104,
            borderRadius: '50%',
            border: '2px dashed rgba(56, 189, 248, 0.7)',
            background: 'rgba(56, 189, 248, 0.14)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 60px rgba(56, 189, 248, 0.3)',
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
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
            fontSize: 88,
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
            fontSize: 38,
            fontWeight: 500,
            color: '#CBD5E1',
            textAlign: 'center',
          }}
        />

        <div
          style={{
            marginTop: 18,
            transform: `scale(${ctaPop * pulse})`,
            opacity: ctaPop,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 18,
          }}
        >
          <div
            style={{
              padding: '16px 34px',
              borderRadius: 999,
              background: '#FFFFFF',
              color: '#0F172A',
              fontFamily: DEMO_THEME.fontMono,
              fontSize: 22,
              fontWeight: 700,
              boxShadow: '0 20px 60px rgba(56, 189, 248, 0.25)',
            }}
          >
            https://{siteUrl}
          </div>
          <div
            style={{
              padding: '16px 30px',
              borderRadius: 999,
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.2)',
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
 * MAIN COMPOSITION (1800 FRAMES = 60.0 SECONDS @ 30 FPS)
 * ============================================================================ */
export const AirCareDemo: React.FC<AirCareDemoProps> = (props) => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#070E1A' }}>
      {/* Act 1: 0 - 4s */}
      <Sequence from={0} durationInFrames={120}>
        <ActHook {...props} />
      </Sequence>

      {/* Act 2: 4 - 15s */}
      <Sequence from={120} durationInFrames={330}>
        <ActScrollTour {...props} />
      </Sequence>

      {/* Act 3: 15 - 45s (5 demo beats) */}
      <Sequence from={450} durationInFrames={150}>
        <ActLoginStep {...props} />
      </Sequence>
      <Sequence from={600} durationInFrames={180}>
        <ActDashboardStep {...props} />
      </Sequence>
      <Sequence from={780} durationInFrames={210}>
        <ActAssistantStep {...props} />
      </Sequence>
      <Sequence from={990} durationInFrames={180}>
        <ActIndoorImpactStep {...props} />
      </Sequence>
      <Sequence from={1170} durationInFrames={180}>
        <ActMapAdminStep {...props} />
      </Sequence>

      {/* Act 4: 45 - 55s */}
      <Sequence from={1350} durationInFrames={300}>
        <ActResultsBeat {...props} />
      </Sequence>

      {/* Act 5: 55 - 60s */}
      <Sequence from={1650} durationInFrames={150}>
        <ActEndCard {...props} />
      </Sequence>

      {/* Global Title-Safe Captions */}
      <CaptionPill observedAqi={props.observedAqi} />

      {/* Subtle Ambient Bed + Frame-Locked Synced SFX Track */}
      <Audio src={staticFile('assets/sfx/pad.wav')} volume={0.14} />
      <Sequence from={18} durationInFrames={20}>
        <Audio src={staticFile('assets/sfx/impact.wav')} volume={0.55} />
      </Sequence>
      <Sequence from={108} durationInFrames={18}>
        <Audio src={staticFile('assets/sfx/whoosh.wav')} volume={0.45} />
      </Sequence>
      <Sequence from={228} durationInFrames={10}>
        <Audio src={staticFile('assets/sfx/pop.wav')} volume={0.35} />
      </Sequence>
      <Sequence from={328} durationInFrames={10}>
        <Audio src={staticFile('assets/sfx/pop.wav')} volume={0.35} />
      </Sequence>
      <Sequence from={438} durationInFrames={18}>
        <Audio src={staticFile('assets/sfx/whoosh.wav')} volume={0.45} />
      </Sequence>
      <Sequence from={502} durationInFrames={10}>
        <Audio src={staticFile('assets/sfx/click.wav')} volume={0.65} />
      </Sequence>
      <Sequence from={596} durationInFrames={18}>
        <Audio src={staticFile('assets/sfx/whoosh.wav')} volume={0.42} />
      </Sequence>
      <Sequence from={632} durationInFrames={10}>
        <Audio src={staticFile('assets/sfx/click.wav')} volume={0.62} />
      </Sequence>
      <Sequence from={768} durationInFrames={18}>
        <Audio src={staticFile('assets/sfx/whoosh.wav')} volume={0.42} />
      </Sequence>
      <Sequence from={826} durationInFrames={10}>
        <Audio src={staticFile('assets/sfx/click.wav')} volume={0.65} />
      </Sequence>
      <Sequence from={840} durationInFrames={10}>
        <Audio src={staticFile('assets/sfx/pop.wav')} volume={0.45} />
      </Sequence>
      <Sequence from={978} durationInFrames={18}>
        <Audio src={staticFile('assets/sfx/whoosh.wav')} volume={0.42} />
      </Sequence>
      <Sequence from={1026} durationInFrames={10}>
        <Audio src={staticFile('assets/sfx/click.wav')} volume={0.62} />
      </Sequence>
      <Sequence from={1075} durationInFrames={18}>
        <Audio src={staticFile('assets/sfx/whoosh.wav')} volume={0.38} />
      </Sequence>
      <Sequence from={1158} durationInFrames={18}>
        <Audio src={staticFile('assets/sfx/whoosh.wav')} volume={0.42} />
      </Sequence>
      <Sequence from={1202} durationInFrames={10}>
        <Audio src={staticFile('assets/sfx/click.wav')} volume={0.65} />
      </Sequence>
      <Sequence from={1368} durationInFrames={20}>
        <Audio src={staticFile('assets/sfx/impact.wav')} volume={0.6} />
      </Sequence>
      <Sequence from={1658} durationInFrames={35}>
        <Audio src={staticFile('assets/sfx/chime.wav')} volume={0.55} />
      </Sequence>
    </AbsoluteFill>
  );
};
