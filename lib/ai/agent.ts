import { Type } from '@google/genai';
import {
  analyzeQueryDataRequirements,
  orchestrateEnvironmentalData,
} from '@/lib/ai/api-orchestrator';
import { AIRCARE_SYSTEM_INSTRUCTION } from '@/lib/ai/prompts';
import {
  DEFAULT_GEMINI_MODEL,
  FALLBACK_GEMINI_MODELS,
  getServerGeminiClient,
} from '@/lib/ai/provider';
import {
  AIRCARE_FUNCTION_DECLARATIONS,
  executeAirCareTool,
} from '@/lib/ai/tools';
import {
  calculateRoomHepaRequirements,
  compareTransportationModes,
} from '@/lib/calculations/emissions';
import { getAppStore } from '@/lib/database/store';
import { AIEnvironmentalResponse, ToolCallTrace } from '@/types';

/**
 * Runs the AirCare AI tool-calling environmental agent.
 * 1. Automatically determines which external APIs and tools are required for the user's question.
 * 2. Executes the orchestrated environmental tools and collects real telemetry + tool traces.
 * 3. Uses Google Gemini (`gemini-4-hydrogen`) with function calling / structured JSON schema
 *    to synthesize a grounded, transparent environmental response.
 */
export async function runEnvironmentalAIAgent(params: {
  prompt: string;
  city?: string;
  lat?: number;
  lon?: number;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
}): Promise<AIEnvironmentalResponse> {
  const store = getAppStore();
  const trimmedPrompt = params.prompt.trim();
  const isSmallTalk =
    /^(hi|hello|hey|hii+|yo|hola|namaste|good\s*(morning|afternoon|evening)|thanks?|thank you|ok|okay|who are you|what can you do|help)[!?. ]*$/i.test(
      trimmedPrompt
    );
  const reqAnalysis = analyzeQueryDataRequirements(params.prompt);
  const targetCity = reqAnalysis.detectedCity || params.city || store.profile.city || 'New Delhi';
  const useCoords =
    !reqAnalysis.detectedCity &&
    typeof params.lat === 'number' &&
    typeof params.lon === 'number' &&
    Number.isFinite(params.lat) &&
    Number.isFinite(params.lon);

  const toolTraces: ToolCallTrace[] = [];

  // Step 1: Automatically invoke required foundational tools via API Orchestrator
  const locExec = await executeAirCareTool('getUserLocation', { cityOverride: targetCity }, targetCity);
  toolTraces.push(locExec.trace);

  const aqExec = await executeAirCareTool('getAirQuality', { city: targetCity }, targetCity);
  toolTraces.push(aqExec.trace);

  if (reqAnalysis.requiresForecast || reqAnalysis.requiresDailyRoutine) {
    const fcExec = await executeAirCareTool('getPollutionForecast', { city: targetCity }, targetCity);
    toolTraces.push(fcExec.trace);
  }

  if (reqAnalysis.requiresWeather) {
    const wxExec = await executeAirCareTool('getWeather', { city: targetCity }, targetCity);
    toolTraces.push(wxExec.trace);
  }

  if (reqAnalysis.requiresStations) {
    const stExec = await executeAirCareTool('getNearbyMonitoringStations', { city: targetCity }, targetCity);
    toolTraces.push(stExec.trace);
  }

  const profExec = await executeAirCareTool('getLifestyleProfile', { includeFamily: true }, targetCity);
  toolTraces.push(profExec.trace);

  const snapshot = await orchestrateEnvironmentalData(targetCity, {
    lat: useCoords ? params.lat : undefined,
    lon: useCoords ? params.lon : undefined,
  });

  if (reqAnalysis.requiresIndoorGuidance) {
    const indExec = await executeAirCareTool(
      'recommendIndoorProtection',
      {
        roomAreaSqFt: store.profile.roomAreaSqFt,
        outdoorPm25: snapshot.pollutants.pm25 ?? 150,
      },
      targetCity
    );
    toolTraces.push(indExec.trace);
  }

  if (reqAnalysis.requiresTransportComparison) {
    const trExec = await executeAirCareTool(
      'compareTransportationOptions',
      {
        distanceKm: store.profile.dailyCommuteKm,
        city: targetCity,
      },
      targetCity
    );
    toolTraces.push(trExec.trace);
  }

  const hepaSpec = calculateRoomHepaRequirements({
    areaSqFt: store.profile.roomAreaSqFt,
    outdoorPm25: snapshot.pollutants.pm25 ?? 140,
  });

  const transportOptions = compareTransportationModes({
    distanceKm: store.profile.dailyCommuteKm,
    outdoorAqi: snapshot.indianAqi.aqi,
    outdoorPm25: snapshot.pollutants.pm25 ?? 140,
  });

  const lowestHour = [...snapshot.hourly].sort((a, b) => a.indianAqi - b.indianAqi)[0];
  const peakHour = [...snapshot.hourly].sort((a, b) => b.indianAqi - a.indianAqi)[0];

  const vStatus = snapshot.verification.status;
  const confidence: AIEnvironmentalResponse['confidence'] =
    vStatus === 'observed'
      ? 'high'
      : vStatus === 'model_forecast'
      ? 'moderate'
      : 'low';

  const confidenceReason =
    snapshot.verification.reason ||
    (vStatus === 'observed'
      ? `Verified live measurement from ${snapshot.verification.sourceName} (${snapshot.verification.ageMinutes ?? 0} min ago).`
      : vStatus === 'model_forecast'
      ? `Based on atmospheric model forecast (${snapshot.verification.sourceName}); no direct street-level monitor nearby.`
      : `Low confidence (${snapshot.verification.label}): do not treat as real-time telemetry.`);

  const citations = snapshot.sources.map(
    (s) => `${s.name} [${s.dataType} · ${new Date(s.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}]`
  );

  // Strict unverified-data & unresolved-location guardrail: refuse to fabricate live readings
  if (vStatus === 'unavailable' || snapshot.location.resolved === false) {
    return {
      answer: `I cannot verify live air quality readings for **${targetCity}** right now (${snapshot.verification.reason || 'telemetry feeds unreachable'}). To avoid giving unsafe time-sensitive advice from an offline guess or another city, live AQI recommendations are paused.`,
      location: `${snapshot.location.city}, ${snapshot.location.region}`,
      air_quality: {
        scale: snapshot.location.isIndia ? 'Indian CPCB National AQI' : 'US EPA AQI',
        aqi: 0,
        category: 'Unavailable',
        pm25: null,
        pm10: null,
        dominant_pollutant: 'Unavailable',
        observed_or_forecast: 'Unavailable',
      },
      data_sources: snapshot.sources.map((s) => `${s.name} (${s.status})`),
      data_freshness: snapshot.dataFreshness,
      risk_explanation:
        'AirCare AI withholds severity claims when location verification or environmental feeds fail.',
      recommendations: [],
      daily_plan: [],
      indoor_safety: [
        'Keep True HEPA H13 filtration ready indoors while waiting for verified outdoor telemetry.',
      ],
      commute_alternatives: [],
      environmental_impact: {
        potential_daily_co2_avoided_g: 0,
        exposure_reduction_estimate: 'Unavailable until live baseline is restored.',
        distinction_note:
          'Personal CO2 reductions depend on distance and baseline vehicle; ambient PM2.5 verification is offline.',
      },
      warnings: [
        `Verification Failed (${snapshot.verification.label}): ${snapshot.verification.reason || 'Upstream providers offline.'}`,
      ],
      limitations: [
        ...snapshot.missingDataIndicators,
        'Time-sensitive safety guidance is withheld until verified coordinates and provider telemetry return.',
      ],
      confidence: 'low',
      confidence_reason: confidenceReason,
      citations,
      tool_traces: toolTraces,
    };
  }

  // Build deterministic concise baseline structured response grounded in verified snapshot
  const metroSavedG = transportOptions.find((t) => t.modeKey === 'metro')?.co2SavedGrams ?? 2100;
  const staleCaveat =
    vStatus === 'stale' || vStatus === 'demo'
      ? `\n\n> **Note (${snapshot.verification.label}):** ${confidenceReason}`
      : '';

  const baselineStructured: AIEnvironmentalResponse = {
    answer: isSmallTalk
      ? `Hi! I'm **AirCare AI** (powered by Gemini). In **${snapshot.location.city}** (${snapshot.verification.label}), CPCB AQI is **${snapshot.indianAqi.aqi} (${snapshot.indianAqi.category})** and PM2.5 is **${snapshot.pollutants.pm25 ?? 'N/A'} µg/m³**. Ask me about outdoor safety, today's plan, HEPA sizing, or commuting!${staleCaveat}`
      : `**${snapshot.indianAqi.aqi > 150 ? 'Limit outdoor exertion right now' : 'Conditions are manageable outdoors'}** in **${snapshot.location.city}** *(${snapshot.verification.label} · ${snapshot.verification.ageMinutes ?? 0}m old)* — CPCB AQI **${snapshot.indianAqi.aqi} (${snapshot.indianAqi.category})**, PM2.5 **${snapshot.pollutants.pm25 ?? 'N/A'} µg/m³**.\n\n- **Now:** Wind ${snapshot.weather.windSpeedKmh} km/h at ${snapshot.weather.temperatureC}°C (${snapshot.weather.inversionRisk.toLowerCase()} inversion risk).\n- **Best Window:** ${lowestHour ? `Lowest projected hour is **${lowestHour.hourLabel}** (AQI ~**${lowestHour.indianAqi}**)` : 'No forecast window available'}.\n- **Quick Action:** Run a **${hepaSpec.requiredCadrM3h} m³/h** HEPA H13 purifier indoors (assumed ~75–85% drop in sealed rooms) and pick Metro over solo car (−**${metroSavedG} g CO2**).${staleCaveat}`,
    location: `${snapshot.location.city}, ${snapshot.location.region}, ${snapshot.location.country}`,
    air_quality: {
      scale: snapshot.location.isIndia ? 'Indian CPCB National AQI' : 'US EPA AQI',
      aqi: snapshot.indianAqi.aqi,
      category: snapshot.indianAqi.category,
      pm25: snapshot.pollutants.pm25,
      pm10: snapshot.pollutants.pm10,
      dominant_pollutant: snapshot.indianAqi.dominantPollutant,
      observed_or_forecast: `${snapshot.verification.label} (${snapshot.verification.sourceName})`,
    },
    confidence,
    confidence_reason: confidenceReason,
    citations,
    data_sources: snapshot.sources.map((s) => `${s.name} (${s.status})`),
    data_freshness: snapshot.dataFreshness,
    risk_explanation: `${snapshot.indianAqi.statusLabel}. ${snapshot.indianAqi.healthAdvisory.generalPublic} ${snapshot.indianAqi.healthAdvisory.sensitiveGroups}`,
    recommendations: [
      {
        title:
          snapshot.indianAqi.aqi > 200
            ? 'Move Cardio Indoors & Use Afternoon Solar Mixing Window'
            : 'Schedule Outdoor Activities in Midday Dispersion Window',
        action: `${snapshot.indianAqi.healthAdvisory.outdoorExercise} Target ${lowestHour?.hourLabel || '02:00 PM'} (projected AQI ${lowestHour?.indianAqi || 160}) rather than ${peakHour?.hourLabel || '07:00 AM'} (AQI ${peakHour?.indianAqi || 320}).`,
        how_it_helps:
          'Afternoon solar heating lifts the atmospheric boundary layer above 800m, diluting surface PM2.5 concentrations.',
        measurable_impact: 'Lowers inhaled PM2.5 dose during a 45-minute activity by ~55–70%.',
        priority: 'High',
      },
      {
        title: `Run True HEPA H13 Filtration (${hepaSpec.requiredCadrM3h} m³/h CADR)`,
        action: `Keep windows sealed during morning/night smog peaks and run a True HEPA H13 purifier rated >= ${hepaSpec.requiredCadrM3h} m³/h (${hepaSpec.requiredCadrCfm} CFM) for your ${store.profile.roomAreaSqFt} sq ft room.`,
        how_it_helps:
          'Achieves ' +
          hepaSpec.targetAch +
          ' air changes per hour (ACH) to continuously scrub fine 0.3–2.5 µm particulates.',
        measurable_impact: 'Brings indoor PM2.5 below 25 µg/m³ within 35 minutes of sealed operation.',
        priority: 'High',
      },
      {
        title: 'Adopt Low-Exposure Transit & N95 Facial Seal',
        action: `${snapshot.indianAqi.healthAdvisory.maskRecommendation} Prefer HVAC-filtered Metro or 3-person AC-recirculated carpool over open two-wheelers.`,
        how_it_helps:
          'Fitted N95/FFP2 filters capture >90% of fine aerosols; closed AC recirculation blocks roadside diesel tailpipe plumes.',
        measurable_impact: `Avoids ${
          transportOptions.find((t) => t.modeKey === 'metro')?.co2SavedGrams ?? 2100
        } g CO2 per ${store.profile.dailyCommuteKm} km commute and reduces commuter PM2.5 inhalation by ~62%.`,
        priority: 'Medium',
      },
    ],
    daily_plan: [
      {
        time: '07:00 AM',
        activity: 'Morning Inversion Check & Children School Transit',
        precaution: `Expected AQI ~${peakHour?.indianAqi || snapshot.indianAqi.aqi}. Keep balcony doors closed; fit N95/KF94 mask before stepping to school bus stop.`,
      },
      {
        time: '08:30 AM',
        activity: `Commute (${store.profile.dailyCommuteKm} km)`,
        precaution:
          'Use Metro Rail or Carpool with AC set strictly to internal air recirculation.',
      },
      {
        time: lowestHour?.hourLabel || '02:00 PM',
        activity: 'Controlled Ventilation Window (30–40 mins)',
        precaution: `Lowest projected diurnal AQI (~${lowestHour?.indianAqi || 175}). Ventilate briefly to clear indoor CO2, then re-seal.`,
      },
      {
        time: '06:00 PM',
        activity: 'Evening Workout & Return Commute',
        precaution:
          snapshot.indianAqi.aqi > 180
            ? 'Exercise indoors in a HEPA-filtered room; avoid roadside running.'
            : 'Light outdoor walk permissible in green parks away from arterial traffic.',
      },
      {
        time: '08:30 PM',
        activity: 'Dinner Cooking & Night Bedroom Filtration',
        precaution:
          'Run kitchen exhaust chimney during frying/tadka; pre-clean bedroom air on high CADR 30 mins before sleep.',
      },
    ],
    indoor_safety: [
      `Target CADR: ${hepaSpec.requiredCadrM3h} m³/h (${hepaSpec.requiredCadrCfm} CFM) for ${store.profile.roomAreaSqFt} sq ft room (${hepaSpec.targetAch} ACH).`,
      snapshot.indianAqi.healthAdvisory.ventilationAdvice,
      'Always run kitchen exhaust hood vented outdoors when cooking; indoor frying can spike PM2.5 above 350 µg/m³.',
      hepaSpec.houseplantDisclaimer,
    ],
    commute_alternatives: transportOptions.slice(0, 4).map((t) => ({
      mode: t.mode,
      co2_saved_g: t.co2SavedGrams,
      exposure_risk: `${t.exposureLevel} (~${t.inCabinPm25Estimate} µg/m³ effective dose)`,
      verdict: t.safetyReason,
    })),
    environmental_impact: {
      potential_daily_co2_avoided_g:
        transportOptions.find((t) => t.modeKey === 'metro')?.co2SavedGrams ?? 2100,
      exposure_reduction_estimate:
        '60–80% reduction in personal PM2.5 inhalation via combined N95 + HEPA + Metro/Recirculated AC protocol.',
      distinction_note:
        'Important Distinction: Switching to public transit immediately avoids personal CO2 emissions and lowers your in-cabin PM2.5 exposure, whereas city-wide ambient PM2.5 levels depend on regional meteorology, airshed emissions, and collective policy action.',
    },
    warnings:
      snapshot.indianAqi.aqi > 200
        ? [
            `High Particulate Alert: CPCB AQI is ${snapshot.indianAqi.aqi} (${snapshot.indianAqi.category}). Walking or cycling for long commutes is safety-locked to prevent respiratory overload.`,
            `Sensitive Household Members: Your profile includes children and older adults who face elevated risk above AQI 200.`,
          ]
        : [],
    limitations: [
      ...snapshot.missingDataIndicators,
      'Ambient values reflect regional CAMS/station grid measurements; street-level micro-environments within 50m of heavy diesel traffic or construction may be 25–40% higher.',
    ],
    tool_traces: toolTraces,
  };

  // Step 2: Invoke Gemini with automatic model fallback and conversation history
  const ai = getServerGeminiClient();
  if (!ai) {
    return {
      ...baselineStructured,
      recommendations: isSmallTalk ? [] : baselineStructured.recommendations,
    };
  }

  const contextPayload = JSON.stringify({
    location: snapshot.location,
    verification: snapshot.verification,
    citations,
    indianAqi: snapshot.indianAqi,
    usAqi: snapshot.usAqi,
    pollutants: snapshot.pollutants,
    weather: snapshot.weather,
    bestHourToday: lowestHour,
    peakSmogHourToday: peakHour,
    userProfile: {
      name: store.profile.name,
      role: store.profile.role,
      familySize: store.profile.familySize,
      roomAreaSqFt: store.profile.roomAreaSqFt,
      dailyCommuteKm: store.profile.dailyCommuteKm,
      commuteMethod: store.profile.commuteMethod,
    },
    hepaRequirement: hepaSpec,
    transportComparison: transportOptions.slice(0, 5),
  });

  const priorTurns = (params.history || [])
    .filter((h) => h.text.trim().length > 0)
    .slice(-6)
    .map((h) => ({
      role: h.role === 'user' ? ('user' as const) : ('model' as const),
      parts: [{ text: h.text }],
    }));

  const modelsToTry = Array.from(new Set([DEFAULT_GEMINI_MODEL, ...FALLBACK_GEMINI_MODELS]));

  for (const modelName of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: [
          ...priorTurns,
          {
            role: 'user',
            parts: [
              {
                text: `User message: "${params.prompt}"

Live Environmental & Profile Context (use only what is relevant to the user's message; for greetings or general chat respond naturally and leave recommendations empty []):
${contextPayload}`,
              },
            ],
          },
        ],
        config: {
          systemInstruction: AIRCARE_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: {
                type: Type.STRING,
                description:
                  'Natural, clear, helpful Markdown answer tailored to the user message.',
              },
              risk_explanation: {
                type: Type.STRING,
                description: 'Brief 1-sentence environmental context or empty string for casual chat.',
              },
              recommendations: {
                type: Type.ARRAY,
                description:
                  'Return [] for greetings/general chat; return 1-3 concise action cards only when actionable advice is requested.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    action: { type: Type.STRING },
                    how_it_helps: { type: Type.STRING },
                    measurable_impact: { type: Type.STRING },
                    priority: { type: Type.STRING },
                  },
                  required: ['title', 'action', 'how_it_helps', 'measurable_impact', 'priority'],
                },
              },
            },
            required: ['answer', 'risk_explanation', 'recommendations'],
          },
        },
      });

      const rawText = response.text;
      if (rawText) {
        const parsed = JSON.parse(rawText);
        const mappedRecs = Array.isArray(parsed.recommendations)
          ? parsed.recommendations.map((r: Record<string, string>) => ({
              title: r.title || 'Environmental Action',
              action: r.action || '',
              how_it_helps: r.how_it_helps || '',
              measurable_impact: r.measurable_impact || '',
              priority:
                r.priority === 'High' || r.priority === 'Medium' || r.priority === 'Low'
                  ? r.priority
                  : 'High',
            }))
          : [];
        return {
          ...baselineStructured,
          answer: parsed.answer || baselineStructured.answer,
          risk_explanation: parsed.risk_explanation ?? baselineStructured.risk_explanation,
          recommendations: mappedRecs,
        };
      }
    } catch {
      // Try next fallback Gemini model
    }
  }

  return {
    ...baselineStructured,
    recommendations: isSmallTalk ? [] : baselineStructured.recommendations,
  };
}

export { AIRCARE_FUNCTION_DECLARATIONS };
