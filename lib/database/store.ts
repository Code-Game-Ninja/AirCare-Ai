import {
  AlertNotificationItem,
  APIConnectorConfig,
  CommunityChallengeItem,
  DailyRoutinePlan,
  DiscoveredAPICandidate,
  ImpactLogEntry,
  UserLifestyleProfile,
} from '@/types';
import { discoverEnvironmentalAPIsForRequirement } from '@/lib/integrations/api-discovery';

export interface SavedRecommendationItem {
  id: string;
  title: string;
  action: string;
  howItHelps: string;
  measurableImpact: string;
  priority: 'High' | 'Medium' | 'Low';
  city: string;
  savedAt: string;
}

export interface APIRequestLogEntry {
  id: string;
  connectorId: string;
  endpoint: string;
  status: number;
  latencyMs: number;
  cached: boolean;
  timestamp: string;
}

export interface DirectoryUserRecord {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'demo_admin' | 'moderator' | 'user' | 'commuter';
  city: string;
  permissions: string;
  lastActive: string;
}

export interface AdminActionLogEntry {
  id: string;
  actorName: string;
  actorRole: 'admin' | 'demo_admin' | 'moderator' | 'user' | 'commuter';
  action: string;
  target: string;
  allowed: boolean;
  timestamp: string;
}

export interface PilotMetricsState {
  startedAt: string;
  orchestrationsTotal: number;
  freshResponses: number;
  staleResponses: number;
  unavailableResponses: number;
  demoResponses: number;
  cacheHits: number;
  cityLookupsTotal: number;
  cityLookupsResolved: number;
  alertsDelivered: number;
  alertsSuppressed: number;
  planRegenerations: number;
}

export interface RegisteredAccountRecord {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'demo_admin' | 'moderator' | 'user' | 'commuter';
  passwordHash: string;
  city: string;
  createdAt: string;
}

interface GlobalStoreState {
  profile: UserLifestyleProfile;
  routine: DailyRoutinePlan;
  savedRecommendations: SavedRecommendationItem[];
  impactLogs: ImpactLogEntry[];
  communities: CommunityChallengeItem[];
  alerts: AlertNotificationItem[];
  connectors: APIConnectorConfig[];
  discoveredCandidates: DiscoveredAPICandidate[];
  requestLogs: APIRequestLogEntry[];
  userDirectory: DirectoryUserRecord[];
  adminActionLogs: AdminActionLogEntry[];
  pilotMetrics: PilotMetricsState;
  accounts: Record<string, RegisteredAccountRecord>;
  userProfiles: Record<string, UserLifestyleProfile>;
  userRoutines: Record<string, DailyRoutinePlan>;
}

const DEFAULT_PROFILE: UserLifestyleProfile = {
  id: 'usr-arjun-mehta',
  name: 'Arjun Mehta',
  email: 'arjun.mehta@aircare.local',
  role: 'admin',
  city: 'New Delhi',
  lat: 28.6139,
  lon: 77.209,
  familySize: 4,
  homeType: 'apartment',
  roomAreaSqFt: 260,
  commuteMethod: 'car_petrol',
  dailyCommuteKm: 14,
  workSchedule: '09:00 AM – 06:00 PM',
  outdoorExerciseHabit: 'morning',
  budgetTier: 'medium',
  transportPreferences: ['Metro Rail', 'Verified Carpool', 'Electric Cab'],
  indoorEquipment: ['hepa_purifier', 'exhaust_fan', 'sealed_windows'],
  householdNotes: 'Two school-going children and one older adult living on 4th floor apartment.',
  familyMembers: [
    {
      category: 'children',
      count: 1,
      sensitiveToSmog: true,
      outdoorSchedule: 'School bus pickup at 07:30 AM, park play at 04:30 PM',
    },
    {
      category: 'adults',
      count: 2,
      sensitiveToSmog: false,
      outdoorSchedule: 'Office commute at 08:30 AM and 06:30 PM',
    },
    {
      category: 'older_adults',
      count: 1,
      sensitiveToSmog: true,
      outdoorSchedule: 'Morning walk usually at 06:30 AM (needs smog rescheduling)',
    },
  ],
  savedPlaces: [
    { id: 'place-home', label: 'Home', city: 'New Delhi', thresholdPm25: 90, usualTime: '06:30 AM' },
    { id: 'place-school', label: 'School', city: 'New Delhi', thresholdPm25: 75, usualTime: '07:30 AM' },
    { id: 'place-work', label: 'Work', city: 'Gurugram', thresholdPm25: 90, usualTime: '09:00 AM' },
  ],
  indoorRooms: [
    {
      id: 'room-master',
      roomName: 'Master Bedroom',
      areaSqFt: 240,
      ceilingHeightFt: 10,
      targetAch: 5.5,
      requiredCadrM3h: 374,
      filterReminderDate: new Date(Date.now() + 75 * 86400_000).toISOString().slice(0, 10),
    },
    {
      id: 'room-kids',
      roomName: 'Kids Study & Bedroom',
      areaSqFt: 180,
      ceilingHeightFt: 10,
      targetAch: 6.0,
      requiredCadrM3h: 306,
      filterReminderDate: new Date(Date.now() + 45 * 86400_000).toISOString().slice(0, 10),
    },
  ],
  notificationPrefs: {
    severeSmogAlerts: true,
    forecastDeterioration: true,
    routineReminders: true,
    communityChallenges: true,
    thresholdAqi: 200,
    thresholdPm25: 90,
    desktopNotificationsEnabled: true,
    pollingIntervalSeconds: 60,
    quietHoursStart: '22:00',
    quietHoursEnd: '07:00',
    backgroundPushOptIn: false,
  },
  updatedAt: new Date().toISOString(),
};

