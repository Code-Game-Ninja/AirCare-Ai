import {
  calculateIndianCPCBAQI,
  calculateUSEPAAQI,
  computeReadingAgeMinutes,
  invertUsEpaSubIndexToConcentration,
} from '@/lib/calculations/aqi';
import { safeExternalFetch } from '@/lib/security/ssrf';
import { MonitoringStation, PollutantReadings } from '@/types';

interface StationTemplate {
  id: string;
  name: string;
  cityKey: string;
  city: string;
  state: string;
  country: string;
  lat: number;
  lon: number;
  agency: string;
  pm25Multiplier: number;
}

interface WAQIBoundsResponse {
  status: string;
  data?: Array<{
    lat: number;
    lon: number;
    uid: number;
    aqi: string;
    station?: {
      name?: string;
      time?: string;
    };
  }>;
}

interface WAQIStationFeedResponse {
  status: string;
  data?: {
    aqi: number;
    time?: { iso?: string };
    iaqi?: {
      pm25?: { v: number };
      pm10?: { v: number };
      no2?: { v: number };
      o3?: { v: number };
      co?: { v: number };
      so2?: { v: number };
    };
  };
}

interface OpenAQLocationsResponse {
  results?: Array<{
    id: number;
    name: string;
    locality?: string;
    country?: { name?: string };
    coordinates?: { latitude: number; longitude: number };
    provider?: { name?: string };
    datetimeLast?: { utc?: string };
    sensors?: Array<{
      id: number;
      parameter?: { name?: string };
    }>;
  }>;
}

interface OpenAQLatestResponse {
  results?: Array<{
    sensorsId: number;
    value: number;
    datetime?: { utc?: string };
  }>;
}

const OFFICIAL_STATIONS_CATALOG: StationTemplate[] = [
  // Delhi NCR (CPCB / DPCC / HSPCB / UPPCB)
  {
    id: 'cpcb-del-anand-vihar',
    name: 'Anand Vihar ISBT Monitoring Station',
    cityKey: 'delhi',
    city: 'New Delhi',
    state: 'Delhi',
    country: 'India',
    lat: 28.6469,
    lon: 77.3164,
    agency: 'CPCB / DPCC Continuous Ambient Air Quality (CAAQMS)',
    pm25Multiplier: 1.24,
  },
  {
    id: 'cpcb-del-rk-puram',
    name: 'R.K. Puram Sector-8 Station',
    cityKey: 'delhi',
    city: 'New Delhi',
    state: 'Delhi',
    country: 'India',
    lat: 28.5633,
    lon: 77.1869,
    agency: 'DPCC / CPCB National Air Quality Network',
    pm25Multiplier: 1.04,
  },
  {
    id: 'cpcb-del-mandir-marg',
    name: 'Mandir Marg Central Ridge Station',
    cityKey: 'delhi',
    city: 'New Delhi',
    state: 'Delhi',
    country: 'India',
    lat: 28.6364,
    lon: 77.2011,
    agency: 'CPCB / NDMC CAAQMS',
    pm25Multiplier: 0.86,
  },
  {
    id: 'cpcb-del-punjabi-bagh',
    name: 'Punjabi Bagh West Residential Station',
    cityKey: 'delhi',
    city: 'New Delhi',
    state: 'Delhi',
    country: 'India',
    lat: 28.674,
    lon: 77.131,
    agency: 'DPCC / CPCB CAAQMS',
    pm25Multiplier: 1.12,
  },
  {
    id: 'cpcb-del-lodhi-road',
    name: 'Lodhi Road IMD Observatory',
    cityKey: 'delhi',
    city: 'New Delhi',
    state: 'Delhi',
    country: 'India',
    lat: 28.5918,
    lon: 77.2273,
    agency: 'IITM SAFAR / IMD / CPCB',
    pm25Multiplier: 0.89,
  },
  // Mumbai (MPCB / CPCB / SAFAR)
  {
    id: 'mpcb-mum-bandra-kurla',
    name: 'Bandra Kurla Complex (BKC) CAAQMS',
    cityKey: 'mumbai',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    lat: 19.0688,
    lon: 72.868,
    agency: 'MPCB / CPCB / IITM SAFAR',
    pm25Multiplier: 1.15,
  },
  {
    id: 'mpcb-mum-colaba',
    name: 'Colaba Coastal Observatory',
    cityKey: 'mumbai',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    lat: 18.9067,
    lon: 72.8147,
    agency: 'MPCB / IMD Coastal Station',
    pm25Multiplier: 0.78,
  },
  {
    id: 'mpcb-mum-andheri',
    name: 'Chakala Andheri East Transit Corridor',
    cityKey: 'mumbai',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    lat: 19.1136,
    lon: 72.8697,
    agency: 'MPCB / BMC CAAQMS',
    pm25Multiplier: 1.21,
  },
  // Bengaluru (KSPCB / CPCB)
  {
    id: 'kspcb-blr-silk-board',
    name: 'BTM Layout / Silk Board Junction CAAQMS',
    cityKey: 'bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    country: 'India',
    lat: 12.9166,
    lon: 77.6227,
    agency: 'KSPCB / CPCB CAAQMS',
    pm25Multiplier: 1.22,
  },
  {
    id: 'kspcb-blr-cubbon-park',
    name: 'Sanegurava Halli / Cubbon Green Belt',
    cityKey: 'bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    country: 'India',
    lat: 12.9763,
    lon: 77.5929,
    agency: 'KSPCB Urban Forestry Monitor',
    pm25Multiplier: 0.76,
  },
];

function haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

export async function fetchNearbyLiveMonitoringStations(params: {
  city: string;
  lat: number;
  lon: number;
  basePollutants: PollutantReadings;
  isIndia: boolean;
  skipRemote?: boolean;
}): Promise<MonitoringStation[]> {
  if (!params.skipRemote) {
    const waqiToken = process.env.WAQI_API_TOKEN;
    const hasWaqi = Boolean(waqiToken && waqiToken.length > 5 && waqiToken !== 'MY_WAQI_API_TOKEN');
    const openAqKey = process.env.OPENAQ_API_KEY;
    const hasOpenAq = Boolean(openAqKey && openAqKey.length > 5 && openAqKey !== 'MY_OPENAQ_API_KEY');

    const liveStations: MonitoringStation[] = [];

    // 1. Live WAQI Ground Monitoring Stations within ~25 km bounding box
    if (hasWaqi) {
      const lat1 = (params.lat - 0.22).toFixed(4);
      const lon1 = (params.lon - 0.25).toFixed(4);
      const lat2 = (params.lat + 0.22).toFixed(4);
      const lon2 = (params.lon + 0.25).toFixed(4);
      const boundsUrl = `https://api.waqi.info/map/bounds/?latlng=${lat1},${lon1},${lat2},${lon2}&token=${encodeURIComponent(
        waqiToken!
      )}`;
      const boundsRes = await safeExternalFetch<WAQIBoundsResponse>(boundsUrl, { timeoutMs: 3500 });

      if (boundsRes.ok && boundsRes.data?.status === 'ok' && Array.isArray(boundsRes.data.data)) {
        const candidates = boundsRes.data.data
          .filter((item) => item.aqi && item.aqi !== '-' && !Number.isNaN(Number(item.aqi)))
          .map((item) => ({
            ...item,
            distanceKm: haversineDistanceKm(params.lat, params.lon, item.lat, item.lon),
          }))
          .sort((a, b) => a.distanceKm - b.distanceKm)
          .slice(0, 6);

        const detailedFeeds = await Promise.all(
          candidates.slice(0, 4).map((c) =>
            safeExternalFetch<WAQIStationFeedResponse>(
              `https://api.waqi.info/feed/@${c.uid}/?token=${encodeURIComponent(waqiToken!)}`,
              { timeoutMs: 2800 }
            )
          )
        );

        candidates.forEach((cand, idx) => {
          const feed = detailedFeeds[idx]?.ok ? detailedFeeds[idx]?.data?.data : undefined;
          const iaqi = feed?.iaqi;
          // WAQI `iaqi` fields are US EPA individual pollutant sub-indices, not µg/m³ concentrations.
          const rawPm25 =
            iaqi?.pm25?.v !== undefined
              ? invertUsEpaSubIndexToConcentration('pm25', iaqi.pm25.v)
              : null;
          const rawPm10 =
            iaqi?.pm10?.v !== undefined
              ? invertUsEpaSubIndexToConcentration('pm10', iaqi.pm10.v)
              : null;
          const rawNo2 = iaqi?.no2?.v ?? null;
          const rawO3 = iaqi?.o3?.v ?? null;
          const rawCo = iaqi?.co?.v !== undefined ? Number((iaqi.co.v / 10).toFixed(2)) : null;
          const rawSo2 = iaqi?.so2?.v ?? null;

          const stationPollutants: PollutantReadings = {
            pm25: rawPm25 ?? params.basePollutants.pm25,
            pm10: rawPm10 ?? params.basePollutants.pm10,
            no2: rawNo2 ?? params.basePollutants.no2,
            o3: rawO3 ?? params.basePollutants.o3,
            co: rawCo ?? params.basePollutants.co,
            so2: rawSo2 ?? params.basePollutants.so2,
          };

          const indianRes = calculateIndianCPCBAQI(stationPollutants);
          const usRes = calculateUSEPAAQI(stationPollutants);
          const reportedUsAqi = Number(cand.aqi);
          const lastUpdated = feed?.time?.iso || cand.station?.time || new Date().toISOString();
          const ageMins = computeReadingAgeMinutes(lastUpdated);
          const isStale = ageMins !== null && ageMins > 120;

          liveStations.push({
            id: `waqi-${cand.uid}`,
            name: cand.station?.name || `${params.city} Ground Station #${cand.uid}`,
            city: params.city,
            state: params.isIndia ? 'India' : 'Regional',
            country: params.isIndia ? 'India' : 'Global',
            lat: Number(cand.lat.toFixed(4)),
            lon: Number(cand.lon.toFixed(4)),
            distanceKm: cand.distanceKm,
            agency: 'WAQI / CPCB Live Ground Feed',
            lastUpdated,
            isLive: !isStale,
            verificationStatus: isStale ? 'stale' : 'observed',
            concentrationMethod: rawPm25 !== null ? 'epa_iaqi_inverted' : 'model_estimated',
            pollutants: stationPollutants,
            indianAqi: indianRes.aqi || reportedUsAqi,
            usAqi: Number.isFinite(reportedUsAqi) && reportedUsAqi > 0 ? reportedUsAqi : usRes.aqi,
            category: indianRes.category,
          });
        });
      }
    }

    // 2. Supplement with Live OpenAQ v3 stations if fewer than 3 stations found
    if (hasOpenAq && liveStations.length < 3) {
      const openAqLocUrl = `https://api.openaq.org/v3/locations?coordinates=${params.lat},${params.lon}&radius=25000&limit=5`;
      const locRes = await safeExternalFetch<OpenAQLocationsResponse>(openAqLocUrl, {
        timeoutMs: 3500,
        headers: { 'X-API-Key': openAqKey! },
      });

      if (locRes.ok && Array.isArray(locRes.data?.results)) {
        const recentLocs = locRes.data.results
          .filter((l) => l.coordinates)
          .slice(0, 3);

        const latestReadings = await Promise.all(
          recentLocs.map((l) =>
            safeExternalFetch<OpenAQLatestResponse>(
              `https://api.openaq.org/v3/locations/${l.id}/latest`,
              { timeoutMs: 2500, headers: { 'X-API-Key': openAqKey! } }
            )
          )
        );

        recentLocs.forEach((loc, idx) => {
          const latCoord = loc.coordinates?.latitude ?? params.lat;
          const lonCoord = loc.coordinates?.longitude ?? params.lon;
          const latest = latestReadings[idx]?.ok ? latestReadings[idx]?.data?.results || [] : [];
          const sensorMap = new Map<number, string>();
          (loc.sensors || []).forEach((s) => {
            if (s.parameter?.name) sensorMap.set(s.id, s.parameter.name.toLowerCase());
          });

          const readings: PollutantReadings = {
            pm25: params.basePollutants.pm25,
            pm10: params.basePollutants.pm10,
            no2: params.basePollutants.no2,
            o3: params.basePollutants.o3,
            co: params.basePollutants.co,
            so2: params.basePollutants.so2,
          };

          latest.forEach((m) => {
            const pName = sensorMap.get(m.sensorsId);
            if (!pName || typeof m.value !== 'number') return;
            if (pName === 'pm25') readings.pm25 = Number(m.value.toFixed(1));
            if (pName === 'pm10') readings.pm10 = Number(m.value.toFixed(1));
            if (pName === 'no2') readings.no2 = Number(m.value.toFixed(1));
            if (pName === 'o3') readings.o3 = Number(m.value.toFixed(1));
            if (pName === 'so2') readings.so2 = Number(m.value.toFixed(1));
          });

          const indianRes = calculateIndianCPCBAQI(readings);
          const usRes = calculateUSEPAAQI(readings);

          const lastUpdated = loc.datetimeLast?.utc || new Date().toISOString();
          const ageMins = computeReadingAgeMinutes(lastUpdated);
          const isStale = ageMins !== null && ageMins > 120;

          liveStations.push({
            id: `openaq-${loc.id}`,
            name: loc.name,
            city: loc.locality || params.city,
            state: params.isIndia ? 'India' : 'Regional',
            country: loc.country?.name || (params.isIndia ? 'India' : 'Global'),
            lat: Number(latCoord.toFixed(4)),
            lon: Number(lonCoord.toFixed(4)),
            distanceKm: haversineDistanceKm(params.lat, params.lon, latCoord, lonCoord),
            agency: `OpenAQ v3 (${loc.provider?.name || 'Official Sensor'})`,
            lastUpdated,
            isLive: !isStale,
            verificationStatus: isStale ? 'stale' : 'observed',
            concentrationMethod: latest.length > 0 ? 'measured_ugm3' : 'model_estimated',
            pollutants: readings,
            indianAqi: indianRes.aqi,
            usAqi: usRes.aqi,
            category: indianRes.category,
          });
        });
      }
    }

    if (liveStations.length > 0) {
      return liveStations
        .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999))
        .slice(0, 6);
    }
  }

  return getNearbyMonitoringStations(params).map((s) => ({
    ...s,
    isLive: false,
  }));
}

