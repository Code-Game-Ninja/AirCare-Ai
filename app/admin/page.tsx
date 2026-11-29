'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import Link from 'next/link';
import {
  ShieldCheck,
  Database,
  Activity,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Eye,
  Users,
  Lock,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useAirCare } from '@/components/layout/AirCareProvider';
import { APIConnectorConfig, DiscoveredAPICandidate } from '@/types';
import {
  AdminActionLogEntry,
  APIRequestLogEntry,
  DirectoryUserRecord,
} from '@/lib/database/store';

export default function AdminDashboardPage() {
  const { currentRole, canAccessAdmin, signInDemoUser } = useAirCare();
  const [connectors, setConnectors] = useState<APIConnectorConfig[]>([]);
  const [candidates, setCandidates] = useState<DiscoveredAPICandidate[]>([]);
  const [logs, setLogs] = useState<APIRequestLogEntry[]>([]);
  const [userDirectory, setUserDirectory] = useState<DirectoryUserRecord[]>([]);
  const [adminActionLogs, setAdminActionLogs] = useState<AdminActionLogEntry[]>([]);
  const [health, setHealth] = useState<{
    freshRatePercent?: number;
    cityResolutionPercent?: number;
    cacheHitRatioPercent: number;
    activeConnectors: number;
    pendingApprovals: number;
    ssrfProtectionStatus: string;
    pilotMetrics?: {
      orchestrationsTotal: number;
      freshResponses: number;
      alertsDelivered: number;
      planRegenerations: number;
    };
  } | null>(null);

  useEffect(() => {
    fetch('/api/admin/integrations')
      .then((r) => r.json())
      .then((data) => {
        setConnectors(data.connectors || []);
        setCandidates(data.discoveredCandidates || []);
        setLogs(data.requestLogs || []);
        setUserDirectory(data.userDirectory || []);
        setAdminActionLogs(data.adminActionLogs || []);
        setHealth(data.systemHealth || null);
      })
      .catch(() => {});
  }, []);

  if (!canAccessAdmin) {
    return (
      <AppShell
        title="Admin Console"
        subtitle="Restricted to Admin and Demo Admin roles."
      >
        <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-lg mx-auto text-center space-y-4">
          <Lock className="w-8 h-8 text-slate-400 mx-auto" />
          <h2 className="text-lg font-semibold text-slate-900">Admin Access Required</h2>
          <p className="text-xs text-slate-600">
            Your current role (<strong>{currentRole}</strong>) cannot open Admin governance views.
            Switch to <strong>Demo Admin</strong> to inspect actions read-only, or login as Full Admin.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => signInDemoUser('demo_admin')}
              className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-full cursor-pointer"
            >
              Preview as Demo Admin (View Only)
            </button>
            <Link
              href="/login"
              className="px-4 py-2 bg-slate-950 text-white text-xs font-semibold rounded-full"
            >
              Open Login Page
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Admin Console"
      subtitle="Platform health, user roles, action audit log, and API governance."
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
      {currentRole === 'demo_admin' && (
        <div className="mb-5 px-4 py-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-950 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-sky-700 shrink-0" />
            <span>
              <strong>Demo Admin (View-Only):</strong> You can inspect all admin tabs, user roles,
              and action logs. Deleting, removing, or modifying connectors is disabled.
            </span>
          </div>
          <Link href="/login" className="font-semibold underline text-sky-800">
            Switch Role
          </Link>
        </div>
      )}
      {/* Admin Sub-Navigation */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <Link
          href="/admin"
          className="px-4 py-2 text-xs font-semibold bg-emerald-900 text-white rounded-lg"
        >
          Overview & Health
        </Link>
        <Link
          href="/admin/integrations"
          className="px-4 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg"
        >
          API Connector Registry & Discovery ({candidates.filter((c) => c.status === 'pending_admin_approval').length} Pending)
        </Link>
        <Link
          href="/admin/analytics"
          className="px-4 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg"
        >
          Platform & AI Analytics
        </Link>
      </div>

      {/* System Health KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Active API Connectors</div>
          <div
            className="text-3xl font-bold text-slate-900 tabular-nums mt-1"
            style={{ fontFamily: 'var(--font-mono), monospace' }}
          >
            {health?.activeConnectors ?? 4} / {connectors.length || 7}
          </div>
          <div className="text-xs text-slate-500 mt-1">Open-Meteo, Nominatim & CPCB live</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Fresh Telemetry &amp; Cache Ratio</div>
          <div
            className="text-3xl font-bold text-emerald-900 tabular-nums mt-1"
            style={{ fontFamily: 'var(--font-mono), monospace' }}
          >
            {health?.freshRatePercent ?? 0}%{' '}
            <span className="text-sm font-normal text-slate-500">
              (Cache {health?.cacheHitRatioPercent ?? 0}%)
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            City resolve: {health?.cityResolutionPercent ?? 0}% · Alerts sent:{' '}
            {health?.pilotMetrics?.alertsDelivered ?? 0}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Pending API Discovery Approvals</div>
          <div
            className="text-3xl font-bold text-amber-800 tabular-nums mt-1"
            style={{ fontFamily: 'var(--font-mono), monospace' }}
          >
            {candidates.filter((c) => c.status === 'pending_admin_approval').length}
          </div>
          <div className="text-xs text-slate-500 mt-1">Requires admin review before activation</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">SSRF & Secret Protection</div>
          <div className="text-sm font-bold text-emerald-950 mt-2">
            {health?.ssrfProtectionStatus || 'Enforced (HTTPS Allowlist)'}
          </div>
          <div className="text-xs text-slate-500 mt-1">Zero raw API keys sent to client</div>
        </div>
      </div>

      {/* Split: Connector Health Summary + Recent Orchestrator Request Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2
                className="text-base font-bold text-slate-900"
                style={{ fontFamily: 'var(--font-display), sans-serif' }}
              >
                Integrated Environmental Data Providers
              </h2>
              <p className="text-xs text-slate-500">
                Current health, latency, and server-side credential status.
              </p>
            </div>
            <Link
              href="/admin/integrations"
              className="text-xs font-semibold text-emerald-900 hover:underline flex items-center gap-1"
            >
              <span>Manage Connectors</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">Connector</th>
                  <th className="py-2.5 px-3 font-medium">Status</th>
                  <th className="py-2.5 px-3 font-medium text-right">Avg Latency</th>
                  <th className="py-2.5 pl-3 font-medium text-right">24h Requests</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {connectors.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-slate-900">{c.name}</div>
                      <div className="text-slate-500">{c.pricingTier}</div>
                    </td>
                    <td className="py-3 px-3">
                      {c.status === 'healthy' ? (
                        <span className="text-emerald-900 font-medium">Healthy · Active</span>
                      ) : c.status === 'missing_credentials' ? (
                        <span className="text-slate-500">
                          Optional ({c.envKeyName} not set)
                        </span>
                      ) : (
                        <span className="text-amber-800 capitalize">{c.status}</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {c.avgLatencyMs > 0 ? `${c.avgLatencyMs} ms` : '--'}
                    </td>
                    <td className="py-3 pl-3 text-right font-mono tabular-nums text-slate-900">
                      {c.totalRequests24h}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent API Request Telemetry Logs */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h2
            className="text-base font-bold text-slate-900 mb-1"
            style={{ fontFamily: 'var(--font-display), sans-serif' }}
          >
            Recent API Orchestrator Request Log
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Live audit trail of outbound server-side environmental API calls.
          </p>

          <div className="space-y-2.5 max-h-96 overflow-y-auto text-xs">
            {logs.map((log) => (
              <div
                key={log.id}
                className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 truncate">{log.connectorId}</div>
                  <div className="font-mono text-slate-500 truncate">{log.endpoint}</div>
                </div>
                <div className="text-right font-mono tabular-nums shrink-0">
                  <div className="text-emerald-900 font-bold">HTTP {log.status}</div>
                  <div className="text-slate-500">{log.latencyMs} ms</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* User Directory & Action Audit Log (Inspectable by Full Admin & Demo Admin) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2
                className="text-base font-bold text-slate-900 flex items-center gap-2"
                style={{ fontFamily: 'var(--font-display), sans-serif' }}
              >
                <Users className="w-4 h-4 text-sky-700" />
                <span>Platform Users &amp; Roles</span>
              </h2>
              <p className="text-xs text-slate-500">
                All registered user types and permission scopes.
              </p>
            </div>
            <Link href="/login" className="text-xs font-semibold text-sky-700 hover:underline">
              Switch Account →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">User</th>
                  <th className="py-2 px-3 font-medium">Role</th>
                  <th className="py-2 px-3 font-medium">Permissions</th>
                  <th className="py-2 pl-3 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {userDirectory.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold text-slate-900">{u.name}</div>
                      <div className="text-slate-500">{u.email}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 font-mono text-[10px] uppercase">
                        {u.role.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{u.permissions}</td>
                    <td className="py-2.5 pl-3 text-right text-slate-500">{u.lastActive}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h2
            className="text-base font-bold text-slate-900 mb-1"
            style={{ fontFamily: 'var(--font-display), sans-serif' }}
          >
            Admin &amp; User Action Audit
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Tracks allowed and view-only blocked actions across roles.
          </p>
          <div className="space-y-2.5 max-h-80 overflow-y-auto text-xs">
            {adminActionLogs.map((entry) => (
              <div
                key={entry.id}
                className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900">
                    {entry.actorName}{' '}
                    <span className="font-mono text-[10px] text-slate-500">
                      ({entry.actorRole})
                    </span>
                  </div>
                  <div className="text-slate-600">
                    {entry.action} · <span className="font-mono">{entry.target}</span>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                    entry.allowed
                      ? 'bg-emerald-100 text-emerald-900'
                      : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {entry.allowed ? 'Allowed' : 'Blocked'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      </motion.div>
    </AppShell>
  );
}
