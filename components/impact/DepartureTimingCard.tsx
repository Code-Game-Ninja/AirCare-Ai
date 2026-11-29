'use client';

import React from 'react';
import { Clock, Info } from 'lucide-react';
import { HourlyForecastPoint, TransportOptionComparison } from '@/types';

export function DepartureTimingCard({
  hourly,
  distanceKm,
  baselineModeLabel,
  recommendedOption,
  baselineOption,
}: {
  hourly: HourlyForecastPoint[];
  distanceKm: number;
  baselineModeLabel: string;
  recommendedOption?: TransportOptionComparison;
  baselineOption?: TransportOptionComparison;
}) {
  if (!hourly || hourly.length === 0) return null;

  const sorted = [...hourly].sort((a, b) => a.pm25 - b.pm25);
  const cleanestHour = sorted[0];
  const peakHour = sorted[sorted.length - 1];
  const middayHour = hourly[Math.floor(hourly.length / 2)] ?? cleanestHour;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 mb-8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            className="text-base font-bold text-slate-900 flex items-center gap-2"
            style={{ fontFamily: 'var(--font-display), sans-serif' }}
          >
            <Clock className="w-4 h-4 text-emerald-800" />
            <span>Departure Window &amp; Commute Dose Methodology ({distanceKm} km)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Timing shifts change inhaled PM2.5 dose independently of vehicle choice across verified forecast hours.
          </p>
        </div>
        {recommendedOption && baselineOption && (
          <div className="text-xs px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-950 font-mono">
            Switching {baselineModeLabel} → {recommendedOption.mode}: -{recommendedOption.doseSavingsPct}% inhaled dose
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
          <div className="font-semibold text-emerald-950">Cleanest Departure Window</div>
          <div className="text-lg font-mono font-bold text-emerald-900 mt-1">
            {cleanestHour.hourLabel}
          </div>
          <div className="text-slate-600 mt-1 font-mono">
            AQI {cleanestHour.indianAqi} · PM2.5 {cleanestHour.pm25} µg/m³
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div className="font-semibold text-slate-900">Standard Midday Reference</div>
          <div className="text-lg font-mono font-bold text-slate-900 mt-1">
            {middayHour.hourLabel}
          </div>
          <div className="text-slate-600 mt-1 font-mono">
            AQI {middayHour.indianAqi} · PM2.5 {middayHour.pm25} µg/m³
          </div>
        </div>

        <div className="p-4 rounded-xl bg-rose-50/60 border border-rose-200">
          <div className="font-semibold text-rose-950">Highest Inversion Exposure</div>
          <div className="text-lg font-mono font-bold text-rose-900 mt-1">
            {peakHour.hourLabel}
          </div>
          <div className="text-slate-600 mt-1 font-mono">
            AQI {peakHour.indianAqi} · PM2.5 {peakHour.pm25} µg/m³
          </div>
        </div>
      </div>

      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-600 flex items-start gap-2 leading-relaxed">
        <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <span>
          <strong>Exposure Dose Formula:</strong> Estimated trip dose (µg PM2.5) ={' '}
          <code>inCabinPm25 × estimatedHours × modeVentilationRate (m³/hr)</code>, where active cycling/walking scales minute ventilation (~1.8–2.1 m³/hr vs. ~0.6 m³/hr seated) against your selected baseline ({baselineModeLabel}).
        </span>
      </div>
    </div>
  );
}
