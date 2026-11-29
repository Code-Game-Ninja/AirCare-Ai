import {
  calculateIndianCPCBAQI,
  calculateUSEPAAQI,
  computeReadingAgeMinutes,
} from '@/lib/calculations/aqi';
import {
  resolveLocationQuery,
  reverseGeocodeCoordinates,
  GeocodedLocation,
} from '@/lib/integrations/geocoding';
import { fetchAirQualityFromProviders } from '@/lib/integrations/air-quality';
import { fetchWeatherFromProviders } from '@/lib/integrations/weather';
import { fetchNearbyLiveMonitoringStations } from '@/lib/integrations/official-monitoring';
import { DataVerificationMeta, EnvironmentalSnapshot } from '@/types';
import { incrementPilotMetric, logAPIRequestInStore } from '@/lib/database/store';

interface CacheEntry {
  snapshot: EnvironmentalSnapshot;
  expiresAt: number;
}

const snapshotCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5-minute freshness cache

export interface OrchestrateOptions {
  lat?: number;
  lon?: number;
  forceRefresh?: boolean;
  allowDemoFallback?: boolean;
}

/**
 * Central API Orchestration Engine (`lib/ai/api-orchestrator.ts`)
 * - Determines required environmental data connectors
 * - Executes parallel requests to Geocoding, Air Quality, Weather, and Live Ground Monitoring Stations
 * - Normalizes inconsistent units and calculates authentic Indian CPCB National AQI + US EPA AQI
 * - Tracks data freshness, missing data indicators, and request telemetry logs
 */
