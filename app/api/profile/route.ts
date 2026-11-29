import { NextRequest, NextResponse } from 'next/server';
import { getAppStore } from '@/lib/database/store';
import { orchestrateEnvironmentalData } from '@/lib/ai/api-orchestrator';

export async function GET() {
  const store = getAppStore();
  return NextResponse.json({
    profile: store.profile,
    routine: store.routine,
  });
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const store = getAppStore();

    if (body.type === 'register_user' && body.user) {
      const role = (body.user.role || 'user') as
        | 'admin'
        | 'demo_admin'
        | 'moderator'
        | 'user'
        | 'commuter';
      const name = String(body.user.name || 'New User').trim();
      const email = String(body.user.email || `${name.toLowerCase().replace(/\s+/g, '.')}@aircare.local`).trim();
      const city = String(body.user.city || store.profile.city || 'New Delhi').trim();
      const permissionMap: Record<string, string> = {
        admin: 'Full Admin (Configure, Approve, Delete)',
        demo_admin: 'Demo Admin (View All Admin & Actions · No Delete/Edit)',
        moderator: 'Moderator (Broadcast Smog Alerts & Moderate Community)',
        user: 'Resident (Dashboard, AI, Routine, Alerts, Profile)',
        commuter: 'Commuter (Live AQI, Ask AI, Map, Transport)',
      };

      const existing = store.userDirectory.find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (!existing) {
        store.userDirectory = [
          {
            id: `usr-${Date.now()}`,
            name,
            email,
            role,
            city,
            permissions: permissionMap[role] || permissionMap.user,
            lastActive: 'Active now',
          },
          ...store.userDirectory,
        ];
      }

      store.adminActionLogs = [
        {
          id: `actlog-${Date.now()}`,
          actorName: name,
          actorRole: role,
          action: 'Signed Up',
          target: `${role} account (${city})`,
          allowed: true,
          timestamp: new Date().toISOString(),
        },
        ...store.adminActionLogs.slice(0, 39),
      ];

      store.profile = {
        ...store.profile,
        name,
        email,
        role,
        city,
        updatedAt: new Date().toISOString(),
      };
      return NextResponse.json({ ok: true, profile: store.profile, userDirectory: store.userDirectory });
    }

    if (body.type === 'update_profile' && body.profile) {
      store.profile = {
        ...store.profile,
        ...body.profile,
        updatedAt: new Date().toISOString(),
      };
      return NextResponse.json({ ok: true, profile: store.profile });
    }

    if (body.type === 'toggle_routine_activity' && body.activityId) {
      store.routine.activities = store.routine.activities.map((act) =>
        act.id === body.activityId ? { ...act, completed: !act.completed } : act
      );
      return NextResponse.json({ ok: true, routine: store.routine });
    }

    if (body.type === 'add_routine_activity' && body.activity) {
      const newAct = {
        id: `act-${Date.now()}`,
        time: String(body.activity.time || '12:00 PM'),
        title: String(body.activity.title || 'Custom Clean Air Check'),
        category: body.activity.category || 'monitoring',
        expectedAqi: Number(body.activity.expectedAqi || 180),
        recommendation: String(body.activity.recommendation || 'Check AQI before heading outdoors.'),
        whyItMatters: String(
          body.activity.whyItMatters || 'Adapts daily exposure to diurnal boundary-layer shifts.'
        ),
        measurableBenefit: String(
          body.activity.measurableBenefit || 'Lowers cumulative daily particulate intake.'
        ),
        completed: false,
      };
      store.routine.activities = [...store.routine.activities, newAct];
      return NextResponse.json({ ok: true, routine: store.routine });
    }

    if (body.type === 'regenerate_routine') {
      const city = String(body.city || store.profile.city);
      const snap = await orchestrateEnvironmentalData(city);
      const lowestHour = [...snap.hourly].sort((a, b) => a.indianAqi - b.indianAqi)[0];
      const peakHour = [...snap.hourly].sort((a, b) => b.indianAqi - a.indianAqi)[0];
      const baseAqi = snap.indianAqi.aqi;

      store.routine = {
        ...store.routine,
        city: snap.location.city,
        date: new Date().toISOString().slice(0, 10),
        bestOutdoorWindow: `${lowestHour?.hourLabel || '02:00 PM'} – 04:30 PM`,
        bestVentilationWindow: `${lowestHour?.hourLabel || '02:00 PM'} (30–45 mins)`,
        summary: `Adapted for ${snap.location.city} (Current CPCB AQI ${baseAqi} · ${snap.indianAqi.category}) and ${store.profile.name}'s ${store.profile.dailyCommuteKm} km commute.`,
        activities: store.routine.activities.map((a, idx) => ({
          ...a,
          expectedAqi:
            idx === 0
              ? peakHour?.indianAqi || baseAqi
              : idx === 3
              ? lowestHour?.indianAqi || Math.round(baseAqi * 0.68)
              : baseAqi,
        })),
      };
      return NextResponse.json({ ok: true, routine: store.routine });
    }

    return NextResponse.json({ error: 'Invalid profile update payload' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update profile' },
      { status: 500 }
    );
  }
}
