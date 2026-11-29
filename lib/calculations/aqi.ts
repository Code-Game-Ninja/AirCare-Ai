import { AQICategory, AQIResult, PollutantReadings, PollutantSubIndices, VerificationStatus } from '@/types';

interface Breakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

/**
 * Official Indian CPCB National Air Quality Index (NAQI) 24-hr / 8-hr breakpoints.
 * Units: PM2.5 (µg/m³), PM10 (µg/m³), NO2 (µg/m³), O3 (µg/m³), CO (mg/m³), SO2 (µg/m³)
 */
const CPCB_BREAKPOINTS: Record<keyof PollutantReadings, Breakpoint[]> = {
  pm25: [
    { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
    { cLow: 31, cHigh: 60, iLow: 51, iHigh: 100 },
    { cLow: 61, cHigh: 90, iLow: 101, iHigh: 200 },
    { cLow: 91, cHigh: 120, iLow: 201, iHigh: 300 },
    { cLow: 121, cHigh: 250, iLow: 301, iHigh: 400 },
    { cLow: 251, cHigh: 500, iLow: 401, iHigh: 500 },
  ],
  pm10: [
    { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
    { cLow: 51, cHigh: 100, iLow: 51, iHigh: 100 },
    { cLow: 101, cHigh: 250, iLow: 101, iHigh: 200 },
    { cLow: 251, cHigh: 350, iLow: 201, iHigh: 300 },
    { cLow: 351, cHigh: 430, iLow: 301, iHigh: 400 },
    { cLow: 431, cHigh: 600, iLow: 401, iHigh: 500 },
  ],
  no2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 41, cHigh: 80, iLow: 51, iHigh: 100 },
    { cLow: 81, cHigh: 180, iLow: 101, iHigh: 200 },
    { cLow: 181, cHigh: 280, iLow: 201, iHigh: 300 },
    { cLow: 281, cHigh: 400, iLow: 301, iHigh: 400 },
    { cLow: 401, cHigh: 600, iLow: 401, iHigh: 500 },
  ],
  o3: [
    { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
    { cLow: 51, cHigh: 100, iLow: 51, iHigh: 100 },
    { cLow: 101, cHigh: 168, iLow: 101, iHigh: 200 },
    { cLow: 169, cHigh: 208, iLow: 201, iHigh: 300 },
    { cLow: 209, cHigh: 748, iLow: 301, iHigh: 400 },
    { cLow: 749, cHigh: 1000, iLow: 401, iHigh: 500 },
  ],
  co: [
    { cLow: 0, cHigh: 1.0, iLow: 0, iHigh: 50 },
    { cLow: 1.1, cHigh: 2.0, iLow: 51, iHigh: 100 },
    { cLow: 2.1, cHigh: 10, iLow: 101, iHigh: 200 },
    { cLow: 10.1, cHigh: 17, iLow: 201, iHigh: 300 },
    { cLow: 17.1, cHigh: 34, iLow: 301, iHigh: 400 },
    { cLow: 34.1, cHigh: 50, iLow: 401, iHigh: 500 },
  ],
  so2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 41, cHigh: 80, iLow: 51, iHigh: 100 },
    { cLow: 81, cHigh: 380, iLow: 101, iHigh: 200 },
    { cLow: 381, cHigh: 800, iLow: 201, iHigh: 300 },
    { cLow: 801, cHigh: 1600, iLow: 301, iHigh: 400 },
    { cLow: 1601, cHigh: 2400, iLow: 401, iHigh: 500 },
  ],
};

/**
 * US EPA AQI breakpoints for PM2.5 and PM10 (µg/m³)
 */
const US_EPA_BREAKPOINTS: Record<'pm25' | 'pm10', Breakpoint[]> = {
  pm25: [
    { cLow: 0.0, cHigh: 9.0, iLow: 0, iHigh: 50 },
    { cLow: 9.1, cHigh: 35.4, iLow: 51, iHigh: 100 },
    { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 },
    { cLow: 55.5, cHigh: 125.4, iLow: 151, iHigh: 200 },
    { cLow: 125.5, cHigh: 225.4, iLow: 201, iHigh: 300 },
    { cLow: 225.5, cHigh: 500.4, iLow: 301, iHigh: 500 },
  ],
  pm10: [
    { cLow: 0, cHigh: 54, iLow: 0, iHigh: 50 },
    { cLow: 55, cHigh: 154, iLow: 51, iHigh: 100 },
    { cLow: 155, cHigh: 254, iLow: 101, iHigh: 150 },
    { cLow: 255, cHigh: 354, iLow: 151, iHigh: 200 },
    { cLow: 355, cHigh: 424, iLow: 201, iHigh: 300 },
    { cLow: 425, cHigh: 604, iLow: 301, iHigh: 500 },
  ],
};