export async function orchestrateEnvironmentalData(
  cityOrLocationQuery: string,
  forceRefreshOrOptions: boolean | OrchestrateOptions = false
): Promise<EnvironmentalSnapshot> {
  const opts: OrchestrateOptions =
    typeof forceRefreshOrOptions === 'boolean'
      ? { forceRefresh: forceRefreshOrOptions }
      : forceRefreshOrOptions;
  const forceRefresh = Boolean(opts.forceRefresh);
  const hasCoords =
    typeof opts.lat === 'number' &&
    typeof opts.lon === 'number' &&
    Number.isFinite(opts.lat) &&
    Number.isFinite(opts.lon);

  const queryKey = hasCoords
    ? `gps:${opts.lat!.toFixed(3)},${opts.lon!.toFixed(3)}`
    : `${(cityOrLocationQuery || 'New Delhi').trim().toLowerCase()}:${opts.allowDemoFallback ? 'demo' : 'real'}`;
  const now = Date.now();
  incrementPilotMetric('orchestrationsTotal', 1);
  if (!hasCoords) incrementPilotMetric('cityLookupsTotal', 1);

  if (!forceRefresh) {
    const cached = snapshotCache.get(queryKey);
    if (cached && cached.expiresAt > now) {
      incrementPilotMetric('cacheHits', 1);
      if (!hasCoords && cached.snapshot.location.resolved !== false) {
        incrementPilotMetric('cityLookupsResolved', 1);
      }
      const ageMins = computeReadingAgeMinutes(cached.snapshot.verification.observedAt, now);
      return {
        ...cached.snapshot,
        verification: {
          ...cached.snapshot.verification,
          ageMinutes: ageMins,
        },
        dataFreshness: `Cached · ${cached.snapshot.verification.label} (${Math.max(
          1,
          Math.round((now - new Date(cached.snapshot.fetchedAt).getTime()) / 60000)
        )} min ago)`,
      };
    }
  }

  const startMs = Date.now();
  const geo: GeocodedLocation = hasCoords
    ? { ...(await reverseGeocodeCoordinates(opts.lat!, opts.lon!)), resolved: true }
    : await resolveLocationQuery(cityOrLocationQuery || 'New Delhi');

  const isGeoResolved = geo.resolved !== false;
  if (!hasCoords && isGeoResolved) {
    incrementPilotMetric('cityLookupsResolved', 1);
  }

  logAPIRequestInStore({
    connectorId: 'nominatim-geocoding',
    endpoint: hasCoords
      ? `/reverse?lat=${geo.lat}&lon=${geo.lon}`
      : `/search?q=${encodeURIComponent(geo.city)}`,
    status: isGeoResolved ? 200 : 404,
    latencyMs: Date.now() - startMs,
    cached: false,
  });

  if (!isGeoResolved) {
    incrementPilotMetric('unavailableResponses', 1);
    const nowIso = new Date().toISOString();
    const emptyPollutants = { pm25: null, pm10: null, no2: null, o3: null, co: null, so2: null };
    return {
      location: {
        city: geo.city,
        region: geo.region,
        country: geo.country,
        lat: 0,
        lon: 0,
        isIndia: false,
        resolved: false,
        resolutionNote: geo.resolutionNote,
      },
      pollutants: emptyPollutants,
      indianAqi: calculateIndianCPCBAQI(emptyPollutants),
      usAqi: calculateUSEPAAQI(emptyPollutants),
      weather: {
        temperatureC: 0,
        humidityPercent: 0,
        windSpeedKmh: 0,
        windDirectionDeg: 0,
        conditionText: 'Unavailable (Location unverified)',
        inversionRisk: 'Moderate',
        isObserved: false,
      },
      hourly: [],
      daily: [],
      historical7d: [],
      stations: [],
      sources: [
        {
          id: 'location-unresolved',
          name: 'Location Resolution Unavailable',
          providerUrl: 'https://nominatim.openstreetmap.org/',
          dataType: 'reference_station',
          timestamp: nowIso,
          latencyMs: Date.now() - startMs,
          status: 'fallback',
          coverageNote: geo.resolutionNote || `Could not verify location "${cityOrLocationQuery}".`,
        },
      ],
      verification: {
        status: 'unavailable',
        label: 'Unavailable',
        sourceName: geo.source,
        observedAt: nowIso,
        ageMinutes: null,
        locationResolved: false,
        canTriggerLiveAlerts: false,
        averagingNote: 'Location verification required before calculating AQI or triggering alerts.',
        reason: geo.resolutionNote,
      },
      fetchedAt: nowIso,
      dataFreshness: 'Unavailable (Location unverified)',
      missingDataIndicators: [
        geo.resolutionNote || `Could not resolve "${cityOrLocationQuery}" to verified coordinates.`,
      ],
    };
  }

  const [aqData, weatherData, stations] = await Promise.all([
    fetchAirQualityFromProviders({
      lat: geo.lat,
      lon: geo.lon,
      city: geo.city,
      allowDemoFallback: opts.allowDemoFallback,
    }),
    fetchWeatherFromProviders({ lat: geo.lat, lon: geo.lon, city: geo.city }),
    fetchNearbyLiveMonitoringStations({
      city: geo.city,
      lat: geo.lat,
      lon: geo.lon,
      basePollutants: { pm25: null, pm10: null, no2: null, o3: null, co: null, so2: null },
      isIndia: geo.isIndia,
    }),
  ]);

  const allSources = [
    ...aqData.sources,
    weatherData.source,
    ...weatherData.extraSources,
  ];

  logAPIRequestInStore({
    connectorId: 'open-meteo-aq',
    endpoint: `/v1/air-quality?lat=${geo.lat}&lon=${geo.lon}`,
    status: aqData.isLive ? 200 : 206,
    latencyMs: aqData.sources.find((s) => s.id === 'open-meteo-aq')?.latencyMs ?? 45,
    cached: false,
  });

  const waqiSource = aqData.sources.find((s) => s.id === 'waqi-live');
  if (waqiSource) {
    logAPIRequestInStore({
      connectorId: 'waqi-aqicn',
      endpoint: `/feed/geo:${geo.lat};${geo.lon}`,
      status: 200,
      latencyMs: waqiSource.latencyMs,
      cached: false,
    });
  }

  const openAqSource = aqData.sources.find((s) => s.id === 'openaq-v3');
  if (openAqSource) {
    logAPIRequestInStore({
      connectorId: 'openaq-v3',
      endpoint: `/v3/locations?coordinates=${geo.lat},${geo.lon}`,
      status: 200,
      latencyMs: openAqSource.latencyMs,
      cached: false,
    });
  }

  logAPIRequestInStore({
    connectorId: 'open-meteo-weather',
    endpoint: `/v1/forecast?lat=${geo.lat}&lon=${geo.lon}`,
    status: weatherData.weather.isObserved ? 200 : 206,
    latencyMs: weatherData.source.latencyMs,
    cached: false,
  });

  const weatherApiSource = weatherData.extraSources.find((s) => s.id === 'weatherapi-com');
  if (weatherApiSource) {
    logAPIRequestInStore({
      connectorId: 'weatherapi-com',
      endpoint: `/v1/current.json?q=${geo.lat},${geo.lon}`,
      status: 200,
      latencyMs: weatherApiSource.latencyMs,
      cached: false,
    });
  }

  const indianAqi = calculateIndianCPCBAQI(aqData.pollutants);
  const usAqi = calculateUSEPAAQI(aqData.pollutants);

  // Populate fallback demo stations ONLY when demo mode is explicitly active; omit synthetic stations when unavailable
  const finalStations =
    stations.length > 0 && stations.some((s) => s.isLive || s.verificationStatus === 'stale')
      ? stations
      : aqData.providerStatus === 'demo'
      ? await fetchNearbyLiveMonitoringStations({
          city: geo.city,
          lat: geo.lat,
          lon: geo.lon,
          basePollutants: aqData.pollutants,
          isIndia: geo.isIndia,
          skipRemote: true,
        })
      : [];

  const missingDataIndicators: string[] = [];
  if (aqData.pollutants.pm25 === null) missingDataIndicators.push('PM2.5 sensor reading unavailable');
  if (aqData.pollutants.pm10 === null) missingDataIndicators.push('PM10 sensor reading unavailable');
  if (aqData.pollutants.so2 === null) missingDataIndicators.push('SO2 sensor reading unavailable');
  if (aqData.pollutants.co === null) missingDataIndicators.push('CO sensor reading unavailable');

  const fetchedAt = new Date().toISOString();
  const observedSource =
    aqData.sources.find((s) => s.id === 'waqi-live') ||
    aqData.sources.find((s) => s.id === 'openaq-v3');
  const modelSource = aqData.sources.find((s) => s.id === 'open-meteo-aq');
  const primarySource = observedSource || modelSource || aqData.sources[0];
  const observedAt = primarySource?.timestamp || fetchedAt;
  const ageMinutes = computeReadingAgeMinutes(observedAt, now);

  let verStatus: DataVerificationMeta['status'] = aqData.providerStatus;
  if ((verStatus === 'observed' || verStatus === 'model_forecast') && ageMinutes !== null && ageMinutes > 120) {
    verStatus = 'stale';
  }

  const labelMap: Record<DataVerificationMeta['status'], DataVerificationMeta['label']> = {
    observed: 'Observed',
    model_forecast: 'Model forecast',
    stale: 'Stale',
    demo: 'Demo',
    unavailable: 'Unavailable',
  };

  const canTriggerLiveAlerts = verStatus === 'observed' || verStatus === 'model_forecast';
  if (verStatus === 'observed' || verStatus === 'model_forecast') incrementPilotMetric('freshResponses', 1);
  else if (verStatus === 'stale') incrementPilotMetric('staleResponses', 1);
  else if (verStatus === 'demo') incrementPilotMetric('demoResponses', 1);
  else incrementPilotMetric('unavailableResponses', 1);

  const verification: DataVerificationMeta = {
    status: verStatus,
    label: labelMap[verStatus],
    sourceName: primarySource?.name || 'Environmental Orchestrator',
    observedAt,
    ageMinutes,
    locationResolved: true,
    canTriggerLiveAlerts,
    averagingNote:
      'PM2.5/PM10/NO2/SO2 evaluated on 24h CPCB/EPA standard breakpoints; O3/CO on 8h averaging windows. WAQI IAQI sub-indices converted back to µg/m³.',
    reason:
      verStatus === 'unavailable'
        ? 'Upstream telemetry feeds did not respond in time; live alerts disabled.'
        : verStatus === 'demo'
        ? 'Offline demo baseline active; do not rely on this for live alerts.'
        : verStatus === 'stale'
        ? `Last provider update was ${ageMinutes} minutes ago (>120 min threshold).`
        : undefined,
  };

  const ageText = ageMinutes === null ? 'time unknown' : ageMinutes <= 2 ? 'just now' : `${ageMinutes} min ago`;

  const snapshot: EnvironmentalSnapshot = {
    location: {
      city: geo.city,
      region: geo.region,
      country: geo.country,
      lat: geo.lat,
      lon: geo.lon,
      isIndia: geo.isIndia,
      resolved: true,
    },
    pollutants: aqData.pollutants,
    indianAqi,
    usAqi,
    weather: weatherData.weather,
    hourly: aqData.hourly,
    daily: aqData.daily,
    historical7d: aqData.historical7d,
    stations: finalStations,
    sources: allSources,
    verification,
    fetchedAt,
    dataFreshness:
      verStatus === 'unavailable'
        ? 'Unavailable — Providers offline'
        : verStatus === 'demo'
        ? 'Demo Baseline (Offline · Not Live)'
        : `${labelMap[verStatus]} (${ageText})`,
    missingDataIndicators,
  };

  if (verStatus !== 'unavailable') {
    snapshotCache.set(queryKey, {
      snapshot,
      expiresAt: now + CACHE_TTL_MS,
    });
  }

  return snapshot;
}

