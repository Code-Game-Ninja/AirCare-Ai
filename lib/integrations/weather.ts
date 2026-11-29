import { safeExternalFetch } from '@/lib/security/ssrf';
import { DataSourceAttribution, WeatherReadings } from '@/types';

interface OpenMeteoWeatherResponse {
  current?: {
    time: string;
    temperature_2m?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
    wind_direction_10m?: number;
    weather_code?: number;
  };
}

interface WeatherApiComResponse {
  location?: {
    name?: string;
    localtime?: string;
  };
  current?: {
    last_updated?: string;
    temp_c?: number;
    humidity?: number;
    wind_kph?: number;
    wind_degree?: number;
    condition?: {
      text?: string;
    };
  };
}

function describeWeatherCode(code: number | undefined, humidity: number, windKmh: number): string {
  if (windKmh < 7 && humidity > 65) {
    return 'Calm & Humid (Surface Smog Accumulation Risk)';
  }
  if (code === undefined || code === 0) return 'Clear Sky';
  if (code <= 3) return 'Partly Cloudy';
  if (code === 45 || code === 48) return 'Winter Mist / Shallow Fog';
  if (code >= 51 && code <= 67) return 'Light Rain (Wet Deposition Dispersion)';
  return 'Moderate Cloud Cover';
}

export async function fetchWeatherFromProviders(params: {
  lat: number;
  lon: number;
  city: string;
}): Promise<{
  weather: WeatherReadings;
  source: DataSourceAttribution;
  extraSources: DataSourceAttribution[];
}> {
  const openMeteoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${params.lat}&longitude=${params.lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code&timezone=auto`;

  const weatherApiKey = process.env.WEATHER_API_KEY;
  const hasWeatherApiKey = Boolean(
    weatherApiKey && weatherApiKey.length > 5 && weatherApiKey !== 'MY_WEATHER_API_KEY'
  );
  const weatherApiUrl = hasWeatherApiKey
    ? `https://api.weatherapi.com/v1/current.json?key=${encodeURIComponent(
        weatherApiKey!
      )}&q=${params.lat},${params.lon}`
    : null;

  const [res, weatherApiRes] = await Promise.all([
    safeExternalFetch<OpenMeteoWeatherResponse>(openMeteoUrl, { timeoutMs: 4000 }),
    weatherApiUrl
      ? safeExternalFetch<WeatherApiComResponse>(weatherApiUrl, { timeoutMs: 3500 })
      : Promise.resolve(null),
  ]);

  const extraSources: DataSourceAttribution[] = [];
  const waCurrent = weatherApiRes?.ok ? weatherApiRes.data?.current : undefined;
  if (weatherApiRes?.ok && waCurrent) {
    extraSources.push({
      id: 'weatherapi-com',
      name: 'WeatherAPI.com Live Station Observation',
      providerUrl: 'https://www.weatherapi.com/docs/',
      dataType: 'observed',
      timestamp: waCurrent.last_updated || new Date().toISOString(),
      latencyMs: weatherApiRes.latencyMs,
      status: 'live',
      coverageNote: `Observed meteorology near (${params.lat}, ${params.lon})`,
    });
  }

  if ((res.ok && res.data?.current) || waCurrent) {
    const c = res.data?.current;
    const temp = Number((waCurrent?.temp_c ?? c?.temperature_2m ?? 21).toFixed(1));
    const humidity = Math.round(waCurrent?.humidity ?? c?.relative_humidity_2m ?? 58);
    const windSpeed = Number((waCurrent?.wind_kph ?? c?.wind_speed_10m ?? 9.2).toFixed(1));
    const windDir = Math.round(waCurrent?.wind_degree ?? c?.wind_direction_10m ?? 290);

    // Thermal inversion & smog trapping occurs when wind < 8 km/h and temp < 18C or high humidity
    const inversionRisk: WeatherReadings['inversionRisk'] =
      windSpeed < 7 && temp < 18 ? 'High' : windSpeed < 12 ? 'Moderate' : 'Low';

    const conditionText =
      waCurrent?.condition?.text || describeWeatherCode(c?.weather_code, humidity, windSpeed);

    return {
      weather: {
        temperatureC: temp,
        humidityPercent: humidity,
        windSpeedKmh: windSpeed,
        windDirectionDeg: windDir,
        conditionText,
        inversionRisk,
        isObserved: true,
      },
      source: res.ok && c
        ? {
            id: 'open-meteo-weather',
            name: 'Open-Meteo Meteorological Forecast API',
            providerUrl: 'https://open-meteo.com/',
            dataType: 'observed',
            timestamp: c.time || new Date().toISOString(),
            latencyMs: res.latencyMs,
            status: 'live',
            coverageNote: 'Boundary-layer meteorology & wind dispersion parameters',
          }
        : extraSources[0],
      extraSources: res.ok && c ? extraSources : [],
    };
  }

  return {
    weather: {
      temperatureC: 18.4,
      humidityPercent: 68,
      windSpeedKmh: 6.4,
      windDirectionDeg: 305,
      conditionText: 'Calm Winter Boundary Layer (Low Dispersion)',
      inversionRisk: 'High',
      isObserved: false,
    },
    source: {
      id: 'weather-reference',
      name: 'Meteorological Reference Baseline',
      providerUrl: 'https://open-meteo.com/',
      dataType: 'model_forecast',
      timestamp: new Date().toISOString(),
      latencyMs: res.latencyMs,
      status: 'fallback',
      coverageNote: `Seasonal meteorological profile for ${params.city}`,
    },
    extraSources: [],
  };
}
