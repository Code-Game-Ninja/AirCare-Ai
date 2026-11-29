/**
 * SSRF Protection, Trusted Domain Allowlist, and Rate Limiter
 */

export const TRUSTED_ENVIRONMENTAL_DOMAINS: ReadonlySet<string> = new Set([
  'air-quality-api.open-meteo.com',
  'api.open-meteo.com',
  'nominatim.openstreetmap.org',
  'api.openaq.org',
  'api.waqi.info',
  'api.weatherapi.com',
  'app.cpcbccr.com',
  'cpcb.nic.in',
  'firms.modaps.eosdis.nasa.gov',
  'api.openweathermap.org',
]);

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
  /^169\.254\./,
  /^0\.0\.0\.0$/,
  /^\[?::1\]?$/,
  /^\[?fc00:/i,
  /^\[?fe80:/i,
  /\.internal$/i,
  /\.local$/i,
];

export interface SSRFValidationResult {
  allowed: boolean;
  hostname: string;
  reason: string;
}

/**
 * Validates any outgoing URL against SSRF vectors and the trusted provider allowlist.
 * Never executes arbitrary URLs supplied by an AI model or untrusted external content.
 */
export function validateSafeExternalUrl(
  rawUrl: string,
  requireAllowlist = true
): SSRFValidationResult {
  try {
    const parsed = new URL(rawUrl);

    if (parsed.protocol !== 'https:') {
      return {
        allowed: false,
        hostname: parsed.hostname,
        reason: `Rejected non-HTTPS protocol (${parsed.protocol}). Only HTTPS is permitted.`,
      };
    }

    const host = parsed.hostname.toLowerCase();
    for (const pattern of PRIVATE_HOST_PATTERNS) {
      if (pattern.test(host)) {
        return {
          allowed: false,
          hostname: host,
          reason: `SSRF Protection: Blocked private/loopback address (${host}).`,
        };
      }
    }

    if (requireAllowlist && !TRUSTED_ENVIRONMENTAL_DOMAINS.has(host)) {
      return {
        allowed: false,
        hostname: host,
        reason: `Domain "${host}" is not in the approved environmental integration registry.`,
      };
    }

    return {
      allowed: true,
      hostname: host,
      reason: 'Verified HTTPS domain in trusted allowlist.',
    };
  } catch {
    return {
      allowed: false,
      hostname: '',
      reason: 'Malformed URL string.',
    };
  }
}

/**
 * Fetch wrapper with SSRF verification, AbortController timeout, and safe JSON parsing.
 */
export async function safeExternalFetch<T>(
  url: string,
  options: RequestInit & { timeoutMs?: number } = {}
): Promise<{ ok: boolean; data: T | null; status: number; latencyMs: number; error?: string }> {
  const start = Date.now();
  const check = validateSafeExternalUrl(url, true);
  if (!check.allowed) {
    return {
      ok: false,
      data: null,
      status: 403,
      latencyMs: Date.now() - start,
      error: check.reason,
    };
  }

  const timeoutMs = options.timeoutMs ?? 4500;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'AirCareAI-Environmental-Platform/1.0',
        ...(options.headers || {}),
      },
    });
    clearTimeout(timer);
    const latencyMs = Date.now() - start;

    if (!response.ok) {
      return {
        ok: false,
        data: null,
        status: response.status,
        latencyMs,
        error: `Upstream provider HTTP ${response.status}`,
      };
    }

    const data = (await response.json()) as T;
    return {
      ok: true,
      data,
      status: response.status,
      latencyMs,
    };
  } catch (err) {
    clearTimeout(timer);
    return {
      ok: false,
      data: null,
      status: 504,
      latencyMs: Date.now() - start,
      error: err instanceof Error ? err.message : 'Network request timed out',
    };
  }
}

/**
 * In-memory token-bucket rate limiter per client key
 */
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests = 60, windowMs = 60_000): {
  allowed: boolean;
  remaining: number;
  resetInSeconds: number;
} {
  const now = Date.now();
  const existing = rateBuckets.get(key);
  if (!existing || now > existing.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      remaining: maxRequests - 1,
      resetInSeconds: Math.ceil(windowMs / 1000),
    };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetInSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: maxRequests - existing.count,
    resetInSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}
