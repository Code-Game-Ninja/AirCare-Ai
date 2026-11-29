'use client';

import React, { useState, useRef } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'motion/react';
import {
  Wind,
  AlertCircle,
  Flame,
  Droplets,
  Wrench,
  ShieldCheck,
  Sparkles,
  ArrowDown,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { RoomHepaPlannerCard } from '@/components/indoor/RoomHepaPlannerCard';
import { useAirCare } from '@/components/layout/AirCareProvider';
import { calculateRoomHepaRequirements } from '@/lib/calculations/emissions';
import {
  AnimatedNumber,
  PixelCard,
  PixelSection,
} from '@/components/ui/PixelAnimations';

const BUDGET_TIERS = {
  low: {
    label: 'Low-Cost Practical Solutions (₹500 – ₹3,500)',
    tagline: 'Source control, weatherstripping, wet mopping, and DIY box-fan filtration',
    items: [
      {
        title: 'EPDM Foam Window & Door Sweep Weatherstripping',
        cost: '₹450 – ₹900 per room',
        howItHelps:
          'Seals 2–4 mm perimeter gaps around sliding aluminum/wood windows and balcony doors, cutting passive outdoor PM2.5 infiltration by 35–45%.',
      },
      {
        title: 'Kitchen Exhaust Fan + Closed Bedroom Doors During Cooking',
        cost: '₹0 – ₹1,400',
        howItHelps:
          'Running the kitchen exhaust fan BEFORE heating oil or frying (tadka) vents ultrafine cooking aerosols directly outside instead of letting PM2.5 diffuse into bedrooms.',
      },
      {
        title: 'Microfiber Wet Mopping (Eliminate Dry Broom Sweeping)',
        cost: '₹350',
        howItHelps:
          'Dry sweeping resuspends settled floor dust back into breathing-zone PM10/PM2.5. Wet mopping captures settled particulates without aerosolization.',
      },
      {
        title: 'Corsi-Rosenthal / Single Box-Fan + MERV-13 / H11 Pleated Filter',
        cost: '₹2,200 – ₹3,200',
        howItHelps:
          'Attaching a shroud-sealed 20-inch MERV-13 or HEPA panel to a high-airflow box fan delivers 220–300 m³/h effective CADR at a fraction of commercial purifier cost.',
      },
    ],
  },
  medium: {
    label: 'Medium-Cost Standard Household Protection (₹7,500 – ₹18,000)',
    tagline: 'Dedicated True HEPA H13 bedroom purifiers and laser PM2.5 monitoring',
    items: [
      {
        title: 'True HEPA H13 Room Air Purifier (300–400 m³/h CADR)',
        cost: '₹8,500 – ₹14,500',
        howItHelps:
          'Captures 99.95% of particles down to 0.3 µm and achieves 5–6 Air Changes per Hour (ACH) in a standard 220–280 sq ft bedroom.',
      },
      {
        title: 'Standalone Laser Scattering PM2.5 + CO2 Table Monitor',
        cost: '₹3,500 – ₹5,500',
        howItHelps:
          'Verifies whether your room PM2.5 is actually below 25 µg/m³ and alerts you when indoor CO2 exceeds 1,000 ppm so you know when to ventilate.',
      },
      {
        title: 'Granular Activated Carbon Pellet Stage (VOC & Smoke Scrubbing)',
        cost: 'Included or ₹1,800 filter',
        howItHelps:
          'Adsorbs NO2, SO2, and winter biomass/garbage burning odors that pass through particulate-only HEPA media.',
      },
    ],
  },
  advanced: {
    label: 'Advanced Whole-Home Positive Pressure & ERV Systems (₹25,000+)',
    tagline: 'Fresh filtered outdoor air intake without CO2 buildup',
    items: [
      {
        title: 'Wall-Mounted Filtered Fresh Air Ventilator / ERV (Positive Pressure)',
        cost: '₹24,000 – ₹48,000',
        howItHelps:
          'Draws outdoor air through a multi-stage F7 + H13 HEPA stack, slightly pressurizing the apartment so polluted outdoor air cannot leak in through window cracks while keeping indoor CO2 below 700 ppm all night.',
      },
      {
        title: 'Multi-Room High-CADR H13/H14 Fleet (Living + Master + Kids Room)',
        cost: '₹32,000 – ₹55,000',
        howItHelps:
          'Independent sizing per room volume rather than relying on a single hallway unit (air purifiers cannot effectively clean around doorway corners).',
      },
      {
        title: 'Ultrasonic / Evaporative Humidity Control (40% – 55% RH)',
        cost: '₹4,500 – ₹9,000',
        howItHelps:
          'Maintains nasal mucosal barrier hydration during dry winter smog months and accelerates droplet settling.',
      },
    ],
  },
};

export default function IndoorAirPage() {
  const { profile, snapshot, activeCity } = useAirCare();
  const [areaSqFt, setAreaSqFt] = useState<number>(profile?.roomAreaSqFt || 260);
  const [ceilingFt, setCeilingFt] = useState<number>(9.5);
  const [budgetTab, setBudgetTab] = useState<'low' | 'medium' | 'advanced'>(
    profile?.budgetTier || 'medium'
  );

  // Scroll-triggered fade-in animation for the 'Indoor Air Quality & HEPA' calculator section
  // using Framer Motion's useScroll hook so it only appears once the user reaches the middle of the page
  const calculatorSectionRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: calculatorSectionRef,
    offset: ['start 0.78', 'start 0.42'],
  });

  const smoothCalcProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 36,
    mass: 0.75,
    restDelta: 0.001,
  });

  const calculatorOpacity = useTransform(smoothCalcProgress, [0, 0.25, 1], [0, 0.08, 1]);
  const calculatorY = useTransform(smoothCalcProgress, [0, 1], [48, 0]);
  const calculatorScale = useTransform(smoothCalcProgress, [0, 1], [0.965, 1]);

  const outdoorPm25 = snapshot?.pollutants.pm25 ?? 168;
  const unsealedIndoorPm25 = Math.round(outdoorPm25 * 0.64);
  const hepaProtectedPm25 = Math.max(8, Math.round(outdoorPm25 * 0.07));

  const hepaSpec = calculateRoomHepaRequirements({
    areaSqFt,
    ceilingHeightFt: ceilingFt,
    outdoorPm25,
  });

  const lowestHour = snapshot?.hourly
    ? [...snapshot.hourly].sort((a, b) => a.indianAqi - b.indianAqi)[0]
    : null;

  const scrollToCalculator = () => {
    calculatorSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <AppShell
      title="Indoor Air Guide"
      subtitle="Room CADR sizing, safe ventilation windows, and budget-tier solutions."
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="space-y-8"
      >
        {/* ====================================================================
            SECTION 1 (ABOVE THE FOLD): INDOOR INFILTRATION TELEMETRY & VENTILATION
            ==================================================================== */}
        <PixelSection as="div" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Atmospheric Sky Portal — Outdoor vs. Indoor PM2.5 Comparison */}
          <PixelCard className="lg:col-span-7 rounded-3xl sky-portal-gradient p-6 sm:p-8 text-white flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-white/90 font-mono mb-4">
                <span>INDOOR INFILTRATION MODEL · {snapshot?.location.city || activeCity}</span>
                <span>WHO 24H TARGET: 15 µg/m³</span>
              </div>

              <h2
                className="text-2xl sm:text-3xl font-normal text-white tracking-tight mb-3"
                style={{ fontFamily: 'var(--font-display), sans-serif' }}
              >
                Unsealed apartments absorb 60–70% of outdoor winter smog within 90 minutes.
              </h2>
              <p className="text-xs sm:text-sm text-white/90 leading-relaxed mb-6">
                Weatherstripping + True HEPA H13 filtration cuts indoor PM2.5 exposure by over 90%.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="rounded-2xl glass-pill p-4">
                  <div className="text-[11px] text-white/85">Ambient Outdoor PM2.5</div>
                  <div
                    className="text-2xl font-semibold font-mono tabular-nums mt-1"
                  >
                    <AnimatedNumber value={outdoorPm25} decimals={1} />{' '}
                    <span className="text-xs font-normal">µg/m³</span>
                  </div>
                  <div className="text-[11px] text-white/80 mt-1">Current city baseline</div>
                </div>

                <div className="rounded-2xl glass-pill p-4">
                  <div className="text-[11px] text-white/85">Unfiltered Room (Est.)</div>
                  <div className="text-2xl font-semibold font-mono tabular-nums mt-1">
                    <AnimatedNumber value={unsealedIndoorPm25} decimals={0} />{' '}
                    <span className="text-xs font-normal">µg/m³</span>
                  </div>
                  <div className="text-[11px] text-white/80 mt-1">~0.64 infiltration factor</div>
                </div>

                <div className="rounded-2xl bg-slate-950/85 border border-white/25 p-4">
                  <div className="text-[11px] text-sky-300 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>True HEPA H13 (5+ ACH)</span>
                  </div>
                  <div className="text-2xl font-semibold font-mono tabular-nums mt-1 text-white">
                    <AnimatedNumber value={hepaProtectedPm25} decimals={0} />{' '}
                    <span className="text-xs font-normal text-slate-300">µg/m³</span>
                  </div>
                  <div className="text-[11px] text-emerald-300 mt-1">Safe clean-air sanctuary</div>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/25 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-white/90">
                Scroll down to the middle of the page to size your room&apos;s exact HEPA CADR
              </span>
              <button
                type="button"
                onClick={scrollToCalculator}
                className="px-4 py-2 rounded-full bg-white text-slate-950 text-xs font-semibold inline-flex items-center gap-2 shadow-xs hover:bg-slate-100"
              >
                <span>Jump to HEPA Calculator</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </PixelCard>

          {/* Right: Controlled Ventilation Window & Houseplant Scientific Note */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <PixelCard className="bg-white border border-slate-200/80 rounded-3xl p-6 flex-1">
              <div className="text-xs font-semibold text-sky-700 mb-1 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Today’s Controlled Ventilation Timing</span>
              </div>
              <div
                className="text-lg font-semibold text-slate-900 mb-2"
                style={{ fontFamily: 'var(--font-display), sans-serif' }}
              >
                Best Window: {lowestHour?.hourLabel || '02:00 PM'} – 04:00 PM
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Keeping a bedroom sealed overnight causes exhaled CO2 to climb above 1,500–2,200
                ppm, causing morning headaches and cognitive fatigue. Open an interior or
                courtyard-facing window for{' '}
                <strong>30 minutes around {lowestHour?.hourLabel || '02:00 PM'}</strong> (when
                outdoor AQI reaches its diurnal low of ~{lowestHour?.indianAqi || 175}), then
                re-seal and run your HEPA purifier on turbo speed for 25 minutes.
              </p>
            </PixelCard>

            <PixelCard delay={0.05} className="bg-amber-50/75 border border-amber-200/90 rounded-3xl p-6">
              <div className="flex items-center gap-2 text-amber-950 font-semibold text-sm mb-2">
                <AlertCircle className="w-4 h-4 text-amber-800 shrink-0" />
                <span>Why Houseplants Cannot Replace Air Filtration</span>
              </div>
              <p className="text-xs text-amber-950/90 leading-relaxed">
                {hepaSpec.houseplantDisclaimer} While indoor plants offer psychological comfort,
                rely strictly on sealed windows and True HEPA mechanical filtration during winter
                smog.
              </p>
            </PixelCard>
          </div>
        </PixelSection>

        {/* ====================================================================
            SECTION 2: FOUR PILLAR INDOOR SANCTUARY PROTOCOL
            ==================================================================== */}
        <PixelSection delay={0.08} as="div" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <PixelCard className="bg-white border border-slate-200/80 rounded-3xl p-5">
            <div className="flex items-center gap-2 font-semibold text-sm text-slate-900 mb-2">
              <Flame className="w-4 h-4 text-sky-600" />
              <span>Cooking Pollution Control</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Pan-frying, deep-frying, and gas burners generate intense ultrafine PM2.5 and NO2.
              Turn on your ducted kitchen chimney or window exhaust fan 2 minutes before ignition
              and keep it running 15 minutes after cooking.
            </p>
          </PixelCard>

          <PixelCard delay={0.05} className="bg-white border border-slate-200/80 rounded-3xl p-5">
            <div className="flex items-center gap-2 font-semibold text-sm text-slate-900 mb-2">
              <Wind className="w-4 h-4 text-sky-600" />
              <span>Indoor Smoke Elimination</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              A single incense stick (agarbatti), mosquito coil, or candle in a closed apartment
              produces more PM2.5 than a busy roadway intersection. Switch to liquid electric
              mosquito vaporizers or essential-oil diffusers during winter.
            </p>
          </PixelCard>

          <PixelCard delay={0.1} className="bg-white border border-slate-200/80 rounded-3xl p-5">
            <div className="flex items-center gap-2 font-semibold text-sm text-slate-900 mb-2">
              <Droplets className="w-4 h-4 text-sky-600" />
              <span>Humidity Management (40–55%)</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Maintain relative humidity between 40% and 55%. Below 35% dries out protective nasal
              cilia; above 65% promotes dust mites and mold spores. Use distilled/RO water in
              ultrasonic humidifiers near laser AQI sensors.
            </p>
          </PixelCard>

          <PixelCard delay={0.15} className="bg-white border border-slate-200/80 rounded-3xl p-5">
            <div className="flex items-center gap-2 font-semibold text-sm text-slate-900 mb-2">
              <Wrench className="w-4 h-4 text-sky-600" />
              <span>Purifier Maintenance Protocol</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Vacuum the outer coarse mesh pre-filter every 10–14 days during peak winter smog.
              Never wash a True HEPA H13 pleated filter with water—water destroys the electrostatic
              microfiber matrix.
            </p>
          </PixelCard>
        </PixelSection>

        {/* ====================================================================
            SECTION 3 (MIDDLE OF THE PAGE): SCROLL-TRIGGERED 'INDOOR AIR QUALITY & HEPA'
            CALCULATOR SECTION USING FRAMER MOTION'S useScroll HOOK
            ==================================================================== */}
        <motion.section
          ref={calculatorSectionRef}
          aria-label="Indoor Air Quality & HEPA Calculator"
          style={{
            opacity: calculatorOpacity,
            y: calculatorY,
            scale: calculatorScale,
          }}
          className="will-change-[transform,opacity] transform-gpu pt-4"
        >
          <div className="pixel-glass-card rounded-3xl border border-white/85 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="text-xs font-semibold text-sky-700 uppercase tracking-wider font-mono">
                Indoor Air Quality &amp; HEPA · ASHRAE / AHAM Sizing Engine
              </div>
              <span className="text-xs font-mono text-slate-500">
                Outdoor Baseline: {outdoorPm25} µg/m³ PM2.5
              </span>
            </div>

            <h2
              className="text-xl sm:text-2xl font-normal text-slate-950 mb-6"
              style={{ fontFamily: 'var(--font-display), sans-serif' }}
            >
              Indoor Air Quality &amp; HEPA Room CADR Calculator
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
              <div className="bg-white/75 rounded-2xl p-4 border border-slate-200/70">
                <label
                  htmlFor="room-area"
                  className="block text-xs font-semibold text-slate-800 mb-2"
                >
                  Room Floor Area: <span className="font-mono">{areaSqFt} sq ft</span> (
                  {Math.round(areaSqFt * 0.0929)} m²)
                </label>
                <input
                  id="room-area"
                  type="range"
                  min={80}
                  max={800}
                  step={10}
                  value={areaSqFt}
                  onChange={(e) => setAreaSqFt(Number(e.target.value))}
                  className="w-full accent-slate-950"
                />
                <div className="flex justify-between text-xs text-slate-400 mt-1.5">
                  <span>80 sq ft (Study)</span>
                  <span>250 sq ft (Bedroom)</span>
                  <span>800 sq ft (Living Hall)</span>
                </div>
              </div>

              <div className="bg-white/75 rounded-2xl p-4 border border-slate-200/70">
                <label
                  htmlFor="ceiling-height"
                  className="block text-xs font-semibold text-slate-800 mb-2"
                >
                  Ceiling Height: <span className="font-mono">{ceilingFt} ft</span>
                </label>
                <input
                  id="ceiling-height"
                  type="range"
                  min={8}
                  max={14}
                  step={0.5}
                  value={ceilingFt}
                  onChange={(e) => setCeilingFt(Number(e.target.value))}
                  className="w-full accent-slate-950"
                />
                <div className="flex justify-between text-xs text-slate-400 mt-1.5">
                  <span>8.0 ft</span>
                  <span>10.0 ft (Standard)</span>
                  <span>14.0 ft</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-5 rounded-2xl sky-portal-gradient text-white">
              <div>
                <div className="text-xs text-white/85">Minimum Required CADR</div>
                <div
                  className="text-3xl font-semibold text-white tabular-nums mt-1"
                  style={{ fontFamily: 'var(--font-mono), monospace' }}
                >
                  {hepaSpec.requiredCadrM3h} m³/h
                </div>
                <div className="text-xs text-white/85 tabular-nums mt-0.5">
                  ({hepaSpec.requiredCadrCfm} CFM equivalent)
                </div>
              </div>
              <div>
                <div className="text-xs text-white/85">Target Air Changes / Hr</div>
                <div
                  className="text-3xl font-semibold text-white tabular-nums mt-1"
                  style={{ fontFamily: 'var(--font-mono), monospace' }}
                >
                  {hepaSpec.targetAch} ACH
                </div>
                <div className="text-xs text-white/85 mt-0.5">
                  Scrubs room volume ({hepaSpec.volumeM3} m³) every{' '}
                  {Math.round(60 / hepaSpec.targetAch)} mins
                </div>
              </div>
              <div>
                <div className="text-xs text-white/85">Recommended Filter Media</div>
                <div className="text-sm font-semibold text-white mt-1.5 leading-snug">
                  {hepaSpec.filterGrade}
                </div>
                <div className="text-xs text-white/80 mt-0.5">
                  Avoid ionizers or ozone-generating units
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        <RoomHepaPlannerCard
          outdoorPm25={outdoorPm25}
          currentAreaSqFt={areaSqFt}
          currentCeilingFt={ceilingFt}
        />

        {/* ====================================================================
            SECTION 4: BUDGET-TIERED INDOOR CLEAN-AIR SOLUTIONS
            ==================================================================== */}
        <PixelCard className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h2
                className="text-lg sm:text-xl font-normal text-slate-900"
                style={{ fontFamily: 'var(--font-display), sans-serif' }}
              >
                Indoor Clean-Air Solutions by Budget Tier
              </h2>
              <p className="text-xs text-slate-500">
                Practical, evidence-backed steps whether you are a student on a tight budget or
                outfitting a multi-bedroom family home.
              </p>
            </div>

            <div
              role="group"
              aria-label="Filter indoor air solutions by budget tier"
              className="flex items-center p-1 bg-slate-100 rounded-full border border-slate-200/80"
            >
              {(['low', 'medium', 'advanced'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setBudgetTab(tier)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-full capitalize transition-colors whitespace-nowrap shrink-0 ${
                    budgetTab === tier
                      ? 'bg-slate-950 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tier === 'low'
                    ? 'Low-Cost'
                    : tier === 'medium'
                      ? 'Medium-Cost'
                      : 'Advanced Whole-Home'}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-4">
            <div className="text-sm font-semibold text-slate-900">
              {BUDGET_TIERS[budgetTab].label}
            </div>
            <div className="text-xs text-slate-500">{BUDGET_TIERS[budgetTab].tagline}</div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {BUDGET_TIERS[budgetTab].items.map((item, idx) => (
              <PixelCard
                key={item.title}
                delay={idx * 0.04}
                className="p-5 bg-white/80 border border-slate-200/70 rounded-2xl"
              >
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                  <span className="text-xs font-mono font-semibold text-sky-700 whitespace-nowrap">
                    {item.cost}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{item.howItHelps}</p>
              </PixelCard>
            ))}
          </div>
        </PixelCard>
      </motion.div>
    </AppShell>
  );
}