function interpolateSubIndex(concentration: number, table: Breakpoint[]): number {
  const cleanVal = Math.max(0, concentration);
  for (let i = 0; i < table.length; i++) {
    const bp = table[i];
    const nextBp = table[i + 1];
    if (cleanVal <= bp.cHigh || !nextBp) {
      const clamped = Math.min(Math.max(cleanVal, bp.cLow), bp.cHigh);
      const ratio = (bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow);
      return Math.round(ratio * (clamped - bp.cLow) + bp.iLow);
    }
    if (cleanVal > bp.cHigh && cleanVal < nextBp.cLow) {
      // Handle fractional values between integer table boundaries
      const ratio = (nextBp.iLow - bp.iHigh) / (nextBp.cLow - bp.cHigh);
      return Math.round(bp.iHigh + ratio * (cleanVal - bp.cHigh));
    }
  }
  return 500;
}

export function getIndianAQICategory(aqi: number): {
  category: AQICategory;
  colorHex: string;
  statusLabel: string;
} {
  if (aqi <= 50) {
    return { category: 'Good', colorHex: '#15803D', statusLabel: 'Minimal Impact (0–50)' };
  }
  if (aqi <= 100) {
    return { category: 'Satisfactory', colorHex: '#65A30D', statusLabel: 'Minor Breathing Discomfort to Sensitive People (51–100)' };
  }
  if (aqi <= 200) {
    return { category: 'Moderate', colorHex: '#D97706', statusLabel: 'Breathing Discomfort to Lung/Heart Conditions (101–200)' };
  }
  if (aqi <= 300) {
    return { category: 'Poor', colorHex: '#EA580C', statusLabel: 'Discomfort to Most People on Prolonged Exposure (201–300)' };
  }
  if (aqi <= 400) {
    return { category: 'Very Poor', colorHex: '#DC2626', statusLabel: 'Respiratory Illness on Prolonged Exposure (301–400)' };
  }
  return { category: 'Severe', colorHex: '#991B1B', statusLabel: 'Affects Healthy People & Seriously Impacts Existing Conditions (401+)' };
}

export function getHealthAdvisoryForAQI(aqi: number, pm25: number | null): AQIResult['healthAdvisory'] {
  if (aqi <= 50) {
    return {
      generalPublic: 'Air quality is clean and ideal for all outdoor activities.',
      sensitiveGroups: 'Safe for children, older adults, and individuals with respiratory sensitivity.',
      outdoorExercise: 'Ideal conditions for running, cycling, and outdoor sports.',
      maskRecommendation: 'No mask required outdoors.',
      ventilationAdvice: 'Open windows for 2–4 hours to flush indoor stale air and CO2.',
    };
  }
  if (aqi <= 100) {
    return {
      generalPublic: 'Outdoor activities are safe for the general population.',
      sensitiveGroups: 'Individuals with severe asthma should carry relief medication during prolonged outdoor stays.',
      outdoorExercise: 'Good for outdoor exercise; prefer parks away from heavy traffic corridors.',
      maskRecommendation: 'Optional; helpful near dense traffic intersections.',
      ventilationAdvice: 'Ventilate rooms between 12:00 PM and 4:00 PM when solar mixing disperses surface particles.',
    };
  }
  if (aqi <= 200) {
    return {
      generalPublic: 'Reduce prolonged exertion near high-traffic roads or construction zones.',
      sensitiveGroups: 'Children and older adults should limit intense outdoor sports.',
      outdoorExercise: 'Shift high-intensity cardio indoors or to afternoon hours when boundary layer height increases.',
      maskRecommendation: 'Wear a well-fitted N95/FFP2 mask during open-air commutes (auto, two-wheeler, walking).',
      ventilationAdvice: 'Restrict window opening to 30–45 minutes during peak afternoon dispersion; run HEPA filtration afterward.',
    };
  }
  if (aqi <= 300) {
    return {
      generalPublic: 'Avoid prolonged outdoor physical exertion, especially during early morning temperature inversions.',
      sensitiveGroups: 'Children, older adults, and respiratory-sensitive individuals should remain indoors in filtered spaces.',
      outdoorExercise: 'Move all workouts indoors. High ventilation rates during running increase PM2.5 deposition by 4–6x.',
      maskRecommendation: 'N95 or KN95 respirator with nose-clip seal strongly advised outdoors.',
      ventilationAdvice: 'Keep windows sealed during morning and night smog peaks. Use HEPA purifiers sized to >=4.8 ACH.',
    };
  }
  return {
    generalPublic: `Severe particulate load${pm25 ? ` (PM2.5 at ${Math.round(pm25)} µg/m³)` : ''}. Avoid all non-essential outdoor exposure.`,
    sensitiveGroups: 'Strict indoor stay in a designated clean-air room with continuous HEPA filtration.',
    outdoorExercise: 'Strictly avoid outdoor exercise, walking commutes, or cycling.',
    maskRecommendation: 'Mandatory N95/FFP2/FFP3 respirator with tight facial seal for any unavoidable outdoor transit.',
    ventilationAdvice: 'Seal window gaps and door sweeps. Do not open windows for cross-ventilation; rely on mechanical HEPA filtration.',
  };
}

