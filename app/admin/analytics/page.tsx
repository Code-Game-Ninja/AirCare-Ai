'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import Link from 'next/link';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Eye, Lock } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useAirCare } from '@/components/layout/AirCareProvider';
import { APIConnectorConfig } from '@/types';

const AI_TOOL_USAGE_STATS = [
  { tool: 'getAirQuality', calls: 412, avgMs: 118 },
  { tool: 'getPollutionForecast', calls: 318, avgMs: 124 },
  { tool: 'getWeather', calls: 294, avgMs: 96 },
  { tool: 'getUserLocation', calls: 280, avgMs: 42 },
  { tool: 'recommendIndoorProtection', calls: 195, avgMs: 14 },
  { tool: 'compareTransportationOptions', calls: 176, avgMs: 19 },
  { tool: 'generateDailyRoutine', calls: 154, avgMs: 28 },
];

export default function AdminAnalyticsPage() {
  const { currentRole, canAccessAdmin, signInDemoUser } = useAirCare();
  const [connectors, setConnectors] = useState<APIConnectorConfig[]>([]);

  useEffect(() => {
    fetch('/api/admin/integrations')
      .then((r) => r.json())
      .then((data) => setConnectors(data.connectors || []))
      .catch(() => {});
  }, []);

  if (!canAccessAdmin) {
    return (
      <AppShell title="Platform Analytics" subtitle="Admin or Demo Admin role required.">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-lg mx-auto text-center space-y-4">
          <Lock className="w-8 h-8 text-slate-400 mx-auto" />
          <h2 className="text-lg font-semibold text-slate-900">Admin Access Required</h2>
          <div className="flex justify-center gap-2">
            <button
              type="button"
              onClick={() => signInDemoUser('demo_admin')}
              className="px-4 py-2 bg-sky-600 text-white text-xs font-semibold rounded-full cursor-pointer"
            >
              Preview as Demo Admin
            </button>
            <Link
              href="/login"
              className="px-4 py-2 bg-slate-950 text-white text-xs font-semibold rounded-full"
            >
              Open Login
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Platform & AI Analytics"
      subtitle="API request throughput, latency, and AI tool invocation metrics."
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
      {currentRole === 'demo_admin' && (
        <div className="mb-4 px-4 py-2.5 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-950 flex items-center gap-2">
          <Eye className="w-4 h-4 text-sky-700 shrink-0" />
          <span>Demo Admin (View Only) — full analytics inspection enabled.</span>
        </div>
      )}
      {/* Sub-Navigation */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <Link
          href="/admin"
          className="px-4 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg"
        >
          Overview & Health
        </Link>
        <Link
          href="/admin/integrations"
          className="px-4 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg"
        >
          API Connector Registry & Discovery
        </Link>
        <Link
          href="/admin/analytics"
          className="px-4 py-2 text-xs font-semibold bg-emerald-900 text-white rounded-lg"
        >
          Platform & AI Analytics
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        {/* Left 6 Cols: API Connector Request Volume */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
          <h2
            className="text-base font-bold text-slate-900 mb-1"
            style={{ fontFamily: 'var(--font-display), sans-serif' }}
          >
            24-Hour Request Volume by API Connector
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Tracks outbound orchestrator requests across primary environmental providers.
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={connectors} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="id" tick={{ fontSize: 10, fill: '#64748B' }} />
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
                  dataKey="totalRequests24h"
                  name="24h Requests"
                  fill="#14532D"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right 6 Cols: AI Agent Tool Invocation Distribution */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
          <h2
            className="text-base font-bold text-slate-900 mb-1"
            style={{ fontFamily: 'var(--font-display), sans-serif' }}
          >
            AI Assistant Autonomous Tool Invocation Frequency
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Breakdown of server-side environmental tools automatically selected by the AI agent.
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={AI_TOOL_USAGE_STATS}
                margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="tool" tick={{ fontSize: 10, fill: '#64748B' }} />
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
                  dataKey="calls"
                  name="Tool Invocations"
                  fill="#059669"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Platform Summary Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2
          className="text-base font-bold text-slate-900 mb-4"
          style={{ fontFamily: 'var(--font-display), sans-serif' }}
        >
          Tool Latency & Reliability Audit
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 pr-4 font-medium">AI Tool Name</th>
                <th className="py-2.5 px-3 font-medium text-right">Invocations (7d)</th>
                <th className="py-2.5 pl-3 font-medium text-right">Mean Execution Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {AI_TOOL_USAGE_STATS.map((row) => (
                <tr key={row.tool} className="hover:bg-slate-50">
                  <td className="py-3 pr-4 font-mono font-semibold text-slate-900">
                    {row.tool}()
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800">
                    {row.calls}
                  </td>
                  <td className="py-3 pl-3 text-right font-mono tabular-nums text-emerald-900">
                    {row.avgMs} ms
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
