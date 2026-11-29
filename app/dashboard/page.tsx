'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  Thermometer,
  Droplets,
  Wind,
  MapPin,
  ArrowRight,
  Info,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useAirCare } from '@/components/layout/AirCareProvider';
import {
  AnimatedNumber,
  PixelCard,
  PixelSection,
  PixelSegmentedAQIMeter,
  PixelStaggerGrid,
} from '@/components/ui/PixelAnimations';

export default function DashboardPage() {
  const { snapshot, loadingSnapshot, aqiScale, activeCity } = useAirCare();
  const [chartTab, setChartTab] = useState<'hourly' | 'daily' | 'historical'>('hourly');

  const activeAqi = aqiScale === 'IN_CPCB' ? snapshot?.indianAqi : snapshot?.usAqi;
  const secondaryAqi = aqiScale === 'IN_CPCB' ? snapshot?.usAqi : snapshot?.indianAqi;
  const ver = snapshot?.verification;
  const isUnavailable = ver?.status === 'unavailable' || snapshot?.location.resolved === false;

  const badgeStyleMap: Record<string, string> = {
    observed: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    model_forecast: 'bg-sky-50 text-sky-900 border-sky-200',
    stale: 'bg-amber-50 text-amber-900 border-amber-200',
    demo: 'bg-violet-50 text-violet-900 border-violet-200',
    unavailable: 'bg-rose-50 text-rose-900 border-rose-200',
  };
  const badgeCls = badgeStyleMap[ver?.status || 'model_forecast'] || badgeStyleMap.model_forecast;
  const ageLabel =
    ver?.ageMinutes === null || ver?.ageMinutes === undefined
      ? ''
      : ver.ageMinutes <= 1
      ? '· just now'
      : `· ${ver.ageMinutes}m ago`;

  const todayActions = isUnavailable
    ? [
        {
          title: '1. Telemetry Offline',
          detail: ver?.reason || 'Air quality feeds could not verify this city right now.',
        },
        {
          title: '2. Keep Precautions Active',
          detail: 'Run indoor HEPA H13 filtration if local haze is visible outside.',
        },
        {
          title: '3. Verify Nearby Station',
          detail: 'Retry sync above or pick a monitored city to restore verified readings.',
        },
      ]
    : [
        {
          title: (activeAqi?.aqi ?? 0) > 150 ? '1. Shift Exertion Indoors' : '1. Safe Window Check',
          detail:
            (activeAqi?.aqi ?? 0) > 150
              ? `CPCB AQI is ${activeAqi?.aqi ?? '--'}. Avoid prolonged outdoor running/cycling (>150 lock).`
              : `CPCB AQI is ${activeAqi?.aqi ?? '--'}. Light outdoor activity permissible away from main roads.`,
        },
        {
          title: '2. Indoor Room Seal & HEPA',
          detail: `Target >= ${(snapshot?.pollutants.pm25 ?? 0) > 120 ? 6 : 4.8} ACH True HEPA filtration; seal balcony drafts during peaks.`,
        },
        {
          title: '3. Low-Exposure Transit',
          detail:
            (activeAqi?.aqi ?? 0) > 150
              ? 'Use HVAC Metro or AC-recirculated carpool + N95 mask on station walks.'
              : 'All commute modes safe; Metro minimizes both CO2 and roadside PM2.5 inhalation.',
        },
      ];

  const pollutants = [
    {
      key: 'pm25',
      label: 'PM2.5 (Fine Particulate)',
      value: snapshot?.pollutants.pm25,
      decimals: 1,
      unit: 'µg/m³',
      cpcbLimit: '60 µg/m³ (24h)',
      subIndex: activeAqi?.subIndices.pm25,
      desc: 'Penetrates deep into lung alveoli and bloodstream; primary winter smog driver.',
    },
    {
      key: 'pm10',
      label: 'PM10 (Respirable Dust)',
      value: snapshot?.pollutants.pm10,
      decimals: 1,
      unit: 'µg/m³',
      cpcbLimit: '100 µg/m³ (24h)',
      subIndex: activeAqi?.subIndices.pm10,
      desc: 'Road dust, construction particles, and resuspended urban aerosols.',
    },
    {
      key: 'no2',
      label: 'NO2 (Nitrogen Dioxide)',
      value: snapshot?.pollutants.no2,
      decimals: 1,
      unit: 'µg/m³',
      cpcbLimit: '80 µg/m³ (24h)',
      subIndex: activeAqi?.subIndices.no2,
      desc: 'Emitted by vehicular traffic and thermal power combustion; airway irritant.',
    },
    {
      key: 'o3',
      label: 'O3 (Surface Ozone)',
      value: snapshot?.pollutants.o3,
      decimals: 1,
      unit: 'µg/m³',
      cpcbLimit: '100 µg/m³ (8h)',
      subIndex: activeAqi?.subIndices.o3,
      desc: 'Secondary photochemical pollutant formed in afternoon sunlight.',
    },
    {
      key: 'co',
      label: 'CO (Carbon Monoxide)',
      value: snapshot?.pollutants.co,
      decimals: 2,
      unit: 'mg/m³',
      cpcbLimit: '2.0 mg/m³ (8h)',
      subIndex: activeAqi?.subIndices.co,
      desc: 'Incomplete combustion gas from congested traffic and biomass burning.',
    },
    {
      key: 'so2',
      label: 'SO2 (Sulphur Dioxide)',
      value: snapshot?.pollutants.so2,
      decimals: 1,
      unit: 'µg/m³',
      cpcbLimit: '80 µg/m³ (24h)',
      subIndex: activeAqi?.subIndices.so2,
      desc: 'Industrial and coal combustion emissions.',
    },
  ];

  return (
    <AppShell
      title="Live Dashboard"
      subtitle="Real-time AQI, key pollutants, weather dispersion, and quick health tips."
      requireAuth={false}
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
      {/* Top Primary AQI & Health Precaution Row */}
      <PixelSection as="div" className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        {/* Main AQI Card with Atmospheric Sky Portal Accent */}
        <PixelCard className="lg:col-span-5 bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 font-mono mb-2">
              <div>
                <span className="text-slate-700 font-semibold">
                  {snapshot?.location.city || activeCity}
                </span>
                <span aria-hidden="true"> · </span>
                <span>{snapshot?.location.region}</span>
              </div>
              <span className="tabular-nums">
                {snapshot?.location.resolved === false
                  ? 'Location unverified'
                  : `(${snapshot?.location.lat ?? '28.61'}, ${snapshot?.location.lon ?? '77.21'})`}
              </span>
            </div>

            {ver && (
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${badgeCls}`}
                >
                  <span>{ver.label}</span>
                  {ageLabel && <span className="font-mono font-normal">{ageLabel}</span>}
                </span>
                <span className="text-[11px] text-slate-500 truncate max-w-[260px]" title={ver.sourceName}>
                  {ver.sourceName}
                </span>
              </div>
            )}

            <div className="rounded-2xl sky-portal-gradient p-5 text-white my-2">
              {isUnavailable ? (
                <div className="py-2">
                  <div className="text-xs font-medium text-white/85">
                    {aqiScale === 'IN_CPCB' ? 'Indian CPCB National AQI' : 'US EPA Standard AQI'}
                  </div>
                  <div
                    className="text-3xl font-semibold mt-1"
                    style={{ fontFamily: 'var(--font-display), sans-serif' }}
                  >
                    Data Unavailable
                  </div>
                  <p className="text-xs text-white/90 mt-2 leading-relaxed">
                    {ver?.reason ||
                      'Live air quality feeds did not respond or this location could not be verified. Live alerts are withheld.'}
                  </p>
                </div>
              ) : (
                <div className="flex items-baseline justify-between gap-4">
                  <div>
                    <div className="text-xs font-medium text-white/85">
                      {aqiScale === 'IN_CPCB' ? 'Indian CPCB National AQI' : 'US EPA Standard AQI'}
                    </div>
                    <div
                      className="text-5xl font-light tabular-nums mt-1"
                      style={{ fontFamily: 'var(--font-display), sans-serif' }}
                    >
                      {loadingSnapshot && !snapshot ? (
                        '...'
                      ) : (
                        <AnimatedNumber value={activeAqi?.aqi} />
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div
                      className="text-base font-semibold text-white"
                      style={{ fontFamily: 'var(--font-display), sans-serif' }}
                    >
                      {activeAqi?.category || 'Loading'}
                    </div>
                    <div className="text-xs text-white/85">
                      Dominant: {activeAqi?.dominantPollutant || 'PM2.5'}
                    </div>
                    <div className="text-[11px] text-white/90 mt-1.5 tabular-nums font-mono bg-white/15 px-2.5 py-0.5 rounded-full inline-block">
                      {aqiScale === 'IN_CPCB' ? 'US EPA:' : 'CPCB:'}{' '}
                      <strong>
                        <AnimatedNumber value={secondaryAqi?.aqi} />
                      </strong>{' '}
                      ({secondaryAqi?.category})
                    </div>
                  </div>
                </div>
              )}
            </div>

            <p className="text-xs text-slate-500 mt-3">
              {isUnavailable
                ? 'Live alerts and forecast substitutions are disabled until telemetry returns.'
                : activeAqi?.statusLabel}
            </p>

            {/* 3 Immediate Actions for Today (Accessible Before Sign-Up) */}
            <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                3 Actions For Today
              </div>
              {todayActions.map((act) => (
                <div key={act.title} className="text-xs bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                  <span className="font-semibold text-slate-900">{act.title}: </span>
                  <span className="text-slate-600">{act.detail}</span>
                </div>
              ))}
            </div>

            {/* 20-Segment Atmospheric AQI Capsule Gauge */}
            <div className="mt-5 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span className="font-medium">Atmospheric AQI Spectrum (0 – 500)</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  <AnimatedNumber value={activeAqi?.aqi ?? 0} /> / 500
                </span>
              </div>
              <PixelSegmentedAQIMeter aqi={activeAqi?.aqi ?? 0} />
            </div>
          </div>

          {/* Meteorology Strip */}
          <div className="mt-6 pt-4 border-t border-slate-100 grid grid-cols-3 gap-4">
            <div>
              <div className="text-xs text-slate-400 flex items-center gap-1">
                <Thermometer className="w-3.5 h-3.5 text-sky-600" />
                <span>Temperature</span>
              </div>
              <div
                className="text-base font-semibold text-slate-900 tabular-nums mt-0.5"
                style={{ fontFamily: 'var(--font-mono), monospace' }}
              >
                <AnimatedNumber value={snapshot?.weather.temperatureC} decimals={1} />
                °C
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400 flex items-center gap-1">
                <Droplets className="w-3.5 h-3.5 text-sky-600" />
                <span>Humidity</span>
              </div>
              <div
                className="text-base font-semibold text-slate-900 tabular-nums mt-0.5"
                style={{ fontFamily: 'var(--font-mono), monospace' }}
              >
                <AnimatedNumber value={snapshot?.weather.humidityPercent} />%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400 flex items-center gap-1">
                <Wind className="w-3.5 h-3.5 text-sky-600" />
                <span>Wind Speed</span>
              </div>
              <div
                className="text-base font-semibold text-slate-900 tabular-nums mt-0.5"
                style={{ fontFamily: 'var(--font-mono), monospace' }}
              >
                <AnimatedNumber value={snapshot?.weather.windSpeedKmh} decimals={1} /> km/h
              </div>
            </div>
          </div>
        </PixelCard>

        {/* Five-Point Health & Action Advisory Card */}
        <PixelCard
          delay={0.06}
          className="lg:col-span-7 bg-[#EAEEF2] border border-slate-200/80 rounded-3xl p-6 sm:p-7 flex flex-col justify-between"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div
                className="text-xs font-semibold text-slate-900 uppercase tracking-wider"
                style={{ fontFamily: 'var(--font-display), sans-serif' }}
              >
                Actionable Health Precaution &amp; Boundary-Layer Analysis
              </div>
              <div className="text-xs text-slate-500 font-mono">
                <span>Inversion Risk: {snapshot?.weather.inversionRisk || 'High'}</span>
                <span aria-hidden="true"> · </span>
                <span>{snapshot?.weather.conditionText}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600">
              <PixelCard className="p-4 bg-white rounded-2xl border border-slate-200/70">
                <div className="font-semibold text-slate-900 mb-1">
                  1. General Public &amp; Outdoor Safety
                </div>
                <p className="leading-relaxed">{activeAqi?.healthAdvisory.generalPublic}</p>
              </PixelCard>
              <PixelCard delay={0.04} className="p-4 bg-white rounded-2xl border border-slate-200/70">
                <div className="font-semibold text-slate-900 mb-1">
                  2. Children, Older Adults &amp; Sensitive Groups
                </div>
                <p className="leading-relaxed">{activeAqi?.healthAdvisory.sensitiveGroups}</p>
              </PixelCard>
              <PixelCard delay={0.08} className="p-4 bg-white rounded-2xl border border-slate-200/70">
                <div className="font-semibold text-slate-900 mb-1">
                  3. Outdoor Exercise &amp; Respiratory Load
                </div>
                <p className="leading-relaxed">{activeAqi?.healthAdvisory.outdoorExercise}</p>
              </PixelCard>
              <PixelCard delay={0.12} className="p-4 bg-white rounded-2xl border border-slate-200/70">
                <div className="font-semibold text-slate-900 mb-1">
                  4. Mask Grade &amp; Home Ventilation
                </div>
                <p className="leading-relaxed">
                  {activeAqi?.healthAdvisory.maskRecommendation}{' '}
                  {activeAqi?.healthAdvisory.ventilationAdvice}
                </p>
              </PixelCard>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-500 font-mono">
              <span>Freshness: {snapshot?.dataFreshness}</span>
              <span aria-hidden="true"> · </span>
              <span>
                Updated{' '}
                {snapshot?.fetchedAt
                  ? new Date(snapshot.fetchedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'recently'}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/daily-plan"
                className="text-xs font-semibold text-slate-700 hover:text-slate-950"
              >
                Adapt Daily Schedule
              </Link>
              <Link
                href="/assistant"
                className="pl-4 pr-1.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-900 text-xs font-semibold rounded-full transition-all flex items-center gap-2 shadow-2xs"
              >
                <span>Ask AI About Today’s Air</span>
                <span className="w-6 h-6 rounded-full bg-slate-950 text-white flex items-center justify-center">
                  <ArrowRight className="w-3 h-3" />
                </span>
              </Link>
            </div>
          </div>
        </PixelCard>
      </PixelSection>

      {/* 6 Pollutant Breakdown Grid with Staggered Entrance */}
      <PixelSection as="div" className="mb-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2
            className="text-lg font-normal text-slate-950"
            style={{ fontFamily: 'var(--font-display), sans-serif' }}
          >
            Individual Pollutant Concentrations &amp; Sub-Indices
          </h2>
          <div className="text-xs text-slate-500 font-mono">
            <span>All values in standard gravimetric units (µg/m³, CO in mg/m³)</span>
            <span aria-hidden="true"> · </span>
            <span>
              {activeAqi?.isOfficialComposite
                ? 'Official 6-Pollutant Composite'
                : 'Partial Sub-Index'}
            </span>
          </div>
        </div>

        <PixelStaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {pollutants.map((p) => (
            <PixelCard
              key={p.key}
              className="bg-white border border-slate-200/80 rounded-3xl p-5"
            >
              <div className="flex items-baseline justify-between gap-2 mb-1">
                <span className="text-xs font-semibold text-slate-900">{p.label}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-[11px] text-slate-600 font-mono tabular-nums">
                  Sub-Index: {p.subIndex ?? 'N/A'}
                </span>
              </div>
              <div className="flex items-baseline gap-2 my-2.5">
                <span
                  className="text-3xl font-light text-slate-950 tabular-nums"
                  style={{ fontFamily: 'var(--font-display), sans-serif' }}
                >
                  {p.value !== null && p.value !== undefined ? (
                    <AnimatedNumber value={p.value} decimals={p.decimals} />
                  ) : (
                    'Missing'
                  )}
                </span>
                <span className="text-xs text-slate-400 font-mono">{p.unit}</span>
              </div>
              <div className="text-xs text-slate-500 mb-2">
                CPCB Standard Limit: <span className="tabular-nums font-mono">{p.cpcbLimit}</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">{p.desc}</p>
            </PixelCard>
          ))}
        </PixelStaggerGrid>
      </PixelSection>

      {/* Interactive Recharts Section with Smooth AnimatePresence Tab Switch */}
      <PixelCard className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-7 mb-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2
              className="text-lg font-normal text-slate-950"
              style={{ fontFamily: 'var(--font-display), sans-serif' }}
            >
              Atmospheric Dispersion &amp; Forecast Analytics
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Notice the afternoon solar mixing trough (01:30 PM – 04:30 PM) when boundary-layer
              height expands and PM2.5 drops.
            </p>
          </div>

          <div
            role="group"
            aria-label="Chart timeframe selector"
            className="flex items-center p-1 bg-slate-100 rounded-full"
          >
            <button
              type="button"
              onClick={() => setChartTab('hourly')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-full whitespace-nowrap shrink-0 transition-all ${
                chartTab === 'hourly'
                  ? 'bg-slate-950 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              24-Hour Diurnal Trend
            </button>
            <button
              type="button"
              onClick={() => setChartTab('daily')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-full whitespace-nowrap shrink-0 transition-all ${
                chartTab === 'daily'
                  ? 'bg-slate-950 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              5-Day Forecast
            </button>
            <button
              type="button"
              onClick={() => setChartTab('historical')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-full whitespace-nowrap shrink-0 transition-all ${
                chartTab === 'historical'
                  ? 'bg-slate-950 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Historical Baseline
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={chartTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="h-72 w-full"
          >
            {chartTab === 'hourly' && snapshot?.hourly && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={snapshot.hourly} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorAqi" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0284C7" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#0284C7" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="hourLabel" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '16px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey={aqiScale === 'IN_CPCB' ? 'indianAqi' : 'usAqi'}
                    name={aqiScale === 'IN_CPCB' ? 'Indian CPCB AQI' : 'US EPA AQI'}
                    stroke="#0284C7"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorAqi)"
                  />
                  <Area
                    type="monotone"
                    dataKey="pm25"
                    name="PM2.5 (µg/m³)"
                    stroke="#0F172A"
                    strokeWidth={2}
                    fillOpacity={0}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}

            {chartTab === 'daily' && snapshot?.daily && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={snapshot.daily} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="dayName" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '16px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey={aqiScale === 'IN_CPCB' ? 'indianAqi' : 'usAqi'}
                    name={aqiScale === 'IN_CPCB' ? 'Projected CPCB AQI' : 'Projected US AQI'}
                    fill="#0F172A"
                    radius={[8, 8, 0, 0]}
                  />
                  <Bar
                    dataKey="avgPm25"
                    name="Avg PM2.5 (µg/m³)"
                    fill="#38BDF8"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}

            {chartTab === 'historical' && snapshot?.historical7d && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={snapshot.historical7d}
                  margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="dayName" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '16px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="indianAqi"
                    name="Observed CPCB AQI"
                    fill="#0F172A"
                    radius={[8, 8, 0, 0]}
                  />
                  <Bar
                    dataKey="maxPm25"
                    name="Peak PM2.5 (µg/m³)"
                    fill="#7F95A3"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </motion.div>
        </AnimatePresence>
      </PixelCard>

      {/* Monitoring Stations & Data Provenance Row */}
      <PixelSection as="div" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Nearby Monitoring Stations Table */}
        <PixelCard className="lg:col-span-7 bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-7">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2
                className="text-base font-semibold text-slate-950"
                style={{ fontFamily: 'var(--font-display), sans-serif' }}
              >
                Nearby Ground Monitoring Stations (CAAQMS)
              </h2>
              <p className="text-xs text-slate-500">
                Station-level variations reflect proximity to arterial traffic corridors vs. urban
                green belts.
              </p>
            </div>
            <Link
              href="/map"
              className="px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-900 flex items-center gap-1.5 whitespace-nowrap"
            >
              <MapPin className="w-3.5 h-3.5 text-sky-600" />
              <span>Open Interactive Map</span>
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Station &amp; Agency</th>
                  <th className="py-2.5 px-3 font-medium text-right">Distance</th>
                  <th className="py-2.5 px-3 font-medium text-right">PM2.5</th>
                  <th className="py-2.5 pl-3 font-medium text-right">CPCB AQI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {snapshot?.stations.map((st) => (
                  <tr key={st.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-slate-900">{st.name}</div>
                      <div className="text-slate-500">{st.agency}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                      {st.distanceKm} km
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900">
                      {st.pollutants.pm25} µg/m³
                    </td>
                    <td className="py-3 pl-3 text-right font-mono tabular-nums font-semibold text-slate-950">
                      {st.indianAqi} ({st.category})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </PixelCard>

        {/* Data Sources, Provenance & Missing Data Transparency */}
        <PixelCard
          delay={0.08}
          className="lg:col-span-5 bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-7 flex flex-col justify-between"
        >
          <div>
            <h2
              className="text-base font-semibold text-slate-950 mb-1"
              style={{ fontFamily: 'var(--font-display), sans-serif' }}
            >
              Data Provenance &amp; Uncertainty Log
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              AirCare AI never fabricates readings. Every connector states whether values are
              observed or model forecasts.
            </p>

            <div className="space-y-3 mb-4">
              {snapshot?.sources.map((src) => (
                <div
                  key={src.id}
                  className="p-3.5 bg-slate-50 border border-slate-200/70 rounded-2xl text-xs"
                >
                  <div className="font-semibold text-slate-900">{src.name}</div>
                  <div className="text-slate-500 font-mono mt-0.5">
                    <span>Type: {src.dataType.replace('_', ' ')}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">Latency: {src.latencyMs} ms</span>
                    <span aria-hidden="true"> · </span>
                    <span>Status: {src.status}</span>
                  </div>
                  <div className="text-slate-600 mt-1">{src.coverageNote}</div>
                </div>
              ))}
            </div>
          </div>

          {snapshot?.missingDataIndicators && snapshot.missingDataIndicators.length > 0 && (
            <div className="p-4 bg-sky-50/70 border border-sky-200/80 rounded-2xl text-xs text-slate-800">
              <div className="font-semibold flex items-center gap-1.5 mb-1 text-slate-900">
                <Info className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span>Transparency &amp; Optional Integration Notes</span>
              </div>
              <ul className="space-y-1 text-slate-600">
                {snapshot.missingDataIndicators.map((m) => (
                  <li key={m}>• {m}</li>
                ))}
              </ul>
            </div>
          )}
        </PixelCard>
      </PixelSection>
      </motion.div>
    </AppShell>
  );
}