/**
 * Analyzes a natural language query to determine which external data connectors
 * and internal tools are needed before invoking the LLM.
 */
export function analyzeQueryDataRequirements(userPrompt: string): {
  detectedCity: string | null;
  requiresAirQuality: boolean;
  requiresForecast: boolean;
  requiresWeather: boolean;
  requiresStations: boolean;
  requiresTransportComparison: boolean;
  requiresIndoorGuidance: boolean;
  requiresDailyRoutine: boolean;
} {
  const lower = userPrompt.toLowerCase();
  const cityMatchers = [
    'delhi',
    'new delhi',
    'mumbai',
    'bengaluru',
    'bangalore',
    'kolkata',
    'chennai',
    'hyderabad',
    'pune',
    'gurugram',
    'noida',
    'lucknow',
    'london',
    'san francisco',
  ];

  let detectedCity: string | null = null;
  for (const c of cityMatchers) {
    if (lower.includes(c)) {
      detectedCity = c;
      break;
    }
  }

  if (!detectedCity) {
    const placeMatch = userPrompt.match(
      /\b(?:in|at|for|around|near)\s+([A-Za-z][a-zA-Z.-]+(?:\s+[A-Za-z][a-zA-Z.-]+)?)/i
    );
    const candidate = placeMatch?.[1]?.trim();
    const stopWords = new Set([
      'the',
      'my',
      'this',
      'that',
      'your',
      'our',
      'a',
      'an',
      'india',
      'winter',
      'smog',
      'morning',
      'evening',
      'afternoon',
      'night',
      'today',
      'tomorrow',
      'now',
      'right',
      'home',
      'room',
      'bedroom',
      'office',
      'outside',
      'indoors',
      'outdoors',
      'air',
      'aqi',
      'city',
      'area',
      'delhi',
    ]);
    if (candidate) {
      const words = candidate.split(/\s+/).filter((w) => !stopWords.has(w.toLowerCase()));
      if (words.length > 0 && words.join(' ').length >= 3) {
        detectedCity = words.join(' ');
      }
    }
  }

  return {
    detectedCity,
    requiresAirQuality: true,
    requiresForecast: /tomorrow|morning|evening|later|week|forecast|when|time|schedule|plan/i.test(lower),
    requiresWeather: /weather|wind|humidity|fog|smog|inversion|exercise|run|outside|outdoor/i.test(lower),
    requiresStations: /station|monitor|nearby|sensor|cpcb|area/i.test(lower),
    requiresTransportComparison: /commute|transport|metro|car|bus|cycle|cycling|walk|emission|co2|travel/i.test(
      lower
    ),
    requiresIndoorGuidance: /indoor|purifier|hepa|room|ventilat|window|home|house|cook|child|family/i.test(
      lower
    ),
    requiresDailyRoutine: /routine|plan|schedule|day|daily|children|exercise/i.test(lower),
  };
}
