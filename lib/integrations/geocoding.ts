import { safeExternalFetch } from '@/lib/security/ssrf';

export interface GeocodedLocation {
  city: string;
  region: string;
  country: string;
  lat: number;
  lon: number;
  isIndia: boolean;
  source: string;
}

/**
 * Curated high-precision reference coordinates for key Indian and global monitoring hubs.
 * Ensures instant zero-latency resolution and deterministic fallback if external geocoding is rate-limited.
 */
export const KNOWN_CITIES: Record<string, GeocodedLocation> = {
  delhi: {
    city: 'New Delhi',
    region: 'Delhi NCR',
    country: 'India',
    lat: 28.6139,
    lon: 77.209,
    isIndia: true,
    source: 'CPCB / Nominatim Reference Index',
  },
  'new delhi': {
    city: 'New Delhi',
    region: 'Delhi NCR',
    country: 'India',
    lat: 28.6139,
    lon: 77.209,
    isIndia: true,
    source: 'CPCB / Nominatim Reference Index',
  },
  mumbai: {
    city: 'Mumbai',
    region: 'Maharashtra',
    country: 'India',
    lat: 19.076,
    lon: 72.8777,
    isIndia: true,
    source: 'CPCB / Nominatim Reference Index',
  },
  bengaluru: {
    city: 'Bengaluru',
    region: 'Karnataka',
    country: 'India',
    lat: 12.9716,
    lon: 77.5946,
    isIndia: true,
    source: 'CPCB / Nominatim Reference Index',
  },
  bangalore: {
    city: 'Bengaluru',
    region: 'Karnataka',
    country: 'India',
    lat: 12.9716,
    lon: 77.5946,
    isIndia: true,
    source: 'CPCB / Nominatim Reference Index',
  },
  kolkata: {
    city: 'Kolkata',
    region: 'West Bengal',
    country: 'India',
    lat: 22.5726,
    lon: 88.3639,
    isIndia: true,
    source: 'CPCB / Nominatim Reference Index',
  },
  chennai: {
    city: 'Chennai',
    region: 'Tamil Nadu',
    country: 'India',
    lat: 13.0827,
    lon: 80.2707,
    isIndia: true,
    source: 'CPCB / Nominatim Reference Index',
  },
  hyderabad: {
    city: 'Hyderabad',
    region: 'Telangana',
    country: 'India',
    lat: 17.385,
    lon: 78.4867,
    isIndia: true,
    source: 'CPCB / Nominatim Reference Index',
  },
  pune: {
    city: 'Pune',
    region: 'Maharashtra',
    country: 'India',
    lat: 18.5204,
    lon: 73.8567,
    isIndia: true,
    source: 'CPCB / Nominatim Reference Index',
  },
  gurugram: {
    city: 'Gurugram',
    region: 'Haryana (NCR)',
    country: 'India',
    lat: 28.4595,
    lon: 77.0266,
    isIndia: true,
    source: 'CPCB / Nominatim Reference Index',
  },
  noida: {
    city: 'Noida',
    region: 'Uttar Pradesh (NCR)',
    country: 'India',
    lat: 28.5355,
    lon: 77.391,
    isIndia: true,
    source: 'CPCB / Nominatim Reference Index',
  },
  lucknow: {
    city: 'Lucknow',
    region: 'Uttar Pradesh',
    country: 'India',
    lat: 26.8467,
    lon: 80.9462,
    isIndia: true,
    source: 'CPCB / Nominatim Reference Index',
  },
  london: {
    city: 'London',
    region: 'Greater London',
    country: 'United Kingdom',
    lat: 51.5072,
    lon: -0.1276,
    isIndia: false,
    source: 'OpenStreetMap Nominatim',
  },
  'san francisco': {
    city: 'San Francisco',
    region: 'California',
    country: 'United States',
    lat: 37.7749,
    lon: -122.4194,
    isIndia: false,
    source: 'OpenStreetMap Nominatim',
  },
};

