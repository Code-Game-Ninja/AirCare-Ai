'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ShieldAlert,
  CheckCircle2,
  Plus,
  Info,
  Scale,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { DepartureTimingCard } from '@/components/impact/DepartureTimingCard';
import { useAirCare } from '@/components/layout/AirCareProvider';
import {
  compareTransportationModes,
  EMISSION_FACTORS_G_PER_KM,
} from '@/lib/calculations/emissions';

export default function ImpactPage() {
  const { snapshot, profile, impactLogs, logCommuteImpact } = useAirCare();

  const [distanceKm, setDistanceKm] = useState<number>(profile?.dailyCommuteKm || 14);
  const [baselineMode, setBaselineMode] =
    useState<keyof typeof EMISSION_FACTORS_G_PER_KM>('car_petrol');
  const [alternativeMode, setAlternativeMode] =
    useState<keyof typeof EMISSION_FACTORS_G_PER_KM>('metro');
  const [customTitle, setCustomTitle] = useState('');

  const outdoorAqi = snapshot?.indianAqi.aqi ?? 312;
  const outdoorPm25 = snapshot?.pollutants.pm25 ?? 168;

  const comparisons = compareTransportationModes({
    distanceKm,
    outdoorAqi,
    outdoorPm25,
    baselineMode,
  });

  const totalAvoidedGrams = impactLogs.reduce((acc, item) => acc + item.avoidedCo2Grams, 0);
  const totalDistanceKm = impactLogs.reduce((acc, item) => acc + item.distanceKm, 0);

  const handleLogJourney = async (e: React.FormEvent) => {
    e.preventDefault();
    await logCommuteImpact({
      distanceKm,
      baselineMode,
      alternativeMode,
      title:
        customTitle.trim() ||
        `Switched ${distanceKm} km trip from ${EMISSION_FACTORS_G_PER_KM[baselineMode].label} to ${EMISSION_FACTORS_G_PER_KM[alternativeMode].label}`,
    });
    setCustomTitle('');
  };

  return (
    <AppShell
      title="Transport & Impact"
      subtitle="Pick safer low-emission commutes and track CO2 saved."
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
      {/* Scientific Distinction Callout */}
      <div className="bg-emerald-50/50 border border-emerald-200 rounded-xl px-4 py-3 mb-6 flex items-center gap-3 text-xs text-slate-700">
        <Scale className="w-4 h-4 text-emerald-900 shrink-0" />
        <span>
          <strong>Smart Safety Rule:</strong> Walking &amp; cycling are auto-locked when AQI &gt; 150. Switch to Metro or carpool to cut both CO2 and inhaled PM2.5.
        </span>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Total Verified CO2 Emissions Avoided</div>
          <div
            className="text-3xl font-bold text-emerald-900 tabular-nums mt-1"
            style={{ fontFamily: 'var(--font-mono), monospace' }}
          >
            {(totalAvoidedGrams / 1000).toFixed(2)} kg CO2
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            ({totalAvoidedGrams.toLocaleString()} grams across {impactLogs.length} logged journeys)
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Low-Emission Transit Distance</div>
          <div
            className="text-3xl font-bold text-slate-900 tabular-nums mt-1"
            style={{ fontFamily: 'var(--font-mono), monospace' }}
          >
            {totalDistanceKm} km
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Replaced single-occupancy fossil-fuel trips
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Active Respiratory Safety Lock</div>
          <div
            className="text-xl font-bold text-slate-900 mt-1.5"
            style={{ fontFamily: 'var(--font-display), sans-serif' }}
          >
            {outdoorAqi > 150
              ? `Active Cycling/Walking Locked (AQI ${outdoorAqi})`
              : `All Active Modes Safe (AQI ${outdoorAqi})`}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Locks open-air cardio transit when CPCB AQI &gt; 150
          </div>
        </div>
      </div>

      {/* Transportation Mode Comparison Matrix */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 mb-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2
              className="text-lg font-bold text-slate-900"
              style={{ fontFamily: 'var(--font-display), sans-serif' }}
            >
              Safety-Aware Commute Comparison ({distanceKm} km @ CPCB AQI {outdoorAqi})
            </h2>
            <p className="text-xs text-slate-500">
              Adjust trip distance to compare travel time, tailpipe/grid CO2, and in-cabin PM2.5
              inhalation dose.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="commute-dist" className="text-xs font-semibold text-slate-700">
              Trip Distance (km):
            </label>
            <input
              id="commute-dist"
              type="number"
              min={1}
              max={100}
              value={distanceKm}
              onChange={(e) => setDistanceKm(Math.max(1, Number(e.target.value)))}
              className="w-20 px-3 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 pr-4 font-medium">Transport Mode</th>
                <th className="py-2.5 px-3 font-medium text-right">Est. Time</th>
                <th className="py-2.5 px-3 font-medium text-right">Trip CO2</th>
                <th className="py-2.5 px-3 font-medium text-right">CO2 Avoided</th>
                <th className="py-2.5 px-3 font-medium text-right">Effective PM2.5 Dose</th>
                <th className="py-2.5 pl-4 font-medium">Safety & Accessibility Verdict</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {comparisons.map((opt) => (
                <tr
                  key={opt.modeKey}
                  className={
                    opt.safetyLockActive
                      ? 'bg-red-50/30'
                      : opt.isRecommended
                      ? 'bg-emerald-50/30'
                      : 'hover:bg-slate-50'
                  }
                >
                  <td className="py-3.5 pr-4">
                    <div className="font-semibold text-slate-900">{opt.mode}</div>
                    <div className="text-slate-500">
                      {opt.isRecommended
                        ? 'Recommended Clean Option'
                        : opt.safetyLockActive
                        ? 'Safety-Locked (High Smog Exposure)'
                        : 'Alternative Option'}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {opt.estimatedMinutes} min
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-900">
                    {opt.co2Grams} g
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums font-bold text-emerald-900">
                    {opt.co2SavedGrams > 0 ? `-${opt.co2SavedGrams} g` : 'Baseline'}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-800">
                    <div>
                      ~{opt.inCabinPm25Estimate} µg/m³ ({opt.exposureLevel})
                    </div>
                    {opt.tripDoseUg !== undefined && (
                      <div className="text-[11px] text-slate-500">
                        ~{opt.tripDoseUg} µg dose ·{' '}
                        {(opt.doseSavingsPct ?? 0) > 0
                          ? `-${opt.doseSavingsPct}%`
                          : `+${Math.abs(opt.doseSavingsPct ?? 0)}%`}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 pl-4 text-slate-600 max-w-md">
                    <div className="flex items-start gap-1.5">
                      {opt.safetyLockActive ? (
                        <ShieldAlert className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="text-slate-800 font-medium">{opt.safetyReason}</div>
                        <div className="text-slate-500 mt-0.5">{opt.accessibilityNote}</div>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <DepartureTimingCard
        hourly={snapshot?.hourly ?? []}
        distanceKm={distanceKm}
        baselineModeLabel={baselineMode}
        recommendedOption={comparisons.find((c) => c.isRecommended)}
        baselineOption={comparisons.find((c) => c.modeKey === baselineMode)}
      />

      {/* Bottom Split: Log New Sustainable Journey + Historical Impact Log & Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h2
            className="text-base font-bold text-slate-900 mb-1"
            style={{ fontFamily: 'var(--font-display), sans-serif' }}
          >
            Log a Sustainable Commute Switch
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Record when you replace a solo car journey with public transit, carpooling, or EV travel.
          </p>

          <form onSubmit={handleLogJourney} className="space-y-4 text-xs">
            <div>
              <label htmlFor="base-mode" className="block font-medium text-slate-700 mb-1">
                Baseline Mode Replaced
              </label>
              <select
                id="base-mode"
                value={baselineMode}
                onChange={(e) =>
                  setBaselineMode(e.target.value as keyof typeof EMISSION_FACTORS_G_PER_KM)
                }
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              >
                <option value="car_petrol">Single-Occupancy Petrol Car (172 g/km)</option>
                <option value="car_diesel">Single-Occupancy Diesel Car (168 g/km)</option>
                <option value="two_wheeler">Motorized Two-Wheeler (68 g/km)</option>
              </select>
            </div>

            <div>
              <label htmlFor="alt-mode" className="block font-medium text-slate-700 mb-1">
                Sustainable Alternative Taken
              </label>
              <select
                id="alt-mode"
                value={alternativeMode}
                onChange={(e) =>
                  setAlternativeMode(e.target.value as keyof typeof EMISSION_FACTORS_G_PER_KM)
                }
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              >
                <option value="metro">Urban Rail / Metro Transit (22 g/km)</option>
                <option value="bus">AC Electric / CNG City Bus (38 g/km)</option>
                <option value="carpool">Verified 3-Person Carpool (58 g/km)</option>
                <option value="car_ev">Electric Vehicle (64 g/km)</option>
              </select>
            </div>

            <div>
              <label htmlFor="log-dist" className="block font-medium text-slate-700 mb-1">
                Journey Distance (km)
              </label>
              <input
                id="log-dist"
                type="number"
                min={1}
                max={200}
                value={distanceKm}
                onChange={(e) => setDistanceKm(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-2 font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="log-note" className="block font-medium text-slate-700 mb-1">
                Journey Title (Optional)
              </label>
              <input
                id="log-note"
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g. Yellow Line Metro Office Round-Trip"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-emerald-900 hover:bg-emerald-800 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Record Verified Impact Entry</span>
            </button>
          </form>
        </div>

        {/* Chart & Ledger */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <h2
            className="text-base font-bold text-slate-900 mb-4"
            style={{ fontFamily: 'var(--font-display), sans-serif' }}
          >
            Baseline vs. Alternative Emissions Ledger (g CO2)
          </h2>

          <div className="h-52 w-full mb-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={impactLogs} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2E8F0',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="baselineCo2Grams"
                  name="Baseline Car CO2 (g)"
                  fill="#94A3B8"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="actualCo2Grams"
                  name="Actual Transit CO2 (g)"
                  fill="#14532D"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-3">
            {impactLogs.map((entry) => (
              <div
                key={entry.id}
                className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="text-slate-500">
                    <span>{entry.date}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">{entry.distanceKm} km</span>
                  </div>
                  <div className="font-semibold text-slate-900 mt-0.5">{entry.title}</div>
                  <div className="text-slate-500 mt-0.5">{entry.methodologyNote}</div>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <div className="text-sm font-bold text-emerald-900">
                    -{entry.avoidedCo2Grams} g CO2
                  </div>
                  <div className="text-slate-500">
                    -{entry.exposureReductionPercent}% PM2.5 exposure
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      </motion.div>
    </AppShell>
  );
}
