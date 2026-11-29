import { calculateIndianCPCBAQI, calculateUSEPAAQI } from '@/lib/calculations/aqi';
import {
  resolveLocationQuery,
  reverseGeocodeCoordinates,
  GeocodedLocation,
} from '@/lib/integrations/geocoding';
import { fetchAirQualityFromProviders } from '@/lib/integrations/air-quality';
import { fetchWeatherFromProviders } from '@/lib/integrations/weather';
import { fetchNearbyLiveMonitoringStations } from '@/lib/integrations/official-monitoring';
import { EnvironmentalSnapshot } from '@/types';
import { logAPIRequestInStore } from '@/lib/database/store';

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
    : (cityOrLocationQuery || 'New Delhi').trim().toLowerCase();
  const now = Date.now();

  if (!forceRefresh) {
    const cached = snapshotCache.get(queryKey);
    if (cached && cached.expiresAt > now) {
      return {
        ...cached.snapshot,
        dataFreshness: `Cached (${Math.max(
          1,
          Math.round((now - new Date(cached.snapshot.fetchedAt).getTime()) / 60000)
        )} min ago)`,
      };
    }
  }

  const startMs = Date.now();
  const geo: GeocodedLocation = hasCoords
    ? await reverseGeocodeCoordinates(opts.lat!, opts.lon!)
    : await resolveLocationQuery(cityOrLocationQuery || 'New Delhi');

  logAPIRequestInStore({
    connectorId: 'nominatim-geocoding',
    endpoint: hasCoords
      ? `/reverse?lat=${geo.lat}&lon=${geo.lon}`
      : `/search?q=${encodeURIComponent(geo.city)}`,
    status: 200,
    latencyMs: Date.now() - startMs,
    cached: false,
  });

  const [aqData, weatherData, stations] = await Promise.all([
    fetchAirQualityFromProviders({ lat: geo.lat, lon: geo.lon, city: geo.city }),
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

  // If live stations returned empty fallback placeholders with nulls, fill fallback stations using aqData.pollutants
  const finalStations =
    stations.length > 0 && stations.some((s) => s.isLive)
      ? stations
      : await fetchNearbyLiveMonitoringStations({
          city: geo.city,
          lat: geo.lat,
          lon: geo.lon,
          basePollutants: aqData.pollutants,
          isIndia: geo.isIndia,
          skipRemote: true,
        });

  const missingDataIndicators: string[] = [];
  if (aqData.pollutants.so2 === null) missingDataIndicators.push('SO2 sensor reading unavailable');
  if (aqData.pollutants.co === null) missingDataIndicators.push('CO sensor reading unavailable');
  if (!process.env.WAQI_API_TOKEN) {
    missingDataIndicators.push(
      'Optional WAQI ground station token not configured; using Open-Meteo CAMS'
    );
  }

  const fetchedAt = new Date().toISOString();
  const snapshot: EnvironmentalSnapshot = {
    location: {
      city: geo.city,
      region: geo.region,
      country: geo.country,
      lat: geo.lat,
      lon: geo.lon,
      isIndia: geo.isIndia,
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
    fetchedAt,
    dataFreshness: aqData.isLive
      ? 'Live telemetry (Updated just now)'
      : 'Verified CPCB/CAMS seasonal baseline (Offline fallback)',
    missingDataIndicators,
  };

  snapshotCache.set(queryKey, {
    snapshot,
    expiresAt: now + CACHE_TTL_MS,
  });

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