interface NominatimItem {
  lat: string;
  lon: string;
  display_name: string;
  address?: {
    suburb?: string;
    neighbourhood?: string;
    city_district?: string;
    city?: string;
    town?: string;
    village?: string;
    state_district?: string;
    state?: string;
    country?: string;
    country_code?: string;
  };
}

function parseNominatimAddress(
  item: NominatimItem,
  fallbackCity: string,
  lat: number,
  lon: number,
  source: string
): GeocodedLocation {
  const parts = (item.display_name || '').split(',').map((s) => s.trim()).filter(Boolean);
  const locality = item.address?.suburb || item.address?.neighbourhood;
  const cityCore =
    item.address?.city ||
    item.address?.town ||
    item.address?.village ||
    item.address?.state_district ||
    parts[0] ||
    fallbackCity;
  const city = locality && cityCore && locality !== cityCore ? `${locality}, ${cityCore}` : cityCore;
  const region = item.address?.state || parts[1] || '';
  const country = item.address?.country || parts[parts.length - 1] || 'India';
  const isIndia =
    country.toLowerCase().includes('india') ||
    item.address?.country_code?.toLowerCase() === 'in';

  return {
    city,
    region,
    country,
    lat: Number(lat.toFixed(4)),
    lon: Number(lon.toFixed(4)),
    isIndia,
    source,
  };
}

export async function reverseGeocodeCoordinates(
  lat: number,
  lon: number,
  labelOverride?: string
): Promise<GeocodedLocation> {
  const url = `https://nominatim.openstreetmap.org/reverse?lat=${encodeURIComponent(
    lat.toFixed(5)
  )}&lon=${encodeURIComponent(lon.toFixed(5))}&format=json&addressdetails=1`;
  const res = await safeExternalFetch<NominatimItem>(url, { timeoutMs: 3500 });

  if (res.ok && res.data) {
    const parsed = parseNominatimAddress(
      res.data,
      labelOverride || 'Live GPS Location',
      lat,
      lon,
      'OpenStreetMap Nominatim Reverse Geocode'
    );
    if (labelOverride) {
      parsed.city = labelOverride;
    }
    return parsed;
  }

  const inIndiaBox = lat >= 6 && lat <= 37.5 && lon >= 68 && lon <= 97.5;
  return {
    city: labelOverride || `GPS (${lat.toFixed(2)}, ${lon.toFixed(2)})`,
    region: inIndiaBox ? 'India' : 'Current Location',
    country: inIndiaBox ? 'India' : 'Global',
    lat: Number(lat.toFixed(4)),
    lon: Number(lon.toFixed(4)),
    isIndia: inIndiaBox,
    source: 'Browser GPS Coordinates',
  };
}

export async function resolveLocationQuery(query: string): Promise<GeocodedLocation> {
  const raw = (query || 'New Delhi').trim();

  // Support direct "lat,lon" coordinates
  const coordMatch = raw.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (coordMatch) {
    const lat = parseFloat(coordMatch[1]);
    const lon = parseFloat(coordMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
      return reverseGeocodeCoordinates(lat, lon);
    }
  }

  const normalized = raw.toLowerCase();
  if (KNOWN_CITIES[normalized]) {
    return KNOWN_CITIES[normalized];
  }

  for (const [key, loc] of Object.entries(KNOWN_CITIES)) {
    if (normalized.includes(key)) {
      return loc;
    }
  }

  const encoded = encodeURIComponent(raw);
  const url = `https://nominatim.openstreetmap.org/search?q=${encoded}&format=json&addressdetails=1&limit=1`;
  const res = await safeExternalFetch<NominatimItem[]>(url, { timeoutMs: 3500 });

  if (res.ok && res.data && res.data.length > 0) {
    const item = res.data[0];
    return parseNominatimAddress(
      item,
      raw,
      parseFloat(item.lat),
      parseFloat(item.lon),
      'OpenStreetMap Nominatim Live API'
    );
  }

  return KNOWN_CITIES.delhi;
}