const DEFAULT_ROUTINE: DailyRoutinePlan = {
  id: 'routine-today',
  date: new Date().toISOString().slice(0, 10),
  city: 'New Delhi',
  summary:
    'Winter thermal inversion traps fine particulate matter (PM2.5) near ground level between 06:00 AM and 09:30 AM. Shift outdoor exercise and room ventilation to the 01:30 PM – 04:00 PM solar mixing window.',
  bestOutdoorWindow: '01:30 PM – 04:30 PM',
  bestVentilationWindow: '02:00 PM – 03:30 PM (45 mins max)',
  streakDays: 6,
  activities: [
    {
      id: 'act-1',
      time: '07:00 AM',
      title: 'Keep Windows Sealed & Check Morning Inversion AQI',
      category: 'monitoring',
      expectedAqi: 342,
      recommendation:
        'Do not open balcony doors during early morning smog peak. Run bedroom True HEPA H13 purifier on medium-high speed.',
      whyItMatters:
        'Overnight radiative cooling lowers the atmospheric boundary layer below 150 meters, concentrating traffic and biomass PM2.5.',
      measurableBenefit: 'Maintains indoor PM2.5 below 25 µg/m³ (reducing morning particulate inhalation by ~78%).',
      completed: true,
    },
    {
      id: 'act-2',
      time: '07:30 AM',
      title: 'Children School Transit Protection',
      category: 'family',
      expectedAqi: 335,
      recommendation:
        'Ensure children wear a child-sized N95/KF94 mask with nose-clip seal while waiting at the bus stop.',
      whyItMatters:
        'Children breathe more air per kilogram of body weight than adults and face higher roadside diesel plume exposure.',
      measurableBenefit: 'Well-fitted N95/KF94 filters >90% of airborne PM2.5 during the 25-minute wait and ride.',
      completed: true,
    },
    {
      id: 'act-3',
      time: '08:30 AM',
      title: 'Low-Exposure Metro or Recirculated Carpool Commute',
      category: 'commute',
      expectedAqi: 318,
      recommendation:
        'Take Delhi Metro (HVAC filtered coaches) or carpool with AC set strictly to internal air recirculation.',
      whyItMatters:
        'Open-window driving or two-wheelers expose commuters to 2.5x ambient PM2.5 inside traffic tunnels and intersections.',
      measurableBenefit: 'Avoids ~2,100 g CO2 over 14 km round-trip and cuts in-transit PM2.5 dose by 62%.',
      completed: false,
    },
    {
      id: 'act-4',
      time: '02:00 PM',
      title: 'Controlled Midday Ventilation Window (30–40 mins)',
      category: 'ventilation',
      expectedAqi: 215,
      recommendation:
        'Crack open living room windows away from the main street for 30 minutes to flush indoor CO2, then re-seal and run HEPA purifier.',
      whyItMatters:
        'Afternoon solar heating lifts the mixing layer height to >900m, producing the lowest outdoor PM2.5 concentration of the day.',
      measurableBenefit: 'Reduces indoor CO2 below 800 ppm while limiting particulate ingress.',
      completed: false,
    },
    {
      id: 'act-5',
      time: '05:30 PM',
      title: 'Indoor Cardio or Strength Session (Skip Evening Road Run)',
      category: 'exercise',
      expectedAqi: 285,
      recommendation:
        'Perform workout indoors in a HEPA-filtered room instead of jogging outdoors as evening traffic and cooling set in.',
      whyItMatters:
        'Aerobic running increases minute ventilation from 8 L/min to >55 L/min, driving fine particles deep into alveoli.',
      measurableBenefit: 'Prevents inhalation of ~180 µg of fine particulate matter during a 45-minute session.',
      completed: false,
    },
    {
      id: 'act-6',
      time: '08:00 PM',
      title: 'Low-Smoke Cooking & Kitchen Exhaust Activation',
      category: 'indoor',
      expectedAqi: 320,
      recommendation:
        'Turn on the kitchen chimney/exhaust fan before frying or tadka; keep bedroom doors closed during cooking.',
      whyItMatters:
        'High-heat oil frying can spike indoor PM2.5 above 400 µg/m³ for 2+ hours if not vented directly outdoors.',
      measurableBenefit: 'Prevents 250+ µg/m³ indoor cooking particulate spikes from entering sleeping areas.',
      completed: false,
    },
  ],
};

