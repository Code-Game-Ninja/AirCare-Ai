import { FunctionDeclaration, Type } from '@google/genai';
import { orchestrateEnvironmentalData } from '@/lib/ai/api-orchestrator';
import {
  calculateRoomHepaRequirements,
  compareTransportationModes,
} from '@/lib/calculations/emissions';
import { getAppStore } from '@/lib/database/store';
import { ToolCallTrace } from '@/types';

export const AIRCARE_FUNCTION_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'getUserLocation',
    description: 'Retrieve the user profile location, coordinates, and regional AQI scale applicability.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        cityOverride: {
          type: Type.STRING,
          description: 'Optional city name mentioned by the user (e.g., Delhi, Mumbai, Bengaluru).',
        },
      },
    },
  },
  {
    name: 'getAirQuality',
    description: 'Fetch current air quality measurements (PM2.5, PM10, NO2, O3, CO, SO2), Indian CPCB AQI, and US EPA AQI.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        city: {
          type: Type.STRING,
          description: 'City or neighborhood name to check.',
        },
      },
      required: ['city'],
    },
  },
  {
    name: 'getPollutionForecast',
    description: 'Fetch 24-hour diurnal and 5-day air quality forecast to identify the safest outdoor and ventilation windows.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        city: {
          type: Type.STRING,
          description: 'City name for hourly and multi-day pollution forecast.',
        },
      },
      required: ['city'],
    },
  },
  {
    name: 'getWeather',
    description: 'Fetch temperature, humidity, wind dispersion speed, and winter smog thermal inversion risk.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        city: {
          type: Type.STRING,
          description: 'City name for meteorological conditions.',
        },
      },
      required: ['city'],
    },
  },
  {
    name: 'getNearbyMonitoringStations',
    description: 'List nearby CPCB / State Pollution Control Board / OpenAQ air quality monitoring stations.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        city: {
          type: Type.STRING,
          description: 'City name to search nearby monitoring stations.',
        },
      },
      required: ['city'],
    },
  },
  {
    name: 'getLifestyleProfile',
    description: 'Get the user lifestyle profile, family member groups (children, older adults), commute habits, and indoor equipment.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        includeFamily: {
          type: Type.BOOLEAN,
          description: 'Whether to include household member categories.',
        },
      },
    },
  },
  {
    name: 'generateDailyRoutine',
    description: 'Generate a personalized hour-by-hour daily routine adapted to the city pollution forecast and user schedule.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        city: {
          type: Type.STRING,
          description: 'City to generate the schedule for.',
        },
      },
      required: ['city'],
    },
  },
  {
    name: 'recommendIndoorProtection',
    description: 'Calculate required room HEPA CADR (m³/h and CFM), ventilation windows, and budget-tiered indoor air solutions.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        roomAreaSqFt: {
          type: Type.NUMBER,
          description: 'Room area in square feet.',
        },
        outdoorPm25: {
          type: Type.NUMBER,
          description: 'Current outdoor PM2.5 in µg/m³.',
        },
      },
      required: ['roomAreaSqFt', 'outdoorPm25'],
    },
  },
  {
    name: 'calculateEmissionSavings',
    description: 'Calculate CO2 emissions avoided when switching from a baseline vehicle to public transit or carpooling.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        distanceKm: {
          type: Type.NUMBER,
          description: 'Commute distance in kilometers.',
        },
        outdoorAqi: {
          type: Type.NUMBER,
          description: 'Current outdoor AQI to evaluate active transport safety.',
        },
      },
      required: ['distanceKm', 'outdoorAqi'],
    },
  },
  {
    name: 'compareTransportationOptions',
    description: 'Compare Metro, Bus, Carpool, EV, Cycling, Walking, and Petrol Car across travel time, CO2 emissions, and PM2.5 inhalation safety.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        distanceKm: {
          type: Type.NUMBER,
          description: 'One-way or round-trip commute distance in km.',
        },
        city: {
          type: Type.STRING,
          description: 'City for ambient pollution lookup.',
        },
      },
      required: ['distanceKm', 'city'],
    },
  },
  {
    name: 'saveRecommendation',
    description: 'Save an actionable environmental recommendation to the user profile.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        action: { type: Type.STRING },
        howItHelps: { type: Type.STRING },
        measurableImpact: { type: Type.STRING },
      },
      required: ['title', 'action'],
    },
  },
  {
    name: 'getCommunityData',
    description: 'Retrieve local clean-air community challenges and neighborhood transit participation stats.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        city: { type: Type.STRING },
      },
    },
  },
];

