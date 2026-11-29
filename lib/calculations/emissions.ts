import { TransportOptionComparison } from '@/types';

/**
 * Transparent passenger-kilometer CO2e emission factors (g CO2 / km per passenger).
 * Sources: India GHG Program / DEFRA / IEA urban transport lifecycle factors.
 */
export const EMISSION_FACTORS_G_PER_KM: Record<
  'car_petrol' | 'car_diesel' | 'car_ev' | 'carpool' | 'bus' | 'metro' | 'two_wheeler' | 'cycling' | 'walking',
  {
    label: string;
    co2PerKm: number;
    avgSpeedKmh: number;
    infiltrationRatio: number; // Ratio of cabin/breathed PM2.5 to outdoor ambient PM2.5 (weighted by ventilation rate)
    methodology: string;
  }
> = {
  car_petrol: {
    label: 'Single-Occupancy Petrol Car',
    co2PerKm: 172,
    avgSpeedKmh: 24,
    infiltrationRatio: 0.45, // AC recirculation mode
    methodology: '172 g CO2/km average urban hatchback/sedan under stop-and-go traffic.',
  },
  car_diesel: {
    label: 'Single-Occupancy Diesel Car',
    co2PerKm: 168,
    avgSpeedKmh: 24,
    infiltrationRatio: 0.48,
    methodology: '168 g CO2/km tailpipe CO2 (plus higher local NOx/PM exhaust footprint).',
  },
  car_ev: {
    label: 'Electric Vehicle (Grid-Charged)',
    co2PerKm: 64,
    avgSpeedKmh: 25,
    infiltrationRatio: 0.40, // Modern cabin HEPA filtration
    methodology: '64 g CO2/km accounting for grid electricity generation mix; zero tailpipe PM2.5.',
  },
  carpool: {
    label: 'Verified 3-Person Carpool (AC Recirculate)',
    co2PerKm: 58,
    avgSpeedKmh: 23,
    infiltrationRatio: 0.45,
    methodology: '58 g CO2/passenger-km (172 g/km shared across 3 commuters).',
  },
  bus: {
    label: 'AC Electric / CNG City Bus',
    co2PerKm: 38,
    avgSpeedKmh: 20,
    infiltrationRatio: 0.55,
    methodology: '38 g CO2/passenger-km based on average urban bus occupancy.',
  },
  metro: {
    label: 'Urban Rail / Metro Transit',
    co2PerKm: 22,
    avgSpeedKmh: 34,
    infiltrationRatio: 0.35, // Underground/elevated HVAC filtered coaches
    methodology: '22 g CO2/passenger-km with regenerative braking and HVAC air filtration.',
  },
  two_wheeler: {
    label: 'Motorized Two-Wheeler',
    co2PerKm: 68,
    avgSpeedKmh: 26,
    infiltrationRatio: 1.15, // Direct tailpipe plume exposure in traffic
    methodology: '68 g CO2/km; high personal PM2.5 inhalation due to open traffic plume proximity.',
  },
  cycling: {
    label: 'Active Cycling',
    co2PerKm: 0,
    avgSpeedKmh: 15,
    infiltrationRatio: 2.3, // 2.3x minute-ventilation respiratory intake multiplier
    methodology: '0 g direct tailpipe CO2; respiratory minute volume increases ~2.3x during cycling.',
  },
  walking: {
    label: 'Active Walking',
    co2PerKm: 0,
    avgSpeedKmh: 5,
    infiltrationRatio: 1.6, // 1.6x minute-ventilation intake + longer duration
    methodology: '0 g direct tailpipe CO2; elevated duration and breathing volume outdoors.',
  },
};

/**
 * Compares transportation modes for a given distance, outdoor AQI, and outdoor PM2.5.
 * Never encourages walking or cycling through severe pollution just to reduce carbon emissions.
 */
