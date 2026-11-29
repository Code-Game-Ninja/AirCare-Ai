'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Users, Shield, CheckCircle2, Award } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useAirCare } from '@/components/layout/AirCareProvider';

const LEADERBOARD = [
  {
    rank: 1,
    alias: 'Hauz Khas Ward RWA Group #4',
    city: 'New Delhi',
    tripsSwitched: 642,
    co2AvoidedKg: 1184,
    hepaClassrooms: 14,
  },
  {
    rank: 2,
    alias: 'Vasant Kunj Clean School Collective',
    city: 'New Delhi',
    tripsSwitched: 518,
    co2AvoidedKg: 940,
    hepaClassrooms: 22,
  },
  {
    rank: 3,
    alias: 'BKC Electric Transit Commuters',
    city: 'Mumbai',
    tripsSwitched: 489,
    co2AvoidedKg: 876,
    hepaClassrooms: 8,
  },
  {
    rank: 4,
    alias: 'Indiranagar & Cubbon Metro League',
    city: 'Bengaluru',
    tripsSwitched: 412,
    co2AvoidedKg: 734,
    hepaClassrooms: 11,
  },
];

export default function CommunityPage() {
  const { communities, toggleCommunityJoin } = useAirCare();
  const [privacyMode, setPrivacyMode] = useState<'ward_alias' | 'anonymous_aggregate'>(
    'ward_alias'
  );

  return (
    <AppShell
      title="Community Challenges"
      subtitle="Neighborhood clean-air challenges with zero street-address exposure."
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
      {/* Privacy & Moderation Controls Banner */}
      <div className="bg-emerald-50/40 border border-slate-200 rounded-xl px-4 py-3 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-slate-700">
          <Shield className="w-4 h-4 text-emerald-900 shrink-0" />
          <span>
            <strong>Privacy Protected:</strong> Only neighborhood aliases are shared—never your address or GPS.
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-600 font-medium">Public Display Mode:</span>
          <select
            aria-label="Community privacy display level"
            value={privacyMode}
            onChange={(e) =>
              setPrivacyMode(e.target.value as 'ward_alias' | 'anonymous_aggregate')
            }
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 font-medium"
          >
            <option value="ward_alias">Neighborhood Alias Only (e.g. Hauz Khas Resident)</option>
            <option value="anonymous_aggregate">100% Anonymous Ward Aggregate</option>
          </select>
        </div>
      </div>

      {/* Active Community Challenges Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
        {communities.map((c) => (
          <div
            key={c.id}
            className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-baseline justify-between gap-2 text-xs text-slate-500 mb-2">
                <div>
                  <span>{c.city}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{c.neighborhood}</span>
                </div>
                <span className="font-mono tabular-nums">
                  {c.participantsCount} Participants
                </span>
              </div>

              <h2
                className="text-lg font-bold text-slate-900 mb-2"
                style={{ fontFamily: 'var(--font-display), sans-serif' }}
              >
                {c.title}
              </h2>

              <p className="text-xs text-slate-600 leading-relaxed mb-4">{c.description}</p>
            </div>

            <div>
              <div className="flex items-baseline justify-between text-xs mb-1.5">
                <span className="text-slate-600">Goal: {c.targetMetric}</span>
                <span className="font-mono font-bold text-emerald-900 tabular-nums">
                  {c.currentProgressPercent}%
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mb-4">
                <div
                  className="h-full bg-emerald-800"
                  style={{ width: `${c.currentProgressPercent}%` }}
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <span className="text-xs text-slate-500">
                  Privacy: {c.privacyLevel === 'neighborhood_only' ? 'Ward-Level Only' : 'City Aggregate'}
                </span>
                <button
                  type="button"
                  onClick={() => toggleCommunityJoin(c.id)}
                  className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                    c.joined
                      ? 'bg-emerald-50 text-emerald-950 border border-emerald-200 hover:bg-emerald-100'
                      : 'bg-emerald-900 text-white hover:bg-emerald-800'
                  }`}
                >
                  {c.joined ? 'Joined Challenge (Leave)' : 'Join Neighborhood Challenge'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Neighborhood Leaderboard */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2
              className="text-base font-bold text-slate-900"
              style={{ fontFamily: 'var(--font-display), sans-serif' }}
            >
              Neighborhood Sustainable Habit Leaderboard
            </h2>
            <p className="text-xs text-slate-500">
              Aggregated collective achievements across participating resident welfare groups and
              transit corridors.
            </p>
          </div>
          <Award className="w-5 h-5 text-emerald-800" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 pr-4 font-medium">Rank</th>
                <th className="py-2.5 px-3 font-medium">Neighborhood Collective</th>
                <th className="py-2.5 px-3 font-medium">City</th>
                <th className="py-2.5 px-3 font-medium text-right">Low-Emission Trips</th>
                <th className="py-2.5 px-3 font-medium text-right">CO2 Avoided</th>
                <th className="py-2.5 pl-3 font-medium text-right">Clean Classrooms</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {LEADERBOARD.map((row) => (
                <tr key={row.rank} className="hover:bg-slate-50">
                  <td className="py-3 pr-4 font-mono font-bold text-slate-900 tabular-nums">
                    #{row.rank}
                  </td>
                  <td className="py-3 px-3 font-semibold text-slate-900">{row.alias}</td>
                  <td className="py-3 px-3 text-slate-600">{row.city}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800">
                    {row.tripsSwitched}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-emerald-900">
                    {row.co2AvoidedKg} kg
                  </td>
                  <td className="py-3 pl-3 text-right font-mono tabular-nums text-slate-700">
                    {row.hepaClassrooms} rooms
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      </motion.div>
    </AppShell>
  );
}
