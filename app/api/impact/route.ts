import { NextRequest, NextResponse } from 'next/server';
import { getAppStore, incrementPilotMetric } from '@/lib/database/store';
import {
  compareTransportationModes,
  EMISSION_FACTORS_G_PER_KM,
} from '@/lib/calculations/emissions';

export async function GET() {
  const store = getAppStore();
  const totalAvoidedGrams = store.impactLogs.reduce((acc, item) => acc + item.avoidedCo2Grams, 0);

  return NextResponse.json({
    impactLogs: store.impactLogs,
    totalAvoidedGrams,
    communities: store.communities,
    alerts: store.alerts,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const store = getAppStore();

    if (body.action === 'log_impact') {
      const distanceKm = Math.max(0.5, Number(body.distanceKm || 12));
      const baselineKey =
        (body.baselineMode as keyof typeof EMISSION_FACTORS_G_PER_KM) || 'car_petrol';
      const altKey = (body.alternativeMode as keyof typeof EMISSION_FACTORS_G_PER_KM) || 'metro';

      const baseSpec = EMISSION_FACTORS_G_PER_KM[baselineKey] || EMISSION_FACTORS_G_PER_KM.car_petrol;
      const altSpec = EMISSION_FACTORS_G_PER_KM[altKey] || EMISSION_FACTORS_G_PER_KM.metro;

      const baselineCo2Grams = Math.round(distanceKm * baseSpec.co2PerKm);
      const actualCo2Grams = Math.round(distanceKm * altSpec.co2PerKm);
      const avoidedCo2Grams = Math.max(0, baselineCo2Grams - actualCo2Grams);
      const exposureReductionPercent = Math.max(
        0,
        Math.round((1 - altSpec.infiltrationRatio) * 100)
      );

      const newEntry = {
        id: `imp-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        activityType: 'commute_switch' as const,
        title: String(
          body.title || `Switched ${distanceKm} km trip from ${baseSpec.label} to ${altSpec.label}`
        ),
        baselineMode: `${baseSpec.label} (${baseSpec.co2PerKm} g/km)`,
        alternativeMode: `${altSpec.label} (${altSpec.co2PerKm} g/km)`,
        distanceKm,
        baselineCo2Grams,
        actualCo2Grams,
        avoidedCo2Grams,
        exposureReductionPercent,
        methodologyNote: `Distance (${distanceKm} km) × (${baseSpec.co2PerKm} - ${altSpec.co2PerKm} g CO2/km).`,
      };

      store.impactLogs = [newEntry, ...store.impactLogs];
      return NextResponse.json({
        ok: true,
        entry: newEntry,
        impactLogs: store.impactLogs,
      });
    }

    if (body.action === 'toggle_community' && body.communityId) {
      store.communities = store.communities.map((c) => {
        if (c.id !== body.communityId) return c;
        const nextJoined = !c.joined;
        return {
          ...c,
          joined: nextJoined,
          participantsCount: nextJoined ? c.participantsCount + 1 : c.participantsCount - 1,
        };
      });
      return NextResponse.json({ ok: true, communities: store.communities });
    }

    if (body.action === 'mark_alert_read' && body.alertId) {
      store.alerts = store.alerts.map((a) => (a.id === body.alertId ? { ...a, read: true } : a));
      return NextResponse.json({ ok: true, alerts: store.alerts });
    }

    if (body.action === 'create_alert') {
      const city = String(body.city || store.profile.city);
      const title = String(body.title || 'Custom PM2.5 Threshold Alert Triggered');
      const pm25Value = body.pm25Value !== undefined ? Number(body.pm25Value) : undefined;
      const thresholdPm25 =
        body.thresholdPm25 !== undefined ? Number(body.thresholdPm25) : undefined;
      const nowMs = Date.now();

      // Guard against duplicate alerts within a 60-second window unless forced
      const recentDuplicate = !body.forceCreate && store.alerts.find(
        (existing) =>
          existing.city.toLowerCase() === city.toLowerCase() &&
          existing.title === title &&
          nowMs - new Date(existing.timestamp).getTime() < 60_000
      );

      if (recentDuplicate) {
        return NextResponse.json({
          ok: true,
          deduplicated: true,
          alert: recentDuplicate,
          alerts: store.alerts,
        });
      }

      const severity =
        body.severity === 'critical' || body.severity === 'info' ? body.severity : 'warning';

      incrementPilotMetric('alertsDelivered', 1);
      const newAlert = {
        id: `al-${nowMs}`,
        type: 'level_change' as const,
        severity: severity as 'info' | 'warning' | 'critical',
        title,
        message: String(
          body.message || 'Ambient PM2.5 exceeded your configured notification threshold.'
        ),
        city,
        aqiValue: Number(body.aqiValue || 0),
        pm25Value,
        thresholdPm25,
        source: String(body.source || 'Verified Telemetry Monitor'),
        observedAt: String(body.observedAt || new Date(nowMs).toISOString()),
        verificationStatus: body.verificationStatus || 'observed',
        recommendedAction: String(
          body.recommendedAction ||
            'Seal windows and run True HEPA H13 filtration; wear an N95 mask outdoors.'
        ),
        timestamp: new Date(nowMs).toISOString(),
        read: false,
        actionLabel: 'Inspect Dashboard',
        actionHref: '/dashboard',
      };
      store.alerts = [newAlert, ...store.alerts];
      return NextResponse.json({ ok: true, alert: newAlert, alerts: store.alerts });
    }

    if (body.action === 'compare_transport') {
      const options = compareTransportationModes({
        distanceKm: Number(body.distanceKm || 12),
        outdoorAqi: Number(body.outdoorAqi || 280),
        outdoorPm25: Number(body.outdoorPm25 || 155),
      });
      return NextResponse.json({ ok: true, options });
    }

    return NextResponse.json({ error: 'Unknown impact action' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to process impact request' },
      { status: 500 }
    );
  }
}
