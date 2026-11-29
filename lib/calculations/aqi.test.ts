import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateIndianCPCBAQI,
  calculateUSEPAAQI,
  normalizePollutantPayload,
  evaluatePm25ThresholdBreach,
} from './aqi';
import {
  compareTransportationModes,
  calculateRoomHepaRequirements,
} from './emissions';
import { validateSafeExternalUrl, checkRateLimit } from '../security/ssrf';

test('Indian CPCB AQI computes accurate sub-indices and composite flag', () => {
  // Delhi winter smog reading: PM2.5 = 185 µg/m³, PM10 = 320 µg/m³, NO2 = 68 µg/m³, CO = 1.8 mg/m³
  const result = calculateIndianCPCBAQI({
    pm25: 185,
    pm10: 320,
    no2: 68,
    o3: 42,
    co: 1.8,
    so2: 18,
  });

  // For PM2.5 = 185 in CPCB (121-250 -> 301-400): ~350 ("Very Poor")
  assert.equal(result.scale, 'IN_CPCB');
  assert.equal(result.category, 'Very Poor');
  assert.equal(result.dominantPollutant, 'PM2.5');
  assert.equal(result.isOfficialComposite, true);
  assert.ok(result.aqi >= 345 && result.aqi <= 355);
});

test('Indian CPCB AQI and US EPA AQI are distinctly calculated from raw concentrations', () => {
  // At PM2.5 = 55 µg/m³:
  // Indian CPCB (31-60 -> 51-100) is ~91 (Satisfactory)
  // US EPA (35.5-55.4 -> 101-150) is ~149 (Moderate/Unhealthy for Sensitive)
  const pollutants = {
    pm25: 55,
    pm10: 90,
    no2: 30,
    o3: 40,
    co: 0.8,
    so2: 12,
  };
  const indian = calculateIndianCPCBAQI(pollutants);
  const usEpa = calculateUSEPAAQI(pollutants);

  assert.notEqual(indian.aqi, usEpa.aqi);
  assert.ok(indian.aqi <= 100, 'Indian CPCB AQI for 55 µg/m³ PM2.5 should be <= 100');
  assert.ok(usEpa.aqi >= 140, 'US EPA AQI for 55 µg/m³ PM2.5 should be >= 140');
});

test('normalizePollutantPayload converts CO from µg/m³ to mg/m³', () => {
  const normalized = normalizePollutantPayload({
    pm2_5: 142.44,
    pm10: 260.1,
    nitrogen_dioxide: 54.2,
    carbon_monoxide: 1450, // 1450 µg/m³ -> 1.45 mg/m³
    coUnit: 'ug/m3',
  });

  assert.equal(normalized.pm25, 142.4);
  assert.equal(normalized.co, 1.45);
});

test('Transportation comparison activates safety lock on walking and cycling during severe smog', () => {
  const options = compareTransportationModes({
    distanceKm: 6,
    outdoorAqi: 340,
    outdoorPm25: 180,
  });

  const cycling = options.find((o) => o.modeKey === 'cycling');
  const walking = options.find((o) => o.modeKey === 'walking');
  const metro = options.find((o) => o.modeKey === 'metro');

  assert.ok(cycling && cycling.safetyLockActive, 'Cycling must be safety-locked during severe smog');
  assert.equal(cycling.isRecommended, false);
  assert.ok(walking && walking.safetyLockActive, 'Walking must be safety-locked during severe smog');
  assert.ok(metro && metro.isRecommended, 'Metro should be recommended during severe smog');
  assert.ok(metro.co2SavedGrams > 800, 'Metro should save >800g CO2 over 6km vs solo petrol car');
});

test('Room HEPA CADR calculator scales ACH target for winter smog and warns about houseplants', () => {
  const res = calculateRoomHepaRequirements({
    areaSqFt: 250,
    ceilingHeightFt: 10,
    outdoorPm25: 195,
  });

  assert.equal(res.targetAch, 6);
  assert.ok(res.requiredCadrM3h >= 400);
  assert.ok(res.houseplantDisclaimer.includes('cannot replace mechanical HEPA filtration'));
});

test('SSRF validator blocks localhost, private IPs, and untrusted domains', () => {
  assert.equal(validateSafeExternalUrl('http://127.0.0.1:8080/admin').allowed, false);
  assert.equal(validateSafeExternalUrl('https://169.254.169.254/latest/meta-data').allowed, false);
  assert.equal(validateSafeExternalUrl('https://untrusted-malicious.example.com/api').allowed, false);
  assert.equal(
    validateSafeExternalUrl('https://air-quality-api.open-meteo.com/v1/air-quality').allowed,
    true
  );
});

test('Rate limiter enforces request cap within window', () => {
  const key = 'test-client-1';
  const r1 = checkRateLimit(key, 2, 10_000);
  const r2 = checkRateLimit(key, 2, 10_000);
  const r3 = checkRateLimit(key, 2, 10_000);

  assert.equal(r1.allowed, true);
  assert.equal(r2.allowed, true);
  assert.equal(r3.allowed, false);
});

test('evaluatePm25ThresholdBreach detects threshold breach and enforces cooldown deduplication', () => {
  const firstEval = evaluatePm25ThresholdBreach({
    city: 'New Delhi',
    currentPm25: 168.5,
    currentAqi: 338,
    thresholdPm25: 90,
    nowMs: 1_000_000,
  });

  assert.equal(firstEval.breached, true);
  assert.equal(firstEval.shouldNotify, true);
  assert.equal(firstEval.severity, 'critical');
  assert.equal(firstEval.excessPm25, 78.5);
  assert.ok(firstEval.title.includes('168.5 µg/m³'));

  // Within 5-minute cooldown for the same city + threshold, shouldNotify is suppressed
  const duplicateEval = evaluatePm25ThresholdBreach({
    city: 'New Delhi',
    currentPm25: 171.0,
    currentAqi: 340,
    thresholdPm25: 90,
    lastAlertKey: firstEval.alertKey,
    lastAlertTimestampMs: 1_000_000,
    nowMs: 1_060_000,
  });

  assert.equal(duplicateEval.breached, true);
  assert.equal(duplicateEval.shouldNotify, false);

  // Changing threshold or city immediately triggers notification
  const newThresholdEval = evaluatePm25ThresholdBreach({
    city: 'New Delhi',
    currentPm25: 171.0,
    currentAqi: 340,
    thresholdPm25: 120,
    lastAlertKey: firstEval.alertKey,
    lastAlertTimestampMs: 1_000_000,
    nowMs: 1_060_000,
  });

  assert.equal(newThresholdEval.breached, true);
  assert.equal(newThresholdEval.shouldNotify, true);
});