const DEFAULT_IMPACT_LOGS: ImpactLogEntry[] = [
  {
    id: 'imp-1',
    date: '2026-11-28',
    activityType: 'commute_switch',
    title: 'Switched 14 km Office Commute from Solo Petrol Car to Metro Rail',
    baselineMode: 'Single-Occupancy Petrol Car (172 g/km)',
    alternativeMode: 'Urban Rail / Metro Transit (22 g/km)',
    distanceKm: 14,
    baselineCo2Grams: 2408,
    actualCo2Grams: 308,
    avoidedCo2Grams: 2100,
    exposureReductionPercent: 62,
    methodologyNote:
      'Calculated using 172 g CO2/km baseline minus 22 g CO2/passenger-km metro factor over 14 km.',
  },
  {
    id: 'imp-2',
    date: '2026-11-27',
    activityType: 'carpool',
    title: '3-Neighbor Office Carpool with Cabin AC Recirculation',
    baselineMode: 'Single-Occupancy Petrol Car (172 g/km)',
    alternativeMode: 'Verified 3-Person Carpool (58 g/km)',
    distanceKm: 14,
    baselineCo2Grams: 2408,
    actualCo2Grams: 812,
    avoidedCo2Grams: 1596,
    exposureReductionPercent: 55,
    methodologyNote:
      'Shared single vehicle across 3 commuters (58 g CO2/passenger-km vs 172 g/km solo baseline).',
  },
  {
    id: 'imp-3',
    date: '2026-11-26',
    activityType: 'commute_switch',
    title: 'Metro Transit Round-Trip + N95 Last-Mile Walk',
    baselineMode: 'Single-Occupancy Petrol Car (172 g/km)',
    alternativeMode: 'Urban Rail / Metro Transit (22 g/km)',
    distanceKm: 16,
    baselineCo2Grams: 2752,
    actualCo2Grams: 352,
    avoidedCo2Grams: 2400,
    exposureReductionPercent: 64,
    methodologyNote: '16 km urban rail journey replacing single-occupancy petrol car.',
  },
];

