import { NextRequest, NextResponse } from 'next/server';
import { getAppStore } from '@/lib/database/store';
import {
  COOKIE_NAME,
  getSessionFromRequest,
  hashPassword,
  signSessionToken,
  verifyPassword,
} from '@/lib/security/auth';
import { UserRole } from '@/types';

const DEMO_USERS: Record<UserRole, { id: string; name: string; email: string }> = {
  admin: { id: 'usr-arjun-mehta', name: 'Arjun Mehta', email: 'arjun.mehta@aircare.local' },
  demo_admin: { id: 'usr-demo-admin', name: 'Priya Nair (Demo Admin)', email: 'demo.admin@aircare.local' },
  moderator: { id: 'usr-mod-1', name: 'Kabir Sen', email: 'kabir.mod@aircare.local' },
  user: { id: 'usr-resident-1', name: 'Rohan Sharma', email: 'rohan.resident@aircare.local' },
  commuter: { id: 'usr-commuter-1', name: 'Ananya Verma', email: 'ananya.commuter@aircare.local' },
};

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ authenticated: false, session: null });
  }
  return NextResponse.json({ authenticated: true, session });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const store = getAppStore();
    const action = String(body.action || '');

    if (action === 'logout') {
      const res = NextResponse.json({ ok: true, authenticated: false });
      res.cookies.delete(COOKIE_NAME);
      return res;
    }

    if (action === 'demo_signin') {
      const role = (body.role || 'user') as UserRole;
      const preset = DEMO_USERS[role] || DEMO_USERS.user;
      const name = String(body.name || preset.name).trim();
      const email = String(body.email || preset.email).trim().toLowerCase();
      const token = signSessionToken({
        userId: preset.id,
        name,
        email,
        role,
        isDemo: true,
      });

      const res = NextResponse.json({
        ok: true,
        session: { userId: preset.id, name, email, role, isDemo: true },
      });
      res.cookies.set(COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 86400,
      });
      return res;
    }

    if (action === 'signup') {
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const name = String(body.name || 'New Resident').trim();
      const city = String(body.city || 'New Delhi').trim();
      const role = (body.role === 'commuter' ? 'commuter' : 'user') as UserRole;

      if (!email || !email.includes('@')) {
        return NextResponse.json({ error: 'Valid email is required.' }, { status: 400 });
      }
      if (password.length < 6) {
        return NextResponse.json(
          { error: 'Password must be at least 6 characters.' },
          { status: 400 }
        );
      }
      if (store.accounts[email]) {
        return NextResponse.json({ error: 'Account already exists for this email.' }, { status: 409 });
      }

      const userId = `usr-${Date.now()}`;
      store.accounts[email] = {
        id: userId,
        name,
        email,
        role,
        passwordHash: hashPassword(password),
        city,
        createdAt: new Date().toISOString(),
      };

      // Clone clean private profile & routine isolated to this userId
      store.userProfiles[userId] = {
        ...store.profile,
        id: userId,
        name,
        email,
        role,
        city,
        updatedAt: new Date().toISOString(),
      };
      store.userRoutines[userId] = {
        ...store.routine,
        city,
      };

      const token = signSessionToken({ userId, name, email, role, isDemo: false });
      const res = NextResponse.json({
        ok: true,
        session: { userId, name, email, role, isDemo: false },
        profile: store.userProfiles[userId],
      });
      res.cookies.set(COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 86400,
      });
      return res;
    }

    if (action === 'login') {
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const account = store.accounts[email];
      if (!account || !verifyPassword(password, account.passwordHash)) {
        return NextResponse.json(
          { error: 'Invalid email or password.' },
          { status: 401 }
        );
      }

      const token = signSessionToken({
        userId: account.id,
        name: account.name,
        email: account.email,
        role: account.role,
        isDemo: false,
      });

      const res = NextResponse.json({
        ok: true,
        session: {
          userId: account.id,
          name: account.name,
          email: account.email,
          role: account.role,
          isDemo: false,
        },
        profile: store.userProfiles[account.id] || store.profile,
      });
      res.cookies.set(COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 86400,
      });
      return res;
    }

    if (action === 'export_account') {
      const session = getSessionFromRequest(req);
      const userId = session?.userId || store.profile.id;
      const profile = store.userProfiles[userId] || store.profile;
      const routine = store.userRoutines[userId] || store.routine;
      return NextResponse.json({
        exportedAt: new Date().toISOString(),
        account: session || { userId, role: profile.role, isDemo: true },
        profile,
        routine,
        savedRecommendations: store.savedRecommendations,
        impactLogs: store.impactLogs,
      });
    }

    if (action === 'delete_account') {
      const session = getSessionFromRequest(req);
      if (!session || session.isDemo) {
        return NextResponse.json(
          { error: 'Demo accounts cannot be permanently deleted; sign up with a real account to test deletion.' },
          { status: 403 }
        );
      }
      delete store.accounts[session.email.toLowerCase()];
      delete store.userProfiles[session.userId];
      delete store.userRoutines[session.userId];
      const res = NextResponse.json({ ok: true, deleted: true });
      res.cookies.delete(COOKIE_NAME);
      return res;
    }

    return NextResponse.json({ error: 'Unknown auth action' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Authentication request failed' },
      { status: 500 }
    );
  }
}
