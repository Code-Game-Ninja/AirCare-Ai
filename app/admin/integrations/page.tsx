'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import Link from 'next/link';
import {
  Search,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Power,
  Eye,
  Lock,
  Trash2,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useAirCare } from '@/components/layout/AirCareProvider';
import { APIConnectorConfig, DiscoveredAPICandidate } from '@/types';

export default function AdminIntegrationsPage() {
  const { currentRole, canAccessAdmin, canMutateAdmin, profile, signInDemoUser } = useAirCare();
  const [connectors, setConnectors] = useState<APIConnectorConfig[]>([]);
  const [candidates, setCandidates] = useState<DiscoveredAPICandidate[]>([]);
  const [discoveryQuery, setDiscoveryQuery] = useState('');
  const [scanning, setScanning] = useState(false);
  const [guardNotice, setGuardNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/integrations')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) {
          setConnectors(data.connectors || []);
          setCandidates(data.discoveredCandidates || []);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleToggleConnector = async (connectorId: string) => {
    setGuardNotice(null);
    const res = await fetch('/api/admin/integrations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-aircare-role': currentRole,
        'x-aircare-name': profile?.name || '',
      },
      body: JSON.stringify({ action: 'toggle_connector', connectorId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setGuardNotice(data.error || 'View-only mode: action blocked.');
      return;
    }
    setConnectors(data.connectors || []);
  };

  const handleDeleteConnector = async (connectorId: string) => {
    setGuardNotice(null);
    const res = await fetch('/api/admin/integrations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-aircare-role': currentRole,
        'x-aircare-name': profile?.name || '',
      },
      body: JSON.stringify({ action: 'delete_connector', connectorId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setGuardNotice(data.error || 'Delete is blocked for Demo Admin.');
      return;
    }
    setConnectors(data.connectors || []);
  };

  const handleDiscoveryScan = async (e: React.FormEvent) => {
    e.preventDefault();
    setScanning(true);
    try {
      const res = await fetch('/api/admin/integrations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-aircare-role': currentRole,
        },
        body: JSON.stringify({
          action: 'discover_apis',
          requirement: discoveryQuery.trim() || 'all',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setCandidates(data.discoveredCandidates || []);
      }
    } finally {
      setScanning(false);
    }
  };

  const handleReviewCandidate = async (
    candidateId: string,
    decision: 'approved' | 'rejected'
  ) => {
    setGuardNotice(null);
    const res = await fetch('/api/admin/integrations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-aircare-role': currentRole,
        'x-aircare-name': profile?.name || '',
      },
      body: JSON.stringify({
        action: 'review_candidate',
        candidateId,
        decision,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setGuardNotice(data.error || 'View-only mode: approval/rejection blocked.');
      return;
    }
    setConnectors(data.connectors || []);
    setCandidates(data.discoveredCandidates || []);
  };

  if (!canAccessAdmin) {
    return (
      <AppShell title="API Integrations" subtitle="Admin or Demo Admin role required.">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-lg mx-auto text-center space-y-4">
          <Lock className="w-8 h-8 text-slate-400 mx-auto" />
          <h2 className="text-lg font-semibold text-slate-900">Admin Access Required</h2>
          <p className="text-xs text-slate-600">
            Switch to Demo Admin (view-only) or Full Admin to view API connectors.
          </p>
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
      title="API Connectors & Discovery"
      subtitle="Inspect environmental API connectors and discovery status."
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
      {!canMutateAdmin && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-950 flex items-center gap-2">
          <Eye className="w-4 h-4 text-sky-700 shrink-0" />
          <span>
            <strong>Demo Admin (View Only):</strong> You can scan and inspect all connectors, but
            toggling, approving, rejecting, and removing are disabled.
          </span>
        </div>
      )}
      {guardNotice && (
        <div className="mb-4 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          {guardNotice}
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
          className="px-4 py-2 text-xs font-semibold bg-emerald-900 text-white rounded-lg"
        >
          API Connector Registry & Discovery
        </Link>
        <Link
          href="/admin/analytics"
          className="px-4 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg"
        >
          Platform & AI Analytics
        </Link>
      </div>

      {/* Section 1: Dynamic API Discovery & Administrator Approval Workflow */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 mb-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <div className="text-xs font-semibold text-emerald-900 mb-1">
              Dynamic API Discovery Engine (SSRF-Protected)
            </div>
            <h2
              className="text-lg font-bold text-slate-900"
              style={{ fontFamily: 'var(--font-display), sans-serif' }}
            >
              Discover & Approve Trusted Environmental Data Connectors
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 max-w-2xl">
              When the AI encounters a specialized data requirement (e.g., satellite crop-residue
              fire plumes or hyperlocal CPCB bulletins), it evaluates official documentation,
              authentication, rate limits, licensing, and SSRF allowlists—then queues the connector
              here for mandatory Administrator approval.
            </p>
          </div>

          <form onSubmit={handleDiscoveryScan} className="flex items-center gap-2">
            <input
              type="text"
              value={discoveryQuery}
              onChange={(e) => setDiscoveryQuery(e.target.value)}
              placeholder="e.g. NASA fire plumes, CPCB, sensors..."
              aria-label="Search trusted API catalog for missing data requirement"
              className="w-60 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            />
            <button
              type="submit"
              disabled={scanning}
              className="px-4 py-2 bg-emerald-900 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{scanning ? 'Scanning Catalog...' : 'Scan Trusted API Directory'}</span>
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {candidates.map((cand) => (
            <div
              key={cand.id}
              className="p-5 bg-slate-50 border border-slate-200 rounded-xl flex flex-col justify-between"
            >
              <div>
                <div className="flex items-baseline justify-between gap-2 text-xs text-slate-500 mb-1.5">
                  <span>{cand.provider}</span>
                  <span className="font-mono text-emerald-900">
                    {cand.ssrfVerified ? 'SSRF Verified' : 'Blocked'}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-900 mb-1.5">{cand.name}</h3>
                <p className="text-xs text-slate-700 leading-relaxed mb-3">
                  <strong>Fills Requirement:</strong> {cand.missingRequirementFilled}
                </p>

                <div className="space-y-1 text-xs text-slate-600 mb-4">
                  <div>
                    <strong>Endpoint Host:</strong>{' '}
                    <span className="font-mono">{cand.endpointDomain}</span>
                  </div>
                  <div>
                    <strong>Auth & Limits:</strong> {cand.authType} · {cand.pricingAndLimits}
                  </div>
                  <div>
                    <strong>License:</strong> {cand.licenseType}
                  </div>
                  <div>
                    <strong>Trust Audit:</strong> {cand.trustEvaluation}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                {cand.status === 'pending_admin_approval' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleReviewCandidate(cand.id, 'approved')}
                      disabled={!canMutateAdmin}
                      title={!canMutateAdmin ? 'Disabled for Demo Admin (view-only)' : 'Approve connector'}
                      className="flex-1 py-1.5 px-3 bg-emerald-900 hover:bg-emerald-800 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{canMutateAdmin ? 'Approve & Register' : 'View Only'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReviewCandidate(cand.id, 'rejected')}
                      disabled={!canMutateAdmin}
                      title={!canMutateAdmin ? 'Disabled for Demo Admin (view-only)' : 'Reject connector'}
                      className="py-1.5 px-3 bg-white hover:bg-red-50 disabled:opacity-45 disabled:cursor-not-allowed text-slate-700 hover:text-red-800 border border-slate-200 text-xs font-semibold rounded-lg transition-colors"
                    >
                      Reject
                    </button>
                  </>
                ) : (
                  <span className="text-xs font-semibold text-emerald-900 capitalize">
                    Status: {cand.status.replace(/_/g, ' ')}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 2: Registered API Connectors Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2
          className="text-lg font-bold text-slate-900 mb-1"
          style={{ fontFamily: 'var(--font-display), sans-serif' }}
        >
          Registered Integration Connectors ({connectors.length})
        </h2>
        <p className="text-xs text-slate-500 mb-5">
          Enable or disable connectors in the API Orchestrator. Private environment credentials are
          verified server-side and never displayed in the browser.
        </p>

        <div className="space-y-4">
          {connectors.map((conn) => (
            <div
              key={conn.id}
              className="p-4 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">{conn.name}</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-600">{conn.pricingTier}</span>
                  <span className="text-slate-400">·</span>
                  <span className="font-mono text-slate-500 tabular-nums">
                    Trust Score: {conn.trustScore}/100
                  </span>
                </div>
                <div className="text-slate-600">
                  <strong>Coverage:</strong> {conn.geographicCoverage}
                </div>
                <div className="text-slate-500 font-mono">
                  Endpoint: {conn.baseUrl} · Rate Limit: {conn.rateLimitPerMinute} req/min · Env
                  Key: {conn.requiresKey ? `${conn.envKeyName} (${conn.keyConfigured ? 'Configured' : 'Not Set'})` : 'Not Required (Free Open API)'}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleConnector(conn.id)}
                  disabled={!canMutateAdmin}
                  title={!canMutateAdmin ? 'Disabled in Demo Admin view-only mode' : 'Toggle connector'}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed ${
                    conn.enabled
                      ? 'bg-emerald-50 text-emerald-950 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>
                    {canMutateAdmin
                      ? conn.enabled
                        ? 'Enabled (Pause)'
                        : 'Disabled (Enable)'
                      : conn.enabled
                      ? 'Enabled (View Only)'
                      : 'Disabled (View Only)'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteConnector(conn.id)}
                  disabled={!canMutateAdmin}
                  title={!canMutateAdmin ? 'Demo Admin cannot delete connectors' : 'Remove connector'}
                  className="p-2 text-xs font-semibold rounded-lg border border-slate-200 text-slate-500 hover:text-red-700 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      </motion.div>
    </AppShell>
  );
}