const DEFAULT_COMMUNITIES: CommunityChallengeItem[] = [
  {
    id: 'comm-1',
    title: 'South Delhi Winter Smog Metro & Carpool Pledge',
    neighborhood: 'Hauz Khas & Green Park Ward',
    city: 'New Delhi',
    category: 'transit',
    participantsCount: 418,
    targetMetric: '5,000 low-emission commuter trips in November',
    currentProgressPercent: 78,
    joined: true,
    privacyLevel: 'neighborhood_only',
    description:
      'Neighbors coordinating verified metro rides and 3-person AC-recirculated carpools along the Yellow Line corridor to cut morning congestion and tailpipe NOx.',
  },
  {
    id: 'comm-2',
    title: 'Clean Classroom HEPA & Low-Dust School Charter',
    neighborhood: 'Vasant Kunj & R.K. Puram Schools',
    city: 'New Delhi',
    category: 'indoor_air',
    participantsCount: 264,
    targetMetric: '120 classrooms equipped with CADR-verified H13 purifiers',
    currentProgressPercent: 85,
    joined: true,
    privacyLevel: 'neighborhood_only',
    description:
      'Parent-teacher initiative auditing classroom CADR requirements, sealing window drafts, and shifting morning assemblies indoors when CPCB AQI exceeds 200.',
  },
  {
    id: 'comm-3',
    title: 'Zero Biomass & Clean Security Heating Drive',
    neighborhood: 'NCR Resident Welfare Associations',
    city: 'New Delhi',
    category: 'awareness',
    participantsCount: 612,
    targetMetric: 'Provide 350 electric radiant heaters to night security staff',
    currentProgressPercent: 91,
    joined: false,
    privacyLevel: 'city_aggregate',
    description:
      'Replacing open wood and waste burning at night security gates with safe electric heaters and insulated booths to eliminate localized residential PM2.5 plumes.',
  },
  {
    id: 'comm-4',
    title: 'BKC & Andheri Electric Bus Commuter League',
    neighborhood: 'Bandra Kurla Complex Corridor',
    city: 'Mumbai',
    category: 'carpool',
    participantsCount: 329,
    targetMetric: '1.8 Metric Tons CO2 avoided this month',
    currentProgressPercent: 69,
    joined: false,
    privacyLevel: 'city_aggregate',
    description:
      'Corporate commuters switching from solo cars to BEST AC electric buses and suburban rail transfers.',
  },
];

const DEFAULT_ALERTS: AlertNotificationItem[] = [
  {
    id: 'al-1',
    type: 'severe_pollution',
    severity: 'critical',
    title: 'Winter Thermal Inversion Advisory — CPCB AQI > 300',
    message:
      'Calm surface winds (<7 km/h) and overnight cooling have trapped fine PM2.5 particulates across Delhi NCR. Avoid morning outdoor jogging and run bedroom HEPA filtration.',
    city: 'New Delhi',
    aqiValue: 342,
    timestamp: new Date(Date.now() - 25 * 60_000).toISOString(),
    read: false,
    actionLabel: 'View Daily Protection Plan',
    actionHref: '/daily-plan',
  },
  {
    id: 'al-2',
    type: 'forecast_deterioration',
    severity: 'warning',
    title: 'Midday Dispersion Window Forecast: 01:30 PM – 04:00 PM',
    message:
      'Boundary layer mixing is projected to lower ambient PM2.5 by ~35% this afternoon. Schedule any brief room ventilation during this 2.5-hour window.',
    city: 'New Delhi',
    aqiValue: 215,
    timestamp: new Date(Date.now() - 2 * 3600_000).toISOString(),
    read: false,
    actionLabel: 'Check Hourly Forecast',
    actionHref: '/dashboard',
  },
  {
    id: 'al-3',
    type: 'routine_reminder',
    severity: 'info',
    title: 'HEPA Prefilter Maintenance Reminder',
    message:
      'During high-smog weeks (PM2.5 > 150 µg/m³), vacuum or rinse the coarse mesh pre-filter on your H13 purifier every 10 days to preserve airflow CADR.',
    city: 'New Delhi',
    timestamp: new Date(Date.now() - 6 * 3600_000).toISOString(),
    read: true,
    actionLabel: 'Open Indoor Air Guide',
    actionHref: '/indoor-air',
  },
];

