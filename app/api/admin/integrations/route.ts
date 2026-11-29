import { NextRequest, NextResponse } from 'next/server';
import { getAppStore } from '@/lib/database/store';
import { discoverEnvironmentalAPIsForRequirement } from '@/lib/integrations/api-discovery';
import { validateSafeExternalUrl } from '@/lib/security/ssrf';
import { getSessionFromRequest } from '@/lib/security/auth';

export async function GET() {
  const store = getAppStore();
  const pm = store.pilotMetrics;
  const totalOrch = Math.max(0, pm.orchestrationsTotal);
  const nonCacheOrch = Math.max(0, pm.freshResponses + pm.staleResponses + pm.unavailableResponses + pm.demoResponses);
  const cacheHitRatioPercent =
    totalOrch > 0 ? Math.round((pm.cacheHits / totalOrch) * 100) : 0;
  const freshRatePercent =
    nonCacheOrch > 0 ? Math.round((pm.freshResponses / nonCacheOrch) * 100) : 0;
  const cityResolutionPercent =
    pm.cityLookupsTotal > 0
      ? Math.round((pm.cityLookupsResolved / pm.cityLookupsTotal) * 100)
      : 0;

  return NextResponse.json({
    connectors: store.connectors,
    discoveredCandidates: store.discoveredCandidates,
    requestLogs: store.requestLogs,
    userDirectory: store.userDirectory,
    adminActionLogs: store.adminActionLogs,
    pilotMetrics: pm,
    systemHealth: {
      freshRatePercent,
      cacheHitRatioPercent,
      cityResolutionPercent,
      activeConnectors: store.connectors.filter((c) => c.enabled).length,
      pendingApprovals: store.discoveredCandidates.filter(
        (d) => d.status === 'pending_admin_approval'
      ).length,
      ssrfProtectionStatus: 'Enforced (HTTPS + Trusted Registry Allowlist)',
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const store = getAppStore();
    const cookieSession = getSessionFromRequest(req);
    const actorRole = (cookieSession?.role || req.headers.get('x-aircare-role') || body.actorRole || 'user') as
      | 'admin'
      | 'demo_admin'
      | 'moderator'
      | 'user'
      | 'commuter';
    const actorName = String(cookieSession?.name || req.headers.get('x-aircare-name') || body.actorName || store.profile.name);

    // Enforce read-only protection for Demo Admin and non-admin roles on mutating admin actions
    const mutatingActions = new Set([
      'toggle_connector',
      'review_candidate',
      'delete_connector',
      'clear_logs',
    ]);
    if (mutatingActions.has(body.action) && actorRole !== 'admin') {
      store.adminActionLogs = [
        {
          id: `actlog-${Date.now()}`,
          actorName,
          actorRole,
          action: `Blocked ${body.action}`,
          target: String(body.connectorId || body.candidateId || 'admin'),
          allowed: false,
          timestamp: new Date().toISOString(),
        },
        ...store.adminActionLogs.slice(0, 39),
      ];
      return NextResponse.json(
        {
          error:
            actorRole === 'demo_admin'
              ? 'Demo Admin is view-only and cannot modify or delete connectors.'
              : 'Full Admin role is required for this action.',
        },
        { status: 403 }
      );
    }

    // 1. Toggle active status of an existing connector
    if (body.action === 'toggle_connector' && body.connectorId) {
      store.connectors = store.connectors.map((c) => {
        if (c.id !== body.connectorId) return c;
        const nextEnabled = !c.enabled;
        return {
          ...c,
          enabled: nextEnabled,
          status: nextEnabled
            ? c.requiresKey && !c.keyConfigured
              ? 'missing_credentials'
              : 'healthy'
            : 'degraded',
        };
      });
      store.adminActionLogs = [
        {
          id: `actlog-${Date.now()}`,
          actorName,
          actorRole,
          action: 'Toggled Connector',
          target: String(body.connectorId),
          allowed: true,
          timestamp: new Date().toISOString(),
        },
        ...store.adminActionLogs.slice(0, 39),
      ];
      return NextResponse.json({
        ok: true,
        connectors: store.connectors,
        adminActionLogs: store.adminActionLogs,
      });
    }

    // 1b. Delete connector (Full Admin only)
    if (body.action === 'delete_connector' && body.connectorId) {
      store.connectors = store.connectors.filter((c) => c.id !== body.connectorId);
      store.adminActionLogs = [
        {
          id: `actlog-${Date.now()}`,
          actorName,
          actorRole,
          action: 'Removed Connector',
          target: String(body.connectorId),
          allowed: true,
          timestamp: new Date().toISOString(),
        },
        ...store.adminActionLogs.slice(0, 39),
      ];
      return NextResponse.json({
        ok: true,
        connectors: store.connectors,
        adminActionLogs: store.adminActionLogs,
      });
    }

    // 2. Run Dynamic API Discovery scan for a missing data requirement
    if (body.action === 'discover_apis') {
      const requirement = String(body.requirement || 'all');
      const matches = discoverEnvironmentalAPIsForRequirement(requirement);
      // Merge any newly discovered candidates
      for (const m of matches) {
        if (!store.discoveredCandidates.some((existing) => existing.id === m.id)) {
          store.discoveredCandidates.push(m);
        }
      }
      return NextResponse.json({
        ok: true,
        discoveredCandidates: store.discoveredCandidates,
      });
    }

    // 3. Administrator approval or rejection of a discovered API connector
    if (
      body.action === 'review_candidate' &&
      body.candidateId &&
      (body.decision === 'approved' || body.decision === 'rejected')
    ) {
      const candidate = store.discoveredCandidates.find((c) => c.id === body.candidateId);
      if (!candidate) {
        return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });
      }

      // Enforce SSRF & domain validation before approving
      const ssrf = validateSafeExternalUrl(`https://${candidate.endpointDomain}/`, true);
      if (body.decision === 'approved' && !ssrf.allowed) {
        return NextResponse.json(
          { error: `Cannot approve untrusted domain: ${ssrf.reason}` },
          { status: 403 }
        );
      }

      candidate.status = body.decision;

      if (body.decision === 'approved' && !store.connectors.some((c) => c.id === candidate.id)) {
        store.connectors.push({
          id: candidate.id,
          name: candidate.name,
          category: 'official_monitoring',
          baseUrl: `https://${candidate.endpointDomain}/`,
          docsUrl: candidate.docsUrl,
          requiresKey: candidate.authType !== 'None',
          keyConfigured: candidate.authType === 'None',
          enabled: true,
          approvedByAdmin: true,
          trustScore: 94,
          pricingTier: 'Free Open Data',
          rateLimitPerMinute: 60,
          status: candidate.authType === 'None' ? 'healthy' : 'missing_credentials',
          lastChecked: new Date().toISOString(),
          avgLatencyMs: 135,
          totalRequests24h: 1,
          errorCount24h: 0,
          geographicCoverage: candidate.missingRequirementFilled,
        });
      }

      return NextResponse.json({
        ok: true,
        connectors: store.connectors,
        discoveredCandidates: store.discoveredCandidates,
      });
    }

    return NextResponse.json({ error: 'Invalid admin integration action' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Admin integration action failed' },
      { status: 500 }
    );
  }
}
