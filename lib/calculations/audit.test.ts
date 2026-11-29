import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  invertUsEpaSubIndexToConcentration,
  computeReadingAgeMinutes,
  isWithinQuietHours,
  evaluatePm25ThresholdBreach,
  calculateIndianCPCBAQI,
} from './aqi';
import { buildForecastBackedRoutine } from './planner';
import { compareTransportationModes } from './emissions';
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken,
} from '../security/auth';
import { resolveLocationQuery } from '../integrations/geocoding';
import { EnvironmentalSnapshot, UserLifestyleProfile } from '@/types';

describe('AirCare AI Production Audit Verification Suite', () => {
  it('inverts WAQI US EPA PM2.5 sub-index to raw µg/m³ concentration accurately', () => {
    // WAQI feed.iaqi.pm25.v = 160 corresponds to ~73 µg/m³ (NOT 160 µg/m³ -> CPCB AQI 331)
    const rawPm25 = invertUsEpaSubIndexToConcentration('pm25', 160);
    assert.ok(rawPm25 > 65 && rawPm25 < 82, `Expected ~73 µg/m³, got ${rawPm25}`);

    const cpcb = calculateIndianCPCBAQI({
      pm25: rawPm25,
      pm10: 95,
      no2: 20,
      o3: 30,
      co: 0.8,
      so2: 8,
    });
    assert.ok(cpcb.aqi < 200, `Expected Moderate CPCB AQI (<200), got ${cpcb.aqi}`);
  });

  it('inverts US EPA PM10 sub-index to raw µg/m³ concentration', () => {
    const rawPm10 = invertUsEpaSubIndexToConcentration('pm10', 155);
    assert.ok(rawPm10 > 250 && rawPm10 < 280, `Expected ~265 µg/m³, got ${rawPm10}`);
  });

  it('computes telemetry age in minutes and handles quiet hours wrapping midnight', () => {
    const nowMs = Date.UTC(2026, 10, 29, 10, 0, 0);
    const ninetyMinsAgo = new Date(nowMs - 90 * 60_000).toISOString();
    assert.equal(computeReadingAgeMinutes(ninetyMinsAgo, nowMs), 90);

    const atLateNight = new Date(2026, 10, 29, 23, 30, 0);
    const atEarlyMorning = new Date(2026, 10, 29, 5, 15, 0);
    const atAfternoon = new Date(2026, 10, 29, 14, 0, 0);
    assert.equal(isWithinQuietHours('22:00', '07:00', atLateNight), true);
    assert.equal(isWithinQuietHours('22:00', '07:00', atEarlyMorning), true);
    assert.equal(isWithinQuietHours('22:00', '07:00', atAfternoon), false);
  });

  it('blocks automatic live alerts for demo, stale, unavailable, or quiet-hours states', () => {
    const demoCheck = evaluatePm25ThresholdBreach({
      city: 'Delhi',
      currentPm25: 180,
      thresholdPm25: 90,
      verificationStatus: 'demo',
    });
    assert.equal(demoCheck.shouldNotify, false);
    assert.ok(demoCheck.blockedReason);

    const staleCheck = evaluatePm25ThresholdBreach({
      city: 'Delhi',
      currentPm25: 180,
      thresholdPm25: 90,
      verificationStatus: 'stale',
    });
    assert.equal(staleCheck.shouldNotify, false);

    const unavailableCheck = evaluatePm25ThresholdBreach({
      city: 'Delhi',
      currentPm25: 180,
      thresholdPm25: 90,
      verificationStatus: 'unavailable',
    });
    assert.equal(unavailableCheck.shouldNotify, false);

    const quietCheck = evaluatePm25ThresholdBreach({
      city: 'Delhi',
      currentPm25: 180,
      thresholdPm25: 90,
      verificationStatus: 'observed',
      quietHoursStart: '22:00',
      quietHoursEnd: '07:00',
      nowDate: new Date(2026, 10, 29, 23, 30, 0),
    });
    assert.equal(quietCheck.shouldNotify, false);

    const observedLive = evaluatePm25ThresholdBreach({
      city: 'Delhi',
      currentPm25: 180,
      thresholdPm25: 90,
      verificationStatus: 'observed',
      quietHoursStart: '22:00',
      quietHoursEnd: '07:00',
      nowDate: new Date(2026, 10, 29, 14, 0, 0),
    });
    assert.equal(observedLive.shouldNotify, true);
  });

  it('builds forecast-backed routine without hardcoded 4:30 PM end and flags no-suitable-window days', () => {
    const baseProfile: UserLifestyleProfile = {
      id: 'usr-test',
      name: 'Test User',
      email: 'test@example.com',
      role: 'user',
      city: 'Patna',
      lat: 25.5941,
      lon: 85.1376,
      familySize: 3,
      homeType: 'apartment',
      roomAreaSqFt: 250,
      commuteMethod: 'car_petrol',
      dailyCommuteKm: 12,
      workSchedule: '09:00 AM - 06:00 PM',
      outdoorExerciseHabit: 'morning',
      budgetTier: 'medium',
      transportPreferences: [],
      indoorEquipment: ['hepa_purifier'],
      householdNotes: '',
      familyMembers: [],
      savedPlaces: [
        { id: 'home', label: 'Home', city: 'Patna', usualTime: '07:00 AM', thresholdPm25: 90 },
        { id: 'school', label: 'School', city: 'Patna', usualTime: '08:00 AM', thresholdPm25: 75 },
      ],
      notificationPrefs: {
        severeSmogAlerts: true,
        forecastDeterioration: true,
        routineReminders: true,
        communityChallenges: true,
        thresholdAqi: 200,
      },
      updatedAt: new Date().toISOString(),
    };

    const goodHourly = [
      { time: '2026-11-29T08:00:00Z', hourLabel: '08:00 AM', indianAqi: 190, usAqi: 155, pm25: 88, pm10: 140, no2: 25, o3: 32, tempC: 18, humidity: 55, windKmh: 6, isForecast: true, safeForExercise: false },
      { time: '2026-11-29T11:00:00Z', hourLabel: '11:00 AM', indianAqi: 132, usAqi: 112, pm25: 69, pm10: 110, no2: 20, o3: 30, tempC: 23, humidity: 42, windKmh: 11, isForecast: true, safeForExercise: true },
      { time: '2026-11-29T12:00:00Z', hourLabel: '12:00 PM', indianAqi: 124, usAqi: 105, pm25: 65, pm10: 102, no2: 18, o3: 28, tempC: 25, humidity: 38, windKmh: 13, isForecast: true, safeForExercise: true },
      { time: '2026-11-29T20:00:00Z', hourLabel: '08:00 PM', indianAqi: 245, usAqi: 182, pm25: 104, pm10: 175, no2: 34, o3: 24, tempC: 17, humidity: 65, windKmh: 4, isForecast: true, safeForExercise: false },
    ];

    const pollutants = { pm25: 69, pm10: 110, no2: 20, o3: 30, co: 0.8, so2: 8 };
    const indianAqi = calculateIndianCPCBAQI(pollutants);
    const baseSnapshot: EnvironmentalSnapshot = {
      location: { city: 'Patna', region: 'Bihar', country: 'India', lat: 25.5941, lon: 85.1376, isIndia: true, resolved: true },
      pollutants,
      indianAqi,
      usAqi: { ...indianAqi, scale: 'US_EPA', aqi: 158, statusLabel: 'Unhealthy' },
      weather: {
        temperatureC: 23,
        humidityPercent: 42,
        windSpeedKmh: 11,
        windDirectionDeg: 315,
        conditionText: 'Clear',
        inversionRisk: 'Low',
        isObserved: true,
      },
      hourly: goodHourly,
      daily: [],
      historical7d: [],
      stations: [],
      sources: [],
      verification: {
        status: 'observed',
        label: 'Observed',
        sourceName: 'Test Station',
        observedAt: new Date().toISOString(),
        ageMinutes: 5,
        locationResolved: true,
        canTriggerLiveAlerts: true,
        averagingNote: '24h CPCB PM2.5 breakpoint equivalent',
      },
      fetchedAt: new Date().toISOString(),
      dataFreshness: 'Live',
      missingDataIndicators: [],
    };

    const goodPlan = buildForecastBackedRoutine({ snapshot: baseSnapshot, profile: baseProfile });
    assert.equal(goodPlan.hasSuitableWindow, true);
    assert.equal(goodPlan.bestOutdoorWindow, '11:00 AM – 08:00 PM');
    assert.ok(goodPlan.activities.some((a) => a.title.includes('School')));

    const badSnapshot: EnvironmentalSnapshot = {
      ...baseSnapshot,
      hourly: goodHourly.map((h) => ({ ...h, indianAqi: 295 })),
      verification: { ...baseSnapshot.verification, status: 'model_forecast', label: 'Model forecast' },
    };
    const badPlan = buildForecastBackedRoutine({ snapshot: badSnapshot, profile: baseProfile });
    assert.equal(badPlan.hasSuitableWindow, false);
    assert.ok(badPlan.bestOutdoorWindow.toLowerCase().includes('no suitable window'));

    const unavailableSnapshot: EnvironmentalSnapshot = {
      ...baseSnapshot,
      hourly: [],
      verification: { ...baseSnapshot.verification, status: 'unavailable', label: 'Unavailable' },
    };
    const unavailablePlan = buildForecastBackedRoutine({ snapshot: unavailableSnapshot, profile: baseProfile });
    assert.equal(unavailablePlan.hasSuitableWindow, false);
    assert.ok(unavailablePlan.bestOutdoorWindow.toLowerCase().includes('unavailable'));
  });

  it('signs and verifies scrypt passwords and HMAC-SHA256 session tokens cleanly', () => {
    const hash = hashPassword('StrongAirPass!2026');
    assert.equal(verifyPassword('StrongAirPass!2026', hash), true);
    assert.equal(verifyPassword('WrongPass', hash), false);

    const token = signSessionToken({
      userId: 'usr-abc',
      name: 'Meera Kapoor',
      email: 'resident@example.com',
      role: 'user',
      isDemo: false,
    });
    const decoded = verifySessionToken(token);
    assert.ok(decoded);
    assert.equal(decoded?.userId, 'usr-abc');
    assert.equal(decoded?.role, 'user');

    assert.equal(verifySessionToken(`${token}tampered`), null);
  });

  it('resolves newly added Indian hubs like Ranchi and refuses to spoof Delhi on unresolved nonsense', async () => {
    const ranchi = await resolveLocationQuery('Ranchi');
    assert.equal(ranchi.resolved, true);
    assert.equal(ranchi.city, 'Ranchi');
    assert.ok(Math.abs(ranchi.lat - 23.34) < 0.2);

    const invalid = await resolveLocationQuery('ZqxwNonExistentPlace9999');
    assert.equal(invalid.resolved, false);
  });

  it('computes commute exposure dose scaled by trip duration and baseline selection', () => {
    const vsCar = compareTransportationModes({
      distanceKm: 14,
      outdoorAqi: 220,
      outdoorPm25: 95,
      baselineMode: 'car_petrol',
    });
    const vsTwoWheeler = compareTransportationModes({
      distanceKm: 14,
      outdoorAqi: 220,
      outdoorPm25: 95,
      baselineMode: 'two_wheeler',
    });
    const metroCar = vsCar.find((o) => o.modeKey === 'metro');
    const metroTwo = vsTwoWheeler.find((o) => o.modeKey === 'metro');
    assert.ok(metroCar && metroTwo);
    assert.ok((metroTwo.doseSavingsPct ?? 0) > (metroCar.doseSavingsPct ?? 0));
    assert.ok((metroCar.tripDoseUg ?? 0) > 0);
  });
});