function buildInitialConnectors(): APIConnectorConfig[] {
  const hasWaqi = Boolean(
    process.env.WAQI_API_TOKEN &&
      process.env.WAQI_API_TOKEN.length > 5 &&
      process.env.WAQI_API_TOKEN !== 'MY_WAQI_API_TOKEN'
  );
  const hasOpenAq = Boolean(
    process.env.OPENAQ_API_KEY &&
      process.env.OPENAQ_API_KEY.length > 5 &&
      process.env.OPENAQ_API_KEY !== 'MY_OPENAQ_API_KEY'
  );
  const hasWeatherApi = Boolean(
    process.env.WEATHER_API_KEY &&
      process.env.WEATHER_API_KEY.length > 5 &&
      process.env.WEATHER_API_KEY !== 'MY_WEATHER_API_KEY'
  );

  return [
    {
      id: 'open-meteo-aq',
      name: 'Open-Meteo Air Quality API (CAMS Ensemble)',
      category: 'air_quality',
      baseUrl: 'https://air-quality-api.open-meteo.com/v1/air-quality',
      docsUrl: 'https://open-meteo.com/en/docs/air-quality-api',
      requiresKey: false,
      keyConfigured: true,
      enabled: true,
      approvedByAdmin: true,
      trustScore: 98,
      pricingTier: 'Free Open Data',
      rateLimitPerMinute: 600,
      status: 'healthy',
      lastChecked: new Date().toISOString(),
      avgLatencyMs: 118,
      totalRequests24h: 412,
      errorCount24h: 0,
      geographicCoverage: 'Global (0.25° resolution, PM2.5, PM10, NO2, O3, CO, SO2)',
    },
    {
      id: 'open-meteo-weather',
      name: 'Open-Meteo Boundary Layer Weather API',
      category: 'weather',
      baseUrl: 'https://api.open-meteo.com/v1/forecast',
      docsUrl: 'https://open-meteo.com/en/docs',
      requiresKey: false,
      keyConfigured: true,
      enabled: true,
      approvedByAdmin: true,
      trustScore: 98,
      pricingTier: 'Free Open Data',
      rateLimitPerMinute: 600,
      status: 'healthy',
      lastChecked: new Date().toISOString(),
      avgLatencyMs: 96,
      totalRequests24h: 389,
      errorCount24h: 0,
      geographicCoverage: 'Global (Temperature, Humidity, Wind Speed/Direction, Inversion Index)',
    },
    {
      id: 'nominatim-geocoding',
      name: 'OpenStreetMap Nominatim Geocoding API',
      category: 'geocoding',
      baseUrl: 'https://nominatim.openstreetmap.org/search',
      docsUrl: 'https://nominatim.org/release-docs/latest/api/Search/',
      requiresKey: false,
      keyConfigured: true,
      enabled: true,
      approvedByAdmin: true,
      trustScore: 97,
      pricingTier: 'Free Open Data',
      rateLimitPerMinute: 60,
      status: 'healthy',
      lastChecked: new Date().toISOString(),
      avgLatencyMs: 142,
      totalRequests24h: 174,
      errorCount24h: 0,
      geographicCoverage: 'Global Municipal & Neighborhood Coordinate Resolution',
    },
    {
      id: 'cpcb-spcb-network',
      name: 'CPCB & State Pollution Control Board (DPCC/MPCB/KSPCB) Catalog',
      category: 'official_monitoring',
      baseUrl: 'https://cpcb.nic.in/National-Air-Quality-Index/',
      docsUrl: 'https://cpcb.nic.in/',
      requiresKey: false,
      keyConfigured: true,
      enabled: true,
      approvedByAdmin: true,
      trustScore: 99,
      pricingTier: 'Official Government Feed',
      rateLimitPerMinute: 120,
      status: 'healthy',
      lastChecked: new Date().toISOString(),
      avgLatencyMs: 24,
      totalRequests24h: 412,
      errorCount24h: 0,
      geographicCoverage: 'India (National AQI Breakpoints & CAAQMS Station Registry)',
    },
    {
      id: 'waqi-aqicn',
      name: 'World Air Quality Index (WAQI / AQICN)',
      category: 'air_quality',
      baseUrl: 'https://api.waqi.info/feed',
      docsUrl: 'https://aqicn.org/api/',
      requiresKey: true,
      envKeyName: 'WAQI_API_TOKEN',
      keyConfigured: hasWaqi,
      enabled: hasWaqi,
      approvedByAdmin: true,
      trustScore: 95,
      pricingTier: 'Freemium',
      rateLimitPerMinute: 60,
      status: hasWaqi ? 'healthy' : 'missing_credentials',
      lastChecked: new Date().toISOString(),
      avgLatencyMs: hasWaqi ? 165 : 0,
      totalRequests24h: hasWaqi ? 84 : 0,
      errorCount24h: 0,
      geographicCoverage: 'Global Ground Monitoring Stations (Optional Enrichment)',
    },
    {
      id: 'openaq-v3',
      name: 'OpenAQ v3 Global Air Quality Archive',
      category: 'air_quality',
      baseUrl: 'https://api.openaq.org/v3',
      docsUrl: 'https://openaq.org/',
      requiresKey: true,
      envKeyName: 'OPENAQ_API_KEY',
      keyConfigured: hasOpenAq,
      enabled: hasOpenAq,
      approvedByAdmin: true,
      trustScore: 96,
      pricingTier: 'Free Open Data',
      rateLimitPerMinute: 60,
      status: hasOpenAq ? 'healthy' : 'missing_credentials',
      lastChecked: new Date().toISOString(),
      avgLatencyMs: hasOpenAq ? 190 : 0,
      totalRequests24h: hasOpenAq ? 52 : 0,
      errorCount24h: 0,
      geographicCoverage: 'Global Government & Research Sensor Archive',
    },
    {
      id: 'weatherapi-com',
      name: 'WeatherAPI.com Commercial Meteorological Feed',
      category: 'weather',
      baseUrl: 'https://api.weatherapi.com/v1',
      docsUrl: 'https://www.weatherapi.com/docs/',
      requiresKey: true,
      envKeyName: 'WEATHER_API_KEY',
      keyConfigured: hasWeatherApi,
      enabled: hasWeatherApi,
      approvedByAdmin: true,
      trustScore: 93,
      pricingTier: 'Freemium',
      rateLimitPerMinute: 100,
      status: hasWeatherApi ? 'healthy' : 'missing_credentials',
      lastChecked: new Date().toISOString(),
      avgLatencyMs: hasWeatherApi ? 130 : 0,
      totalRequests24h: hasWeatherApi ? 64 : 0,
      errorCount24h: 0,
      geographicCoverage: 'Global Weather & Visibility Telemetry (Optional Secondary)',
    },
  ];
}