/**
 * Executes an AI tool call server-side and returns both the structured result and a trace entry.
 */
export async function executeAirCareTool(
  toolName: string,
  args: Record<string, unknown>,
  defaultCity: string
): Promise<{ result: unknown; trace: ToolCallTrace }> {
  const start = Date.now();
  const store = getAppStore();
  const city =
    (typeof args.city === 'string' && args.city.trim()) ||
    (typeof args.cityOverride === 'string' && args.cityOverride.trim()) ||
    defaultCity ||
    store.profile.city;

  switch (toolName) {
    case 'getUserLocation': {
      const snap = await orchestrateEnvironmentalData(city);
      const res = {
        city: snap.location.city,
        region: snap.location.region,
        country: snap.location.country,
        lat: snap.location.lat,
        lon: snap.location.lon,
        isIndia: snap.location.isIndia,
        preferredScale: snap.location.isIndia ? 'Indian CPCB National AQI' : 'US EPA AQI',
      };
      return {
        result: res,
        trace: {
          toolName,
          args: { city },
          durationMs: Date.now() - start,
          sourceUsed: 'OpenStreetMap Nominatim + User Profile',
          summary: `Resolved ${res.city}, ${res.region} (${res.lat}, ${res.lon})`,
        },
      };
    }

    case 'getAirQuality': {
      const snap = await orchestrateEnvironmentalData(city);
      const res = {
        city: snap.location.city,
        indianAqi: snap.indianAqi,
        usAqi: snap.usAqi,
        pollutants: snap.pollutants,
        sources: snap.sources.map((s) => s.name),
        freshness: snap.dataFreshness,
      };
      return {
        result: res,
        trace: {
          toolName,
          args: { city },
          durationMs: Date.now() - start,
          sourceUsed: snap.sources.map((s) => s.name).join(' + '),
          summary: `CPCB AQI ${snap.indianAqi.aqi} (${snap.indianAqi.category}), PM2.5 ${snap.pollutants.pm25} µg/m³`,
        },
      };
    }

    case 'getPollutionForecast': {
      const snap = await orchestrateEnvironmentalData(city);
      const lowestHourly = [...snap.hourly].sort((a, b) => a.indianAqi - b.indianAqi)[0];
      const highestHourly = [...snap.hourly].sort((a, b) => b.indianAqi - a.indianAqi)[0];
      const res = {
        city: snap.location.city,
        bestWindowToday: lowestHourly
          ? `${lowestHourly.hourLabel} (Projected AQI ${lowestHourly.indianAqi}, PM2.5 ${lowestHourly.pm25} µg/m³)`
          : '02:00 PM – 04:30 PM',
        peakSmogHour: highestHourly
          ? `${highestHourly.hourLabel} (Projected AQI ${highestHourly.indianAqi}, PM2.5 ${highestHourly.pm25} µg/m³)`
          : '07:00 AM',
        next24HoursSample: snap.hourly.filter((_, idx) => idx % 3 === 0),
        daily5Day: snap.daily,
      };
      return {
        result: res,
        trace: {
          toolName,
          args: { city },
          durationMs: Date.now() - start,
          sourceUsed: 'Open-Meteo CAMS Forecast Ensemble',
          summary: `Best window around ${lowestHourly?.hourLabel || '14:00'} (AQI ${lowestHourly?.indianAqi || 180})`,
        },
      };
    }

    case 'getWeather': {
      const snap = await orchestrateEnvironmentalData(city);
      return {
        result: snap.weather,
        trace: {
          toolName,
          args: { city },
          durationMs: Date.now() - start,
          sourceUsed: 'Open-Meteo Meteorological Forecast API',
          summary: `${snap.weather.temperatureC}°C, Wind ${snap.weather.windSpeedKmh} km/h, Inversion Risk: ${snap.weather.inversionRisk}`,
        },
      };
    }

    case 'getNearbyMonitoringStations': {
      const snap = await orchestrateEnvironmentalData(city);
      return {
        result: snap.stations,
        trace: {
          toolName,
          args: { city },
          durationMs: Date.now() - start,
          sourceUsed: 'CPCB / State Pollution Control Board CAAQMS Registry',
          summary: `Found ${snap.stations.length} monitoring stations near ${snap.location.city}`,
        },
      };
    }

    case 'getLifestyleProfile': {
      return {
        result: store.profile,
        trace: {
          toolName,
          args,
          durationMs: Date.now() - start,
          sourceUsed: 'AirCare User Profile Store',
          summary: `Loaded profile for ${store.profile.name} (${store.profile.familySize} family members, ${store.profile.dailyCommuteKm} km commute)`,
        },
      };
    }

    case 'generateDailyRoutine': {
      const snap = await orchestrateEnvironmentalData(city);
      return {
        result: {
          routine: store.routine,
          currentAqi: snap.indianAqi.aqi,
        },
        trace: {
          toolName,
          args: { city },
          durationMs: Date.now() - start,
          sourceUsed: 'AirCare Routine Engine + Hourly AQI Curve',
          summary: `Adapted 6-slot daily protection schedule for ${snap.location.city}`,
        },
      };
    }

    case 'recommendIndoorProtection': {
      const area = typeof args.roomAreaSqFt === 'number' ? args.roomAreaSqFt : store.profile.roomAreaSqFt;
      const pm25 = typeof args.outdoorPm25 === 'number' ? args.outdoorPm25 : 165;
      const calc = calculateRoomHepaRequirements({ areaSqFt: area, outdoorPm25: pm25 });
      return {
        result: calc,
        trace: {
          toolName,
          args: { roomAreaSqFt: area, outdoorPm25: pm25 },
          durationMs: Date.now() - start,
          sourceUsed: 'ASHRAE / CADR Filtration Calculator',
          summary: `Room (${area} sq ft) requires >= ${calc.requiredCadrM3h} m³/h (${calc.requiredCadrCfm} CFM) at ${calc.targetAch} ACH`,
        },
      };
    }

    case 'calculateEmissionSavings':
    case 'compareTransportationOptions': {
      const snap = await orchestrateEnvironmentalData(city);
      const dist =
        typeof args.distanceKm === 'number' ? args.distanceKm : store.profile.dailyCommuteKm;
      const comparison = compareTransportationModes({
        distanceKm: dist,
        outdoorAqi: snap.indianAqi.aqi,
        outdoorPm25: snap.pollutants.pm25 ?? 120,
      });
      return {
        result: comparison,
        trace: {
          toolName,
          args: { distanceKm: dist, city: snap.location.city },
          durationMs: Date.now() - start,
          sourceUsed: 'India GHG Program Emission Factors + Smog Exposure Safety Lock',
          summary: `Compared 7 transport modes over ${dist} km at AQI ${snap.indianAqi.aqi}`,
        },
      };
    }

    case 'saveRecommendation': {
      const rec = {
        id: `rec-${Date.now()}`,
        title: String(args.title || 'Personalized Clean Air Precaution'),
        action: String(args.action || 'Follow afternoon ventilation and N95 protection schedule.'),
        howItHelps: String(args.howItHelps || 'Lowers inhaled PM2.5 dose during smog peaks.'),
        measurableImpact: String(args.measurableImpact || 'Reduces daily exposure by >50%.'),
        priority: 'High' as const,
        city,
        savedAt: new Date().toISOString(),
      };
      store.savedRecommendations = [rec, ...store.savedRecommendations];
      return {
        result: rec,
        trace: {
          toolName,
          args,
          durationMs: Date.now() - start,
          sourceUsed: 'AirCare Persistence Store',
          summary: `Saved recommendation "${rec.title}"`,
        },
      };
    }

    case 'getCommunityData': {
      return {
        result: store.communities,
        trace: {
          toolName,
          args: { city },
          durationMs: Date.now() - start,
          sourceUsed: 'AirCare Community Hub',
          summary: `Retrieved ${store.communities.length} active neighborhood clean-air challenges`,
        },
      };
    }

    default: {
      const snap = await orchestrateEnvironmentalData(city);
      return {
        result: snap,
        trace: {
          toolName,
          args,
          durationMs: Date.now() - start,
          sourceUsed: 'Environmental Orchestrator',
          summary: `Fetched snapshot for ${snap.location.city}`,
        },
      };
    }
  }
}
