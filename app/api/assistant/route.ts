import { NextRequest, NextResponse } from 'next/server';
import { runEnvironmentalAIAgent } from '@/lib/ai/agent';
import { getAppStore } from '@/lib/database/store';
import { checkRateLimit } from '@/lib/security/ssrf';

export async function GET() {
  const store = getAppStore();
  return NextResponse.json({
    savedRecommendations: store.savedRecommendations,
  });
}

export async function POST(req: NextRequest) {
  const clientIp = req.headers.get('x-forwarded-for') || 'local';
  const rate = checkRateLimit(`ai-${clientIp}`, 40, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'AI Assistant rate limit reached. Please try again in a minute.' },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();

    // Action 1: Save a recommendation
    if (body.action === 'save_recommendation') {
      const store = getAppStore();
      const rec = {
        id: `rec-${Date.now()}`,
        title: String(body.title || 'Clean Air Recommendation'),
        action: String(body.recommendationAction || body.description || ''),
        howItHelps: String(body.howItHelps || 'Reduces particulate inhalation exposure.'),
        measurableImpact: String(body.measurableImpact || 'Measurable PM2.5 exposure reduction.'),
        priority: (body.priority === 'Medium' || body.priority === 'Low' ? body.priority : 'High') as
          | 'High'
          | 'Medium'
          | 'Low',
        city: String(body.city || store.profile.city),
        savedAt: new Date().toISOString(),
      };
      store.savedRecommendations = [rec, ...store.savedRecommendations];
      return NextResponse.json({ ok: true, saved: rec, all: store.savedRecommendations });
    }

    // Action 1b: Delete a saved recommendation (blocked for demo_admin)
    if (body.action === 'delete_recommendation' && body.id) {
      const actorRole = req.headers.get('x-aircare-role') || body.actorRole || 'admin';
      if (actorRole === 'demo_admin') {
        return NextResponse.json(
          { error: 'Demo Admin is view-only and cannot delete saved items.' },
          { status: 403 }
        );
      }
      const store = getAppStore();
      store.savedRecommendations = store.savedRecommendations.filter((r) => r.id !== body.id);
      return NextResponse.json({ ok: true, all: store.savedRecommendations });
    }

    // Action 2: Run tool-calling Environmental AI Assistant
    const prompt = String(body.prompt || '').trim();
    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required.' }, { status: 400 });
    }

    const city = typeof body.city === 'string' ? body.city : undefined;
    const lat = typeof body.lat === 'number' && Number.isFinite(body.lat) ? body.lat : undefined;
    const lon = typeof body.lon === 'number' && Number.isFinite(body.lon) ? body.lon : undefined;
    const history = Array.isArray(body.history)
      ? body.history
          .filter(
            (h: unknown): h is { role: 'user' | 'assistant'; text: string } =>
              Boolean(h && typeof h === 'object' && 'role' in h && 'text' in h)
          )
          .slice(-8)
      : [];
    const response = await runEnvironmentalAIAgent({ prompt, city, lat, lon, history });
    return NextResponse.json(response);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'An error occurred while running the environmental AI assistant.',
      },
      { status: 500 }
    );
  }
}