/**
 * Calculates the authentic Indian CPCB National AQI from underlying pollutant concentrations.
 * Never converts a foreign AQI number by simply changing its label.
 */
export function calculateIndianCPCBAQI(pollutants: PollutantReadings): AQIResult {
  const subIndices: PollutantSubIndices = {};
  const keys = Object.keys(CPCB_BREAKPOINTS) as (keyof PollutantReadings)[];

  let maxSubIndex = 0;
  let dominant: string = 'PM2.5';
  let validCount = 0;

  for (const key of keys) {
    const val = pollutants[key];
    if (val !== null && val !== undefined && !Number.isNaN(val) && val >= 0) {
      const sub = interpolateSubIndex(val, CPCB_BREAKPOINTS[key]);
      subIndices[key] = sub;
      validCount++;
      if (sub > maxSubIndex) {
        maxSubIndex = sub;
        dominant = key.toUpperCase().replace('PM25', 'PM2.5');
      }
    }
  }

  const hasParticulate = subIndices.pm25 !== undefined || subIndices.pm10 !== undefined;
  const isOfficialComposite = hasParticulate && validCount >= 3;

  const { category, colorHex, statusLabel } = getIndianAQICategory(maxSubIndex);

  return {
    scale: 'IN_CPCB',
    aqi: maxSubIndex,
    category,
    dominantPollutant: dominant,
    subIndices,
    isOfficialComposite,
    methodologyNote: isOfficialComposite
      ? `Computed using official CPCB National AQI linear breakpoint interpolation across ${validCount} measured pollutants (Dominant: ${dominant}).`
      : `Partial CPCB sub-index computed from ${validCount} available pollutant(s); official CPCB composite requires PM2.5 or PM10 plus at least 3 total pollutants.`,
    colorHex,
    statusLabel,
    healthAdvisory: getHealthAdvisoryForAQI(maxSubIndex, pollutants.pm25),
  };
}

/**
 * Calculates US EPA AQI from underlying PM2.5 and PM10 concentrations (µg/m³)
 * so users can compare why US EPA AQI and Indian CPCB AQI differ at the same PM2.5 level.
 */
export function calculateUSEPAAQI(pollutants: PollutantReadings): AQIResult {
  const subIndices: PollutantSubIndices = {};
  if (pollutants.pm25 !== null && pollutants.pm25 >= 0) {
    subIndices.pm25 = interpolateSubIndex(pollutants.pm25, US_EPA_BREAKPOINTS.pm25);
  }
  if (pollutants.pm10 !== null && pollutants.pm10 >= 0) {
    subIndices.pm10 = interpolateSubIndex(pollutants.pm10, US_EPA_BREAKPOINTS.pm10);
  }

  const pm25Sub = subIndices.pm25 ?? 0;
  const pm10Sub = subIndices.pm10 ?? 0;
  const aqi = Math.max(pm25Sub, pm10Sub);
  const dominant = pm25Sub >= pm10Sub ? 'PM2.5' : 'PM10';

  const { category, colorHex, statusLabel } = getIndianAQICategory(aqi);

  return {
    scale: 'US_EPA',
    aqi,
    category,
    dominantPollutant: dominant,
    subIndices,
    isOfficialComposite: subIndices.pm25 !== undefined,
    methodologyNote:
      'Computed using US EPA revised PM2.5 (9.0 / 35.4 / 55.4 µg/m³) and PM10 breakpoints. Note: US EPA AQI assigns higher index values at lower PM2.5 concentrations (30–90 µg/m³) than the Indian CPCB scale.',
    colorHex,
    statusLabel,
    healthAdvisory: getHealthAdvisoryForAQI(aqi, pollutants.pm25),
  };
}