// Singleton across hot reloads
const globalForStore = globalThis as unknown as { __aircareStore?: GlobalStoreState };

const DEFAULT_USER_DIRECTORY: DirectoryUserRecord[] = [
  {
    id: 'usr-arjun-mehta',
    name: 'Arjun Mehta',
    email: 'arjun.mehta@aircare.local',
    role: 'admin',
    city: 'New Delhi',
    permissions: 'Full Admin (Configure, Approve, Delete)',
    lastActive: 'Active now',
  },
  {
    id: 'usr-demo-admin',
    name: 'Priya Nair (Demo Admin)',
    email: 'demo.admin@aircare.local',
    role: 'demo_admin',
    city: 'Mumbai',
    permissions: 'Demo Admin (View All Admin & Actions · No Delete/Edit)',
    lastActive: '2m ago',
  },
  {
    id: 'usr-mod-1',
    name: 'Kabir Sen',
    email: 'kabir.mod@aircare.local',
    role: 'moderator',
    city: 'Kolkata',
    permissions: 'Moderator (Broadcast Smog Alerts & Moderate Community)',
    lastActive: '8m ago',
  },
  {
    id: 'usr-resident-1',
    name: 'Rohan Sharma',
    email: 'rohan.resident@aircare.local',
    role: 'user',
    city: 'Bengaluru',
    permissions: 'Resident (Dashboard, AI, Routine, Alerts, Profile)',
    lastActive: '14m ago',
  },
  {
    id: 'usr-commuter-1',
    name: 'Ananya Verma',
    email: 'ananya.commuter@aircare.local',
    role: 'commuter',
    city: 'New Delhi',
    permissions: 'Commuter (Live AQI, Ask AI, Map, Transport)',
    lastActive: '38m ago',
  },
];

const DEFAULT_ADMIN_ACTION_LOGS: AdminActionLogEntry[] = [
  {
    id: 'actlog-1',
    actorName: 'Arjun Mehta',
    actorRole: 'admin',
    action: 'Enabled WAQI & OpenAQ Connectors',
    target: 'waqi-aqicn, openaq-v3',
    allowed: true,
    timestamp: new Date(Date.now() - 300_000).toISOString(),
  },
  {
    id: 'actlog-2',
    actorName: 'Priya Nair (Demo Admin)',
    actorRole: 'demo_admin',
    action: 'Audited API Discovery Queue',
    target: 'nasa-firms-crop-residue',
    allowed: true,
    timestamp: new Date(Date.now() - 180_000).toISOString(),
  },
  {
    id: 'actlog-3',
    actorName: 'Rohan Sharma',
    actorRole: 'user',
    action: 'Updated PM2.5 Alert Threshold (90 µg/m³)',
    target: 'notificationPrefs',
    allowed: true,
    timestamp: new Date(Date.now() - 90_000).toISOString(),
  },
];

