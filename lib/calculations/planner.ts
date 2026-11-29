import {
  DailyRoutinePlan,
  EnvironmentalSnapshot,
  RoutineActivityItem,
  UserLifestyleProfile,
} from '@/types';

/**
 * Computes contiguous safe outdoor forecast windows (CPCB AQI <= 150) rather than
 * stitching the lowest hour to an arbitrary static end time.
 * Explicitly reports when no suitable outdoor window exists or data is unavailable.
 */
export function buildForecastBackedRoutine(params: {
  snapshot: EnvironmentalSnapshot;
  profile: UserLifestyleProfile;
  existingStreakDays?: number;
}): DailyRoutinePlan {
  const { snapshot, profile } = params;
  const city = snapshot.location.city || profile.city || 'Selected City';
  const hourly = snapshot.hourly || [];
  const baseAqi = snapshot.indianAqi.aqi;
  const places = profile.savedPlaces?.length
    ? profile.savedPlaces
    : [
        { id: 'place-home', label: 'Home' as const, city, thresholdPm25: 90, usualTime: '06:30 AM' },
        { id: 'place-school', label: 'School' as const, city, thresholdPm25: 75, usualTime: '07:30 AM' },
        { id: 'place-work', label: 'Work' as const, city, thresholdPm25: 90, usualTime: '09:00 AM' },
      ];

  const homePlace = places.find((p) => p.label === 'Home') || places[0];
  const schoolPlace = places.find((p) => p.label === 'School');
  const workPlace = places.find((p) => p.label === 'Work');

  if (snapshot.verification.status === 'unavailable' || hourly.length === 0) {
    return {
      id: `routine-${new Date().toISOString().slice(0, 10)}`,
      date: new Date().toISOString().slice(0, 10),
      city,
      summary: `Live and forecast telemetry for ${city} is currently unavailable (${snapshot.verification.reason || 'provider offline'}). Withholding time-specific outdoor window predictions until verified data returns.`,
      bestOutdoorWindow: 'Data unavailable',
      bestVentilationWindow: 'Verify data before opening windows',
      hasSuitableWindow: false,
      bestWindowNote:
        'AirCare AI cannot verify an outdoor exposure window while live/forecast telemetry is offline.',
      streakDays: params.existingStreakDays ?? 0,
      activities: [
        {
          id: 'act-unavail-1',
          time: homePlace?.usualTime || '07:00 AM',
          title: `Keep ${homePlace?.label || 'Home'} Precautionary Filtration Active`,
          category: 'indoor',
          expectedAqi: 0,
          recommendation:
            'Wait for verified air-quality telemetry or inspect local visibility before vigorous outdoor exercise.',
          whyItMatters: 'Avoids relying on guessed or substituted baseline values during provider outages.',
          measurableBenefit: 'Prevents unverified outdoor exposure risk.',
          completed: false,
        },
      ],
    };
  }

  const sortedByLow = [...hourly].sort((a, b) => a.indianAqi - b.indianAqi);
  const lowestHour = sortedByLow[0];
  const peakHour = [...hourly].sort((a, b) => b.indianAqi - a.indianAqi)[0];

  // Find longest contiguous window of forecast hours where CPCB AQI <= 150
  const safeIndices: number[] = [];
  hourly.forEach((pt, idx) => {
    if (pt.indianAqi <= 150) safeIndices.push(idx);
  });

  let bestRunStart = -1;
  let bestRunEnd = -1;
  let curStart = -1;
  let curEnd = -1;

  for (let i = 0; i < hourly.length; i++) {
    if (hourly[i].indianAqi <= 150) {
      if (curStart === -1) curStart = i;
      curEnd = i;
      if (bestRunStart === -1 || curEnd - curStart > bestRunEnd - bestRunStart) {
        bestRunStart = curStart;
        bestRunEnd = curEnd;
      }
    } else {
      curStart = -1;
      curEnd = -1;
    }
  }

  const hasSuitableWindow = bestRunStart !== -1;
  const bestOutdoorWindow = hasSuitableWindow
    ? `${hourly[bestRunStart].hourLabel} – ${hourly[Math.min(hourly.length - 1, bestRunEnd + 1)].hourLabel}`
    : 'No suitable window today';

  const bestWindowNote = hasSuitableWindow
    ? `Contiguous window with CPCB AQI <= 150 (lowest ${lowestHour.indianAqi} at ${lowestHour.hourLabel}, ${lowestHour.pm25} µg/m³ PM2.5).`
    : `All forecast hours today exceed CPCB AQI 150 (lowest projected hour: ${lowestHour.hourLabel} at AQI ${lowestHour.indianAqi}, ${lowestHour.pm25} µg/m³). Keep workouts indoors with True HEPA H13.`;

  const bestVentilationWindow =
    lowestHour.indianAqi <= 200
      ? `${lowestHour.hourLabel} (25–35 mins · AQI ~${lowestHour.indianAqi})`
      : 'Keep windows sealed (AQI > 200 all day; rely on HEPA)';

  const activities: RoutineActivityItem[] = [
    {
      id: 'act-plan-home',
      time: homePlace?.usualTime || '07:00 AM',
      title: `${homePlace?.label || 'Home'} Morning Check (${homePlace?.city || city})`,
      category: 'monitoring',
      expectedAqi: peakHour?.indianAqi ?? baseAqi,
      recommendation:
        (peakHour?.indianAqi ?? baseAqi) > 150
          ? `Morning peak reaches AQI ${peakHour?.indianAqi ?? baseAqi}. Keep bedroom windows sealed and run True HEPA purifier.`
          : `Morning air at ${homePlace?.label || 'Home'} is acceptable (AQI ${peakHour?.indianAqi ?? baseAqi}).`,
      whyItMatters:
        'Synchronizes your household safety check with the morning inversion boundary-layer trough.',
      measurableBenefit: 'Reduces morning bedroom PM2.5 buildup using pre-verified forecast thresholds.',
      completed: false,
    },
  ];

  if (schoolPlace) {
    activities.push({
      id: 'act-plan-school',
      time: schoolPlace.usualTime || '07:30 AM',
      title: `${schoolPlace.label} Drop-off & Mask Guard (${schoolPlace.city})`,
      category: 'family',
      expectedAqi: peakHour?.indianAqi ?? baseAqi,
      recommendation:
        baseAqi > 150
          ? `Roadside exposure exceeds ${schoolPlace.thresholdPm25} µg/m³. Use child-sized N95/KF94 mask at bus stop.`
          : `Standard commute conditions near ${schoolPlace.city}; monitor afternoon pickups.`,
      whyItMatters: 'Protects children with higher resting minute ventilation per kg body weight.',
      measurableBenefit: 'Fitted N95 filtration cuts fine particulate transit dose by ~85–90% when sealed.',
      completed: false,
    });
  }

  activities.push({
    id: 'act-plan-work',
    time: workPlace?.usualTime || '09:00 AM',
    title: `${workPlace?.label || 'Work'} Commute (${profile.dailyCommuteKm} km · ${workPlace?.city || city})`,
    category: 'commute',
    expectedAqi: baseAqi,
    recommendation:
      baseAqi > 150
        ? 'Walking/cycling is safety-locked (AQI > 150). Choose HVAC-filtered Metro or 3-person AC-recirculated carpool.'
        : 'All commute modes permitted; Metro remains lowest PM2.5 & CO2 option.',
    whyItMatters:
      'Aligns active-mode safety lock rules across Dashboard, Daily Plan, Alerts, and AI Assistant.',
    measurableBenefit: 'Prevents elevated respiratory dose in heavy traffic corridors.',
    completed: false,
  });

  activities.push({
    id: 'act-plan-vent',
    time: lowestHour.hourLabel,
    title:
      lowestHour.indianAqi <= 200
        ? `Brief Cross-Ventilation at ${lowestHour.hourLabel}`
        : 'Keep Windows Sealed · Mechanical HEPA Cycle',
    category: 'ventilation',
    expectedAqi: lowestHour.indianAqi,
    recommendation: bestWindowNote,
    whyItMatters:
      'Opens windows only during the true modeled dispersion trough to lower CO2 without overloading indoor filters.',
    measurableBenefit: 'Flushes indoor CO2 (<900 ppm target) while minimizing infiltration.',
    completed: false,
  });

  activities.push({
    id: 'act-plan-exercise',
    time: hasSuitableWindow ? hourly[bestRunStart].hourLabel : '05:30 PM',
    title: hasSuitableWindow
      ? `Outdoor Exercise Window (${bestOutdoorWindow})`
      : 'Indoor Workout (No Suitable Outdoor Window Today)',
    category: 'exercise',
    expectedAqi: hasSuitableWindow ? hourly[bestRunStart].indianAqi : lowestHour.indianAqi,
    recommendation: hasSuitableWindow
      ? `Forecast dips below AQI 150 during ${bestOutdoorWindow} — best slot for brisk walks or park cardio.`
      : bestWindowNote,
    whyItMatters:
      'Never schedules outdoor cardio on a static afternoon clock when forecast AQI stays above 150.',
    measurableBenefit: hasSuitableWindow
      ? 'Avoids peak inversion particulate dose by shifting exercise into verified <=150 AQI hours.'
      : 'Prevents high-minute-ventilation lung deposition when every outdoor hour exceeds safe bounds.',
    completed: false,
  });

  return {
    id: `routine-${new Date().toISOString().slice(0, 10)}`,
    date: new Date().toISOString().slice(0, 10),
    city,
    summary: hasSuitableWindow
      ? `${city} (${snapshot.verification.label}): Safe outdoor window detected between ${bestOutdoorWindow}. Outside that window, prioritize HEPA filtration and N95/Metro commuting.`
      : `${city} (${snapshot.verification.label}): ${bestWindowNote}`,
    bestOutdoorWindow,
    bestVentilationWindow,
    hasSuitableWindow,
    bestWindowNote,
    streakDays: params.existingStreakDays ?? 1,
    activities,
  };
}
