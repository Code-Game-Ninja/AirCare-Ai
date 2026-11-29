export type AQIScale = 'IN_CPCB' | 'US_EPA';

export type VerificationStatus =
  | 'observed'
  | 'model_forecast'
  | 'stale'
  | 'demo'
  | 'unavailable';

export interface DataVerificationMeta {
  status: VerificationStatus;
  label: 'Observed' | 'Model forecast' | 'Stale' | 'Demo' | 'Unavailable';
  sourceName: string;
  observedAt: string;
  ageMinutes: number | null;
  locationResolved: boolean;
  canTriggerLiveAlerts: boolean;
  averagingNote: string;
  reason?: string;
}

export type AQICategory =
  | 'Good'
  | 'Satisfactory'
  | 'Moderate'
  | 'Poor'
  | 'Very Poor'
  | 'Severe';

export interface PollutantReadings {
  pm25: number | null; // µg/m³
  pm10: number | null; // µg/m³
  no2: number | null;  // µg/m³
  o3: number | null;   // µg/m³
  co: number | null;   // mg/m³
  so2: number | null;  // µg/m³
}

export interface PollutantSubIndices {
  pm25?: number;
  pm10?: number;
  no2?: number;
  o3?: number;
  co?: number;
  so2?: number;
}

export interface AQIResult {
  scale: AQIScale;
  aqi: number;
  category: AQICategory;
  dominantPollutant: string;
  subIndices: PollutantSubIndices;
  isOfficialComposite: boolean; // True if >=3 pollutants incl PM2.5 or PM10 are present
  methodologyNote: string;
  colorHex: string;
  statusLabel: string;
  healthAdvisory: {
    generalPublic: string;
    sensitiveGroups: string;
    outdoorExercise: string;
    maskRecommendation: string;
    ventilationAdvice: string;
  };
}

export interface WeatherReadings {
  temperatureC: number;
  humidityPercent: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  conditionText: string;
  inversionRisk: 'Low' | 'Moderate' | 'High'; // Winter smog inversion risk
  isObserved: boolean;
}

export interface HourlyForecastPoint {
  time: string;
  hourLabel: string;
  pm25: number;
  pm10: number;
  no2: number;
  o3: number;
  indianAqi: number;
  usAqi: number;
  tempC: number;
  humidity: number;
  windKmh: number;
  isForecast: boolean;
  safeForExercise: boolean;
}

export interface DailyForecastPoint {
  date: string;
  dayName: string;
  avgPm25: number;
  maxPm25: number;
  minPm25: number;
  indianAqi: number;
  usAqi: number;
  category: AQICategory;
  tempMaxC: number;
  tempMinC: number;
  smogLikelihood: 'Low' | 'Moderate' | 'High';
  bestWindow: string;
}

export interface MonitoringStation {
  id: string;
  name: string;
  city: string;
  state?: string;
  country: string;
  lat: number;
  lon: number;
  distanceKm?: number;
  agency: string; // e.g. 'CPCB / DPCC', 'MPCB', 'KSPCB', 'OpenAQ Reference'
  lastUpdated: string;
  isLive: boolean;
  verificationStatus?: VerificationStatus;
  concentrationMethod?: 'measured_ugm3' | 'epa_iaqi_inverted' | 'model_estimated';
  pollutants: PollutantReadings;
  indianAqi: number;
  usAqi: number;
  category: AQICategory;
}

export interface DataSourceAttribution {
  id: string;
  name: string;
  providerUrl: string;
  dataType: 'observed' | 'model_forecast' | 'reference_station';
  timestamp: string;
  latencyMs: number;
  status: 'live' | 'cached' | 'fallback';
  coverageNote: string;
}