export function compareTransportationModes(params: {
  distanceKm: number;
  outdoorAqi: number;
  outdoorPm25: number;
  baselineMode?: keyof typeof EMISSION_FACTORS_G_PER_KM;
  tempC?: number;
}): TransportOptionComparison[] {
  const distance = Math.max(0.5, params.distanceKm);
  const baselineKey = params.baselineMode ?? 'car_petrol';
  const baselineCo2 = Math.round(distance * EMISSION_FACTORS_G_PER_KM[baselineKey].co2PerKm);

  const modesToCompare: ('metro' | 'carpool' | 'bus' | 'car_ev' | 'cycling' | 'walking' | 'car_petrol')[] = [
    'metro',
    'carpool',
    'bus',
    'car_ev',
    'cycling',
    'walking',
    'car_petrol',
  ];

  const isSmogUnsafeForActive = params.outdoorAqi > 150 || params.outdoorPm25 > 65;
  const isSevereSmog = params.outdoorAqi > 200 || params.outdoorPm25 > 90;
  const baseSpec = EMISSION_FACTORS_G_PER_KM[baselineKey];
  const baselineMinutes = Math.max(5, Math.round((distance / baseSpec.avgSpeedKmh) * 60));
  const baselineIntakeRate = baselineKey === 'cycling' ? 28 : baselineKey === 'walking' ? 18 : 9; // L/min
  const baselineDoseUg =
    params.outdoorPm25 * baseSpec.infiltrationRatio * (baselineIntakeRate / 1000) * baselineMinutes;

  return modesToCompare.map((modeKey) => {
    const spec = EMISSION_FACTORS_G_PER_KM[modeKey];
    const co2Grams = Math.round(distance * spec.co2PerKm);
    const co2SavedGrams = Math.max(0, baselineCo2 - co2Grams);
    const estimatedMinutes = Math.max(5, Math.round((distance / spec.avgSpeedKmh) * 60));
    const effectivePm25Dose = Math.round(params.outdoorPm25 * spec.infiltrationRatio);
    const intakeLPerMin = modeKey === 'cycling' ? 28 : modeKey === 'walking' ? 18 : 9;
    const tripDoseUg = Number(
      (params.outdoorPm25 * spec.infiltrationRatio * (intakeLPerMin / 1000) * estimatedMinutes).toFixed(1)
    );
    const doseSavingsPct =
      baselineDoseUg > 0 ? Math.round(((baselineDoseUg - tripDoseUg) / baselineDoseUg) * 100) : 0;

    const isActiveMode = modeKey === 'cycling' || modeKey === 'walking';
    const tooFarForWalking = modeKey === 'walking' && distance > 4.5;
    const tooFarForCycling = modeKey === 'cycling' && distance > 14;

    let safetyLockActive = false;
    let safetyReason = 'Practical and safe under current ambient conditions.';
    let exposureLevel: TransportOptionComparison['exposureLevel'] = 'Low';

    if (effectivePm25Dose > 120) {
      exposureLevel = 'Hazardous';
    } else if (effectivePm25Dose > 60) {
      exposureLevel = 'High';
    } else if (effectivePm25Dose > 30) {
      exposureLevel = 'Moderate';
    }

    if (isActiveMode && isSmogUnsafeForActive) {
      safetyLockActive = true;
      exposureLevel = isSevereSmog ? 'Hazardous' : 'High';
      safetyReason = `Not recommended: Outdoor AQI is ${params.outdoorAqi} (PM2.5 ${Math.round(params.outdoorPm25)} µg/m³). ${spec.label} increases respiratory ventilation by ${spec.infiltrationRatio}x, causing unsafe fine particulate deposition despite zero carbon emissions.`;
    } else if (tooFarForWalking || tooFarForCycling) {
      safetyLockActive = true;
      safetyReason = `Distance (${distance} km) exceeds practical daily range for ${spec.label.toLowerCase()}.`;
    } else if (modeKey === 'car_petrol') {
      safetyReason = 'Baseline high-emission single-occupancy vehicle; use internal AC recirculation if driven.';
    } else if (modeKey === 'metro') {
      safetyReason = `Lowest personal PM2.5 dose (~${tripDoseUg} µg over ${estimatedMinutes}m vs ${baselineDoseUg.toFixed(1)} µg on ${baseSpec.label}; ${doseSavingsPct > 0 ? `${doseSavingsPct}% lower cumulative intake` : 'lowest intake'}) and ${baselineCo2 > 0 ? Math.round((co2SavedGrams / baselineCo2) * 100) : 0}% lower CO2 than your baseline.`;
    }

    const isRecommended =
      !safetyLockActive &&
      (modeKey === 'metro' ||
        modeKey === 'carpool' ||
        (modeKey === 'cycling' && !isSmogUnsafeForActive && distance <= 8));

    return {
      mode: spec.label,
      modeKey,
      estimatedMinutes,
      co2Grams,
      co2SavedGrams,
      exposureLevel,
      inCabinPm25Estimate: effectivePm25Dose,
      tripDoseUg,
      doseSavingsPct,
      isRecommended,
      safetyLockActive,
      safetyReason,
      accessibilityNote:
        modeKey === 'metro'
          ? 'Step-free elevator access & climate-controlled coaches; wear N95 during last-mile station walk.'
          : modeKey === 'carpool'
          ? 'Door-to-door comfort; keep windows closed and set HVAC to internal recirculation.'
          : modeKey === 'bus'
          ? 'Prefer AC low-floor electric buses where windows remain closed against road dust.'
          : 'Check route infrastructure and lighting before departure.',
    };
  });
}

/**
 * Calculates required Clean Air Delivery Rate (CADR) for an indoor room during winter smog.
 */
export function calculateRoomHepaRequirements(params: {
  areaSqFt: number;
  ceilingHeightFt?: number;
  outdoorPm25: number;
}) {
  const areaSqFt = Math.max(50, params.areaSqFt);
  const heightFt = params.ceilingHeightFt ?? 9.5;
  const volumeCuFt = areaSqFt * heightFt;
  const volumeM3 = volumeCuFt * 0.0283168;

  // Target Air Changes per Hour (ACH): 5 ACH normal, 6 ACH during severe winter smog (PM2.5 > 120)
  const targetAch = params.outdoorPm25 > 120 ? 6 : 4.8;
  const requiredCadrM3h = Math.round(volumeM3 * targetAch);
  const requiredCadrCfm = Math.round(requiredCadrM3h / 1.699);

  return {
    areaSqFt,
    volumeM3: Math.round(volumeM3),
    targetAch,
    requiredCadrM3h,
    requiredCadrCfm,
    filterGrade: 'True HEPA H13 (99.95% @ 0.3 µm) + Activated Carbon Pellet Bed',
    houseplantDisclaimer:
      'Scientific Note: Houseplants cannot replace mechanical HEPA filtration. NASA chamber studies show you would need 100–1,000 plants per square meter to match the particulate removal rate of a single True HEPA H13 air purifier.',
  };
}