/**
 * Normalizes raw external API pollutant payloads (Converting CO µg/m³ -> mg/m³ if needed)
 */
export function normalizePollutantPayload(raw: {
  pm2_5?: number | null;
  pm25?: number | null;
  pm10?: number | null;
  nitrogen_dioxide?: number | null;
  no2?: number | null;
  ozone?: number | null;
  o3?: number | null;
  carbon_monoxide?: number | null; // Open-Meteo returns CO in µg/m³
  co?: number | null;
  sulphur_dioxide?: number | null;
  so2?: number | null;
  coUnit?: 'ug/m3' | 'mg/m3';
}): PollutantReadings {
  const rawCo = raw.carbon_monoxide ?? raw.co ?? null;
  let normalizedCo: number | null = null;
  if (rawCo !== null && !Number.isNaN(rawCo)) {
    // Open-Meteo carbon_monoxide is in µg/m³ (typically 200 - 3000 µg/m³). Convert to mg/m³.
    if (raw.coUnit === 'ug/m3' || rawCo > 50) {
      normalizedCo = Number((rawCo / 1000).toFixed(2));
    } else {
      normalizedCo = Number(rawCo.toFixed(2));
    }
  }

  const clean = (v: number | null | undefined) =>
    v !== null && v !== undefined && !Number.isNaN(v) && v >= 0 ? Number(v.toFixed(1)) : null;

  return {
    pm25: clean(raw.pm2_5 ?? raw.pm25),
    pm10: clean(raw.pm10),
    no2: clean(raw.nitrogen_dioxide ?? raw.no2),
    o3: clean(raw.ozone ?? raw.o3),
    co: normalizedCo,
    so2: clean(raw.sulphur_dioxide ?? raw.so2),
  };
}

/**
 * Inverts a US EPA individual pollutant sub-index (as returned by WAQI `feed.iaqi`)
 * back into its approximate gravimetric concentration (µg/m³) via inverse breakpoint linear interpolation.
 */
export function invertUsEpaSubIndexToConcentration(
  pollutant: 'pm25' | 'pm10',
  iaqi: number
): number {
  const cleanIdx = Math.max(0, Math.min(500, Number(iaqi)));
  const table = US_EPA_BREAKPOINTS[pollutant];
  for (let i = 0; i < table.length; i++) {
    const bp = table[i];
    if (cleanIdx <= bp.iHigh || i === table.length - 1) {
      const clampedIdx = Math.max(bp.iLow, Math.min(bp.iHigh, cleanIdx));
      const ratio = (clampedIdx - bp.iLow) / Math.max(1, bp.iHigh - bp.iLow);
      return Number((bp.cLow + ratio * (bp.cHigh - bp.cLow)).toFixed(1));
    }
  }
  return Number(table[table.length - 1].cHigh.toFixed(1));
}

export function computeReadingAgeMinutes(isoTimestamp?: string, nowMs = Date.now()): number | null {
  if (!isoTimestamp) return null;
  const parsed = new Date(isoTimestamp).getTime();
  if (!Number.isFinite(parsed)) return null;
  return Math.max(0, Math.round((nowMs - parsed) / 60_000));
}

export function isWithinQuietHours(
  quietStart?: string,
  quietEnd?: string,
  now = new Date()
): boolean {
  if (!quietStart || !quietEnd) return false;
  const parseMins = (hhmm: string) => {
    const m = hhmm.match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    return Number(m[1]) * 60 + Number(m[2]);
  };
  const s = parseMins(quietStart);
  const e = parseMins(quietEnd);
  if (s === null || e === null) return false;
  const cur = now.getHours() * 60 + now.getMinutes();
  if (s === e) return false;
  if (s < e) return cur >= s && cur < e;
  // Overnight quiet hours (e.g. 22:00 to 07:00)
  return cur >= s || cur < e;
}

export interface Pm25ThresholdEvaluation {
  breached: boolean;
  shouldNotify: boolean;
  blockedReason?: string;
  alertKey: string;
  severity: 'warning' | 'critical';
  title: string;
  message: string;
  currentPm25: number;
  thresholdPm25: number;
  excessPm25: number;
  whoMultiple: number;
}

