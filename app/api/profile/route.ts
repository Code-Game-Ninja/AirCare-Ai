import { NextRequest, NextResponse } from 'next/server';
import { getAppStore, incrementPilotMetric } from '@/lib/database/store';
import { orchestrateEnvironmentalData } from '@/lib/ai/api-orchestrator';
import { buildForecastBackedRoutine } from '@/lib/calculations/planner';
import { getSessionFromRequest } from '@/lib/security/auth';

export async function GET(req: NextRequest) {
  const store = getAppStore();
  const session = getSessionFromRequest(req);
  const userId = session?.userId || store.profile.id;
  const profile = store.userProfiles[userId] || store.profile;
  const routine = store.userRoutines[userId] || store.routine;
  return NextResponse.json({
    profile,
    routine,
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
      const userId = existing?.id || `usr-${Date.now()}`;
      if (!existing) {
        store.userDirectory = [
          {
            id: userId,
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

      store.userProfiles[userId] = {
        ...store.profile,
        name,
        email,
        role,
        city,
        updatedAt: new Date().toISOString(),
      };
      store.profile = store.userProfiles[userId];
      return NextResponse.json({ ok: true, profile: store.profile, userDirectory: store.userDirectory });
    }

    const session = getSessionFromRequest(req);
    const activeUserId = session?.userId || store.profile.id;
    const currentProfile = store.userProfiles[activeUserId] || store.profile;
    const currentRoutine = store.userRoutines[activeUserId] || store.routine;

    if (body.type === 'update_profile' && body.profile) {
      const updated = {
        ...currentProfile,
        ...body.profile,
        updatedAt: new Date().toISOString(),
      };
      store.userProfiles[activeUserId] = updated;
      store.profile = updated;
      return NextResponse.json({ ok: true, profile: updated });
    }

    if (body.type === 'toggle_routine_activity' && body.activityId) {
      const updatedRoutine = {
        ...currentRoutine,
        activities: currentRoutine.activities.map((act) =>
          act.id === body.activityId ? { ...act, completed: !act.completed } : act
        ),
      };
      store.userRoutines[activeUserId] = updatedRoutine;
      store.routine = updatedRoutine;
      return NextResponse.json({ ok: true, routine: updatedRoutine });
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
      const updatedRoutine = {
        ...currentRoutine,
        activities: [...currentRoutine.activities, newAct],
      };
      store.userRoutines[activeUserId] = updatedRoutine;
      store.routine = updatedRoutine;
      return NextResponse.json({ ok: true, routine: updatedRoutine });
    }

    if (body.type === 'regenerate_routine') {
      const city = String(body.city || currentProfile.city);
      const snap = await orchestrateEnvironmentalData(city);
      incrementPilotMetric('planRegenerations', 1);
      const nextRoutine = buildForecastBackedRoutine({
        snapshot: snap,
        profile: currentProfile,
        existingStreakDays: currentRoutine.streakDays,
      });

      store.userRoutines[activeUserId] = nextRoutine;
      store.routine = nextRoutine;
      return NextResponse.json({ ok: true, routine: nextRoutine });
    }

    return NextResponse.json({ error: 'Invalid profile update payload' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update profile' },
      { status: 500 }
    );
  }
}