export function getAppStore(): GlobalStoreState {
  if (!globalForStore.__aircareStore) {
    globalForStore.__aircareStore = {
      profile: DEFAULT_PROFILE,
      routine: DEFAULT_ROUTINE,
      savedRecommendations: [
        {
          id: 'rec-init-1',
          title: 'Shift Morning Walk to 02:00 PM Solar Mixing Window',
          action: 'Reschedule outdoor exercise from 06:30 AM to 02:00 PM – 04:00 PM when boundary layer lifts.',
          howItHelps:
            'Avoids the shallow morning winter inversion layer where surface PM2.5 concentrations are 40–55% higher.',
          measurableImpact: 'Reduces inhaled fine particulate dose during a 40-minute walk by ~65 µg.',
          priority: 'High',
          city: 'New Delhi',
          savedAt: new Date(Date.now() - 3600_000).toISOString(),
        },
      ],
      impactLogs: DEFAULT_IMPACT_LOGS,
      communities: DEFAULT_COMMUNITIES,
      alerts: DEFAULT_ALERTS,
      connectors: buildInitialConnectors(),
      discoveredCandidates: discoverEnvironmentalAPIsForRequirement('all'),
      requestLogs: [],
      userDirectory: DEFAULT_USER_DIRECTORY,
      adminActionLogs: DEFAULT_ADMIN_ACTION_LOGS,
      pilotMetrics: {
        startedAt: new Date().toISOString(),
        orchestrationsTotal: 0,
        freshResponses: 0,
        staleResponses: 0,
        unavailableResponses: 0,
        demoResponses: 0,
        cacheHits: 0,
        cityLookupsTotal: 0,
        cityLookupsResolved: 0,
        alertsDelivered: 0,
        alertsSuppressed: 0,
        planRegenerations: 0,
      },
      accounts: {},
      userProfiles: {},
      userRoutines: {},
    };
  }
  if (!globalForStore.__aircareStore.userDirectory) {
    globalForStore.__aircareStore.userDirectory = DEFAULT_USER_DIRECTORY;
  }
  if (!globalForStore.__aircareStore.adminActionLogs) {
    globalForStore.__aircareStore.adminActionLogs = DEFAULT_ADMIN_ACTION_LOGS;
  }
  if (!globalForStore.__aircareStore.pilotMetrics) {
    globalForStore.__aircareStore.pilotMetrics = {
      startedAt: new Date().toISOString(),
      orchestrationsTotal: 0,
      freshResponses: 0,
      staleResponses: 0,
      unavailableResponses: 0,
      demoResponses: 0,
      cacheHits: 0,
      cityLookupsTotal: 0,
      cityLookupsResolved: 0,
      alertsDelivered: 0,
      alertsSuppressed: 0,
      planRegenerations: 0,
    };
  }
  if (!globalForStore.__aircareStore.accounts) {
    globalForStore.__aircareStore.accounts = {};
  }
  if (!globalForStore.__aircareStore.userProfiles) {
    globalForStore.__aircareStore.userProfiles = {};
  }
  if (!globalForStore.__aircareStore.userRoutines) {
    globalForStore.__aircareStore.userRoutines = {};
  }
  return globalForStore.__aircareStore;
}

export function incrementPilotMetric(key: keyof Omit<PilotMetricsState, 'startedAt'>, delta = 1) {
  const store = getAppStore();
  store.pilotMetrics[key] = (store.pilotMetrics[key] || 0) + delta;
}

export function logAPIRequestInStore(entry: Omit<APIRequestLogEntry, 'id' | 'timestamp'>) {
  const store = getAppStore();
  const newLog: APIRequestLogEntry = {
    ...entry,
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  };
  store.requestLogs = [newLog, ...store.requestLogs.slice(0, 49)];

  const conn = store.connectors.find((c) => c.id === entry.connectorId);
  if (conn) {
    conn.totalRequests24h += 1;
    conn.lastChecked = newLog.timestamp;
    if (entry.status >= 400) {
      conn.errorCount24h += 1;
    }
  }
}