/**
 * Pure deterministic evaluator for real-time PM2.5 threshold breaches,
 * verification gating (blocks demo/stale/unavailable data), quiet hours, and cooldown deduplication.
 * WHO 24-hour mean guideline for PM2.5 is 15 µg/m³.
 */
export function evaluatePm25ThresholdBreach(params: {
  city: string;
  currentPm25: number | null | undefined;
  currentAqi?: number;
  thresholdPm25: number;
  verificationStatus?: VerificationStatus;
  quietHoursStart?: string;
  quietHoursEnd?: string;
  nowDate?: Date;
  lastAlertKey?: string | null;
  lastAlertTimestampMs?: number | null;
  nowMs?: number;
  cooldownMs?: number;
  forceNotify?: boolean;
}): Pm25ThresholdEvaluation {
  const safeThreshold = Math.max(10, Number(params.thresholdPm25 || 90));
  const rawPm25 = params.currentPm25;
  const hasReading = rawPm25 !== null && rawPm25 !== undefined && !Number.isNaN(rawPm25) && rawPm25 >= 0;
  const cleanPm25 = hasReading ? Number(rawPm25.toFixed(1)) : 0;

  const breached = hasReading && cleanPm25 > safeThreshold;
  const excessPm25 = breached ? Number((cleanPm25 - safeThreshold).toFixed(1)) : 0;
  const whoMultiple = Number((cleanPm25 / 15).toFixed(1));
  const severity: 'warning' | 'critical' = cleanPm25 >= 150 ? 'critical' : 'warning';
  const cityClean = (params.city || 'Unknown').trim();
  const alertKey = `pm25-breach:${cityClean.toLowerCase()}:${safeThreshold}`;

  const nowMs = params.nowMs ?? Date.now();
  const cooldownMs = params.cooldownMs ?? 5 * 60_000;
  const isSameKey = params.lastAlertKey === alertKey;
  const withinCooldown =
    isSameKey &&
    typeof params.lastAlertTimestampMs === 'number' &&
    nowMs - params.lastAlertTimestampMs < cooldownMs;

  const status = params.verificationStatus;
  const isUnverifiedStatus = status === 'unavailable' || status === 'demo' || status === 'stale';
  const quietActive = isWithinQuietHours(
    params.quietHoursStart,
    params.quietHoursEnd,
    params.nowDate ?? new Date(nowMs)
  );

  let blockedReason: string | undefined;
  if (!hasReading) {
    blockedReason = 'No verified PM2.5 measurement available.';
  } else if (isUnverifiedStatus && !params.forceNotify) {
    blockedReason = `Live alerts paused because current telemetry status is "${status}".`;
  } else if (quietActive && !params.forceNotify) {
    blockedReason = `Suppressed during configured quiet hours (${params.quietHoursStart}–${params.quietHoursEnd}).`;
  } else if (withinCooldown && !params.forceNotify) {
    blockedReason = 'Deduplicated within active notification cooldown window.';
  }

  const shouldNotify =
    breached &&
    (!isUnverifiedStatus || Boolean(params.forceNotify)) &&
    (!quietActive || Boolean(params.forceNotify)) &&
    (Boolean(params.forceNotify) || !withinCooldown);

  const aqiSuffix =
    typeof params.currentAqi === 'number' && params.currentAqi > 0
      ? ` (CPCB AQI ${Math.round(params.currentAqi)})`
      : '';

  const title = !hasReading
    ? `${cityClean}: Verified PM2.5 Data Unavailable`
    : breached
    ? `${cityClean} PM2.5 Alert: ${cleanPm25} µg/m³ Exceeds ${safeThreshold} µg/m³ Threshold`
    : `${cityClean} PM2.5 Within Configured Limit (${cleanPm25} / ${safeThreshold} µg/m³)`;

  const message = !hasReading
    ? `Live alerts are withheld for ${cityClean} until verified air-quality telemetry is restored.`
    : breached
    ? `Local fine particulate matter in ${cityClean} reached ${cleanPm25} µg/m³${aqiSuffix} (+${excessPm25} µg/m³ above your ${safeThreshold} µg/m³ limit, ${whoMultiple}× WHO 24h guideline). Seal windows and run True HEPA H13 filtration.`
    : `Current local PM2.5 in ${cityClean} is ${cleanPm25} µg/m³, below your ${safeThreshold} µg/m³ alert threshold.`;

  return {
    breached,
    shouldNotify,
    blockedReason,
    alertKey,
    severity,
    title,
    message,
    currentPm25: cleanPm25,
    thresholdPm25: safeThreshold,
    excessPm25,
    whoMultiple,
  };
}