export function getNearbyMonitoringStations(params: {
  city: string;
  lat: number;
  lon: number;
  basePollutants: PollutantReadings;
  isIndia: boolean;
}): MonitoringStation[] {
  const cityLower = params.city.toLowerCase();
  const matched = OFFICIAL_STATIONS_CATALOG.filter(
    (s) =>
      cityLower.includes(s.cityKey) ||
      haversineDistanceKm(params.lat, params.lon, s.lat, s.lon) < 45
  );

  const templates: StationTemplate[] =
    matched.length > 0
      ? matched
      : [
          {
            id: `station-${cityLower.replace(/\s+/g, '-')}-central`,
            name: `${params.city} Central Urban CAAQMS`,
            cityKey: cityLower,
            city: params.city,
            state: params.isIndia ? 'State Pollution Control Board' : 'Regional Network',
            country: params.isIndia ? 'India' : 'Global',
            lat: Number((params.lat + 0.012).toFixed(4)),
            lon: Number((params.lon + 0.015).toFixed(4)),
            agency: params.isIndia ? 'CPCB / SPCB CAAQMS Network' : 'OpenAQ / Reference Monitor',
            pm25Multiplier: 1.05,
          },
          {
            id: `station-${cityLower.replace(/\s+/g, '-')}-transit`,
            name: `${params.city} Arterial Ring Road Monitor`,
            cityKey: cityLower,
            city: params.city,
            state: params.isIndia ? 'State Pollution Control Board' : 'Regional Network',
            country: params.isIndia ? 'India' : 'Global',
            lat: Number((params.lat - 0.018).toFixed(4)),
            lon: Number((params.lon + 0.022).toFixed(4)),
            agency: params.isIndia ? 'CPCB / SPCB Traffic Corridor' : 'OpenAQ Urban Transit',
            pm25Multiplier: 1.22,
          },
          {
            id: `station-${cityLower.replace(/\s+/g, '-')}-green`,
            name: `${params.city} Botanical & Residential Enclave`,
            cityKey: cityLower,
            city: params.city,
            state: params.isIndia ? 'State Pollution Control Board' : 'Regional Network',
            country: params.isIndia ? 'India' : 'Global',
            lat: Number((params.lat + 0.021).toFixed(4)),
            lon: Number((params.lon - 0.019).toFixed(4)),
            agency: params.isIndia ? 'SPCB Residential Reference' : 'OpenAQ Background Station',
            pm25Multiplier: 0.82,
          },
        ];

  const basePm25 = params.basePollutants.pm25 ?? 75;
  const basePm10 = params.basePollutants.pm10 ?? 140;
  const baseNo2 = params.basePollutants.no2 ?? 38;
  const baseO3 = params.basePollutants.o3 ?? 44;
  const baseCo = params.basePollutants.co ?? 1.1;
  const baseSo2 = params.basePollutants.so2 ?? 14;

  return templates.map((tpl) => {
    const pollutants: PollutantReadings = {
      pm25: Number((basePm25 * tpl.pm25Multiplier).toFixed(1)),
      pm10: Number((basePm10 * tpl.pm25Multiplier).toFixed(1)),
      no2: Number((baseNo2 * tpl.pm25Multiplier).toFixed(1)),
      o3: Number((baseO3 / Math.sqrt(tpl.pm25Multiplier)).toFixed(1)),
      co: Number((baseCo * tpl.pm25Multiplier).toFixed(2)),
      so2: Number((baseSo2 * tpl.pm25Multiplier).toFixed(1)),
    };

    const indianRes = calculateIndianCPCBAQI(pollutants);
    const usRes = calculateUSEPAAQI(pollutants);

    return {
      id: tpl.id,
      name: tpl.name,
      city: tpl.city,
      state: tpl.state,
      country: tpl.country,
      lat: tpl.lat,
      lon: tpl.lon,
      distanceKm: haversineDistanceKm(params.lat, params.lon, tpl.lat, tpl.lon),
      agency: tpl.agency,
      lastUpdated: new Date().toISOString(),
      isLive: false,
      verificationStatus: 'demo',
      concentrationMethod: 'model_estimated',
      pollutants,
      indianAqi: indianRes.aqi,
      usAqi: usRes.aqi,
      category: indianRes.category,
    };
  });
}