export interface EnvironmentalSnapshot {
  location: {
    city: string;
    region: string;
    country: string;
    lat: number;
    lon: number;
    isIndia: boolean;
    resolved?: boolean;
    resolutionNote?: string;
  };
  pollutants: PollutantReadings;
  indianAqi: AQIResult;
  usAqi: AQIResult;
  weather: WeatherReadings;
  hourly: HourlyForecastPoint[];
  daily: DailyForecastPoint[];
  historical7d: DailyForecastPoint[];
  stations: MonitoringStation[];
  sources: DataSourceAttribution[];
  verification: DataVerificationMeta;
  fetchedAt: string;
  dataFreshness: string;
  missingDataIndicators: string[];
}

export interface FamilyMemberGroup {
  category: 'children' | 'adults' | 'older_adults';
  count: number;
  sensitiveToSmog: boolean;
  outdoorSchedule: string;
}

export type UserRole = 'admin' | 'demo_admin' | 'moderator' | 'user' | 'commuter';

export interface SavedPlaceSchedule {
  id: string;
  label: 'Home' | 'School' | 'Work' | 'Other';
  city: string;
  thresholdPm25: number;
  usualTime?: string;
}

export interface SavedIndoorRoomPlan {
  id: string;
  roomName: string;
  areaSqFt: number;
  ceilingHeightFt: number;
  targetAch: number;
  requiredCadrM3h: number;
  filterReminderDate: string;
}

export interface UserLifestyleProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  city: string;
  lat: number;
  lon: number;
  familySize: number;
  homeType: 'apartment' | 'independent_house' | 'shared_housing';
  roomAreaSqFt: number;
  commuteMethod: 'car_petrol' | 'car_diesel' | 'car_ev' | 'metro' | 'bus' | 'carpool' | 'two_wheeler' | 'cycling' | 'walking';
  dailyCommuteKm: number;
  workSchedule: string;
  outdoorExerciseHabit: 'morning' | 'evening' | 'flexible' | 'indoor_only';
  budgetTier: 'low' | 'medium' | 'advanced';
  transportPreferences: string[];
  indoorEquipment: ('hepa_purifier' | 'exhaust_fan' | 'ac_with_filter' | 'air_quality_monitor' | 'sealed_windows')[];
  householdNotes: string;
  familyMembers: FamilyMemberGroup[];
  savedPlaces?: SavedPlaceSchedule[];
  indoorRooms?: SavedIndoorRoomPlan[];
  notificationPrefs: {
    severeSmogAlerts: boolean;
    forecastDeterioration: boolean;
    routineReminders: boolean;
    communityChallenges: boolean;
    thresholdAqi: number;
    thresholdPm25?: number;
    desktopNotificationsEnabled?: boolean;
    pollingIntervalSeconds?: number;
    quietHoursStart?: string;
    quietHoursEnd?: string;
    backgroundPushOptIn?: boolean;
  };
  updatedAt: string;
}

export interface RoutineActivityItem {
  id: string;
  time: string;
  title: string;
  category: 'monitoring' | 'commute' | 'ventilation' | 'exercise' | 'family' | 'indoor';
  expectedAqi: number;
  recommendation: string;
  whyItMatters: string;
  measurableBenefit: string;
  completed: boolean;
}

export interface DailyRoutinePlan {
  id: string;
  date: string;
  city: string;
  summary: string;
  bestOutdoorWindow: string;
  bestVentilationWindow: string;
  hasSuitableWindow?: boolean;
  bestWindowNote?: string;
  streakDays: number;
  activities: RoutineActivityItem[];
}

export interface TransportOptionComparison {
  mode: string;
  modeKey: 'metro' | 'bus' | 'carpool' | 'car_ev' | 'cycling' | 'walking' | 'car_petrol';
  estimatedMinutes: number;
  co2Grams: number;
  co2SavedGrams: number;
  exposureLevel: 'Low' | 'Moderate' | 'High' | 'Hazardous';
  inCabinPm25Estimate: number;
  tripDoseUg?: number;
  doseSavingsPct?: number;
  isRecommended: boolean;
  safetyLockActive: boolean;
  safetyReason: string;
  accessibilityNote: string;
}

export interface ImpactLogEntry {
  id: string;
  date: string;
  activityType: 'commute_switch' | 'carpool' | 'energy_saving' | 'clean_air_habit';
  title: string;
  baselineMode: string;
  alternativeMode: string;
  distanceKm: number;
  baselineCo2Grams: number;
  actualCo2Grams: number;
  avoidedCo2Grams: number;
  exposureReductionPercent: number;
  methodologyNote: string;
}

export interface CommunityChallengeItem {
  id: string;
  title: string;
  neighborhood: string;
  city: string;
  category: 'transit' | 'carpool' | 'indoor_air' | 'awareness';
  participantsCount: number;
  targetMetric: string;
  currentProgressPercent: number;
  joined: boolean;
  privacyLevel: 'neighborhood_only' | 'city_aggregate';
  description: string;
}

export interface AlertNotificationItem {
  id: string;
  type: 'severe_pollution' | 'forecast_deterioration' | 'level_change' | 'routine_reminder' | 'community';
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  city: string;
  aqiValue?: number;
  pm25Value?: number;
  thresholdPm25?: number;
  source?: string;
  observedAt?: string;
  verificationStatus?: VerificationStatus;
  recommendedAction?: string;
  timestamp: string;
  read: boolean;
  actionLabel?: string;
  actionHref?: string;
}

export interface APIConnectorConfig {
  id: string;
  name: string;
  category: 'air_quality' | 'weather' | 'geocoding' | 'official_monitoring';
  baseUrl: string;
  docsUrl: string;
  requiresKey: boolean;
  envKeyName?: string;
  keyConfigured: boolean;
  enabled: boolean;
  approvedByAdmin: boolean;
  trustScore: number;
  pricingTier: 'Free Open Data' | 'Freemium' | 'Official Government Feed';
  rateLimitPerMinute: number;
  status: 'healthy' | 'degraded' | 'missing_credentials' | 'pending_approval';
  lastChecked: string;
  avgLatencyMs: number;
  totalRequests24h: number;
  errorCount24h: number;
  geographicCoverage: string;
}

export interface DiscoveredAPICandidate {
  id: string;
  name: string;
  provider: string;
  endpointDomain: string;
  docsUrl: string;
  missingRequirementFilled: string;
  authType: 'None' | 'API Key Header' | 'OAuth2';
  pricingAndLimits: string;
  licenseType: string;
  ssrfVerified: boolean;
  trustEvaluation: string;
  status: 'pending_admin_approval' | 'approved' | 'rejected';
  discoveredAt: string;
}

export interface ToolCallTrace {
  toolName: string;
  args: Record<string, unknown>;
  durationMs: number;
  sourceUsed: string;
  summary: string;
}

export interface AIEnvironmentalResponse {
  answer: string;
  location: string;
  air_quality: {
    scale: string;
    aqi: number;
    category: string;
    pm25: number | null;
    pm10: number | null;
    dominant_pollutant: string;
    observed_or_forecast: string;
  };
  data_sources: string[];
  data_freshness: string;
  risk_explanation: string;
  recommendations: {
    title: string;
    action: string;
    how_it_helps: string;
    measurable_impact: string;
    priority: 'High' | 'Medium' | 'Low';
  }[];
  daily_plan: {
    time: string;
    activity: string;
    precaution: string;
  }[];
  indoor_safety: string[];
  commute_alternatives: {
    mode: string;
    co2_saved_g: number;
    exposure_risk: string;
    verdict: string;
  }[];
  environmental_impact: {
    potential_daily_co2_avoided_g: number;
    exposure_reduction_estimate: string;
    distinction_note: string;
  };
  warnings: string[];
  limitations: string[];
  confidence?: 'high' | 'moderate' | 'low';
  confidence_reason?: string;
  citations?: string[];
  tool_traces?: ToolCallTrace[];
}
