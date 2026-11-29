'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  AlertNotificationItem,
  AQIScale,
  CommunityChallengeItem,
  DailyRoutinePlan,
  EnvironmentalSnapshot,
  ImpactLogEntry,
  UserLifestyleProfile,
  UserRole,
} from '@/types';
import { SavedRecommendationItem } from '@/lib/database/store';
import { evaluatePm25ThresholdBreach } from '@/lib/calculations/aqi';

export interface DesktopNotificationRecord {
  id: string;
  title: string;
  message: string;
  city: string;
  pm25: number;
  thresholdPm25: number;
  aqi: number;
  severity: 'warning' | 'critical';
  timestamp: string;
  deliveredViaBrowserApi: boolean;
}

interface AirCareContextValue {
  activeCity: string;
  setActiveCity: (city: string) => void;
  liveCoords: { lat: number; lon: number } | null;
  locatingUser: boolean;
  locationError: string | null;
  needsLocationPrompt: boolean;
  dismissLocationPrompt: () => void;
  detectLiveLocation: () => Promise<void>;
  aqiScale: AQIScale;
  setAqiScale: (scale: AQIScale) => void;
  snapshot: EnvironmentalSnapshot | null;
  loadingSnapshot: boolean;
  refreshSnapshot: (cityOverride?: string, force?: boolean) => Promise<void>;
  profile: UserLifestyleProfile | null;
  routine: DailyRoutinePlan | null;
  savedRecommendations: SavedRecommendationItem[];
  impactLogs: ImpactLogEntry[];
  communities: CommunityChallengeItem[];
  alerts: AlertNotificationItem[];
  isAuthenticated: boolean;
  currentRole: UserRole;
  canAccessAdmin: boolean;
  canMutateAdmin: boolean;
  canEditProfile: boolean;
  canBroadcastAlerts: boolean;
  signInDemoUser: (role?: UserRole, customUser?: { name?: string; email?: string }) => void;
  signOutUser: () => void;
  deleteSavedRecommendation: (id: string) => Promise<{ ok: boolean; error?: string }>;
  updateProfile: (partial: Partial<UserLifestyleProfile>) => Promise<void>;
  toggleRoutineTask: (activityId: string) => Promise<void>;
  addRoutineTask: (activity: {
    time: string;
    title: string;
    category: string;
    expectedAqi: number;
    recommendation: string;
  }) => Promise<void>;
  regenerateRoutineForCity: (city?: string) => Promise<void>;
  saveRecommendation: (rec: {
    title: string;
    recommendationAction: string;
    howItHelps: string;
    measurableImpact: string;
    priority?: 'High' | 'Medium' | 'Low';
  }) => Promise<void>;
  logCommuteImpact: (payload: {
    distanceKm: number;
    baselineMode: string;
    alternativeMode: string;
    title?: string;
  }) => Promise<void>;
  toggleCommunityJoin: (communityId: string) => Promise<void>;
  markAlertRead: (alertId: string) => Promise<void>;
  notificationPermission: NotificationPermission | 'unsupported';
  requestDesktopNotificationPermission: () => Promise<NotificationPermission | 'unsupported'>;
  realtimePollingEnabled: boolean;
  setRealtimePollingEnabled: (enabled: boolean) => void;
  lastPolledAt: string | null;
  lastDesktopNotification: DesktopNotificationRecord | null;
  dismissLastDesktopNotification: () => void;
  triggerRealtimePm25Check: (forceNotify?: boolean) => Promise<void>;
}

const AirCareContext = createContext<AirCareContextValue | undefined>(undefined);

const ROLE_PRESETS: Record<UserRole, { name: string; email: string }> = {
  admin: { name: 'Arjun Mehta', email: 'arjun.mehta@aircare.local' },
  demo_admin: { name: 'Priya Nair (Demo Admin)', email: 'demo.admin@aircare.local' },
  moderator: { name: 'Kabir Sen', email: 'kabir.mod@aircare.local' },
  user: { name: 'Rohan Sharma', email: 'rohan.resident@aircare.local' },
  commuter: { name: 'Ananya Verma', email: 'ananya.commuter@aircare.local' },
};

const SESSION_STORAGE_KEY = 'aircare_auth_session_v1';
const MANUAL_CITY_STORAGE_KEY = 'aircare_manual_city_v1';

export function AirCareProvider({ children }: { children: React.ReactNode }) {
  const [activeCity, setActiveCityState] = useState<string>('New Delhi');
  const [liveCoords, setLiveCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [locatingUser, setLocatingUser] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [needsLocationPrompt, setNeedsLocationPrompt] = useState<boolean>(false);
  const [aqiScale, setAqiScale] = useState<AQIScale>('IN_CPCB');
  const [snapshot, setSnapshot] = useState<EnvironmentalSnapshot | null>(null);
  const [loadingSnapshot, setLoadingSnapshot] = useState<boolean>(true);
  const [profile, setProfile] = useState<UserLifestyleProfile | null>(null);
  const [routine, setRoutine] = useState<DailyRoutinePlan | null>(null);
  const [savedRecommendations, setSavedRecommendations] = useState<SavedRecommendationItem[]>([]);
  const [impactLogs, setImpactLogs] = useState<ImpactLogEntry[]>([]);
  const [communities, setCommunities] = useState<CommunityChallengeItem[]>([]);
  const [alerts, setAlerts] = useState<AlertNotificationItem[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true);
  const [currentRole, setCurrentRole] = useState<UserRole>('admin');

  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >('default');
  const [realtimePollingEnabled, setRealtimePollingEnabled] = useState<boolean>(true);
  const [lastPolledAt, setLastPolledAt] = useState<string | null>(null);
  const [lastDesktopNotification, setLastDesktopNotification] =
    useState<DesktopNotificationRecord | null>(null);

  const profileRef = useRef<UserLifestyleProfile | null>(null);
  const snapshotRef = useRef<EnvironmentalSnapshot | null>(null);
  const liveCoordsRef = useRef<{ lat: number; lon: number } | null>(null);
  const lastAlertMetaRef = useRef<{ key: string | null; timestampMs: number | null }>({
    key: null,
    timestampMs: null,
  });
  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    snapshotRef.current = snapshot;
  }, [snapshot]);

  useEffect(() => {
    liveCoordsRef.current = liveCoords;
  }, [liveCoords]);

  // Subscribe to cross-tab BroadcastChannel and async permissions change after hydration
  useEffect(() => {
    if (typeof window === 'undefined') return;

    Promise.resolve().then(() => {
      setNotificationPermission(
        'Notification' in window ? window.Notification.permission : 'unsupported'
      );
    });

    if ('permissions' in navigator && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'notifications' as PermissionName })
        .then((status) => {
          status.onchange = () => {
            if ('Notification' in window) {
              setNotificationPermission(window.Notification.permission);
            }
          };
        })
        .catch(() => {
          // Permissions API query optional
        });
    }

    if ('BroadcastChannel' in window) {
      const channel = new window.BroadcastChannel('aircare_realtime_pm25');
      channel.onmessage = (event) => {
        const payload = event.data;
        if (!payload || typeof payload !== 'object') return;
        if (payload.type === 'pm25_alert_dispatched' && payload.record) {
          lastAlertMetaRef.current = {
            key: payload.alertKey || null,
            timestampMs: Date.now(),
          };
          setLastDesktopNotification(payload.record as DesktopNotificationRecord);
          if (Array.isArray(payload.alerts)) {
            setAlerts(payload.alerts as AlertNotificationItem[]);
          }
        }
      };
      broadcastChannelRef.current = channel;
      return () => {
        channel.close();
        broadcastChannelRef.current = null;
      };
    }
  }, []);

  const evaluateAndDispatchPm25Notification = useCallback(
    async (
      envData: EnvironmentalSnapshot,
      currentProfile: UserLifestyleProfile | null,
      forceNotify = false
    ) => {
      const prefs = currentProfile?.notificationPrefs;
      if (prefs && prefs.severeSmogAlerts === false && !forceNotify) {
        return;
      }

      const configuredThresholdPm25 = prefs?.thresholdPm25 ?? 90;
      const evaluation = evaluatePm25ThresholdBreach({
        city: envData.location.city,
        currentPm25: envData.pollutants.pm25,
        currentAqi: envData.indianAqi.aqi,
        thresholdPm25: configuredThresholdPm25,
        verificationStatus: envData.verification?.status,
        quietHoursStart: prefs?.quietHoursStart,
        quietHoursEnd: prefs?.quietHoursEnd,
        lastAlertKey: lastAlertMetaRef.current.key,
        lastAlertTimestampMs: lastAlertMetaRef.current.timestampMs,
        forceNotify,
      });

      if (!evaluation.shouldNotify) {
        return;
      }

      const nowMs = Date.now();
      lastAlertMetaRef.current = {
        key: evaluation.alertKey,
        timestampMs: nowMs,
      };

      let deliveredViaBrowserApi = false;
      const desktopEnabled = prefs?.desktopNotificationsEnabled ?? true;

      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        desktopEnabled &&
        window.Notification.permission === 'granted'
      ) {
        try {
          const nativeNotification = new window.Notification(evaluation.title, {
            body: evaluation.message,
            tag: evaluation.alertKey,
            icon: '/favicon.ico',
          });
          nativeNotification.onclick = () => {
            window.focus();
          };
          deliveredViaBrowserApi = true;
        } catch {
          deliveredViaBrowserApi = false;
        }
      }

      const record: DesktopNotificationRecord = {
        id: `notif-${nowMs}`,
        title: evaluation.title,
        message: evaluation.message,
        city: envData.location.city,
        pm25: evaluation.currentPm25,
        thresholdPm25: evaluation.thresholdPm25,
        aqi: envData.indianAqi.aqi,
        severity: evaluation.severity,
        timestamp: new Date(nowMs).toISOString(),
        deliveredViaBrowserApi,
      };

      setLastDesktopNotification(record);

      try {
        const res = await fetch('/api/impact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'create_alert',
            title: evaluation.title,
            message: evaluation.message,
            city: envData.location.city,
            aqiValue: envData.indianAqi.aqi,
            pm25Value: evaluation.currentPm25,
            thresholdPm25: evaluation.thresholdPm25,
            source: envData.verification?.sourceName,
            observedAt: envData.verification?.observedAt,
            verificationStatus: envData.verification?.status,
            recommendedAction: envData.indianAqi.healthAdvisory.outdoorExercise,
            severity: evaluation.severity,
            forceCreate: forceNotify,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.alerts)) {
            setAlerts(data.alerts);
          }
          broadcastChannelRef.current?.postMessage({
            type: 'pm25_alert_dispatched',
            alertKey: evaluation.alertKey,
            record,
            alerts: data.alerts,
          });
        }
      } catch {
        // Keep local notification state even if network sync fails transiently
      }
    },
    []
  );

  const refreshSnapshot = useCallback(
    async (cityOverride?: string, force = false, coordsOverride?: { lat: number; lon: number } | null) => {
      const target = cityOverride || activeCity || 'New Delhi';
      const coords = coordsOverride !== undefined ? coordsOverride : liveCoordsRef.current;
      const coordQuery =
        !cityOverride && coords
          ? `&lat=${encodeURIComponent(coords.lat)}&lon=${encodeURIComponent(coords.lon)}`
          : '';
      setLoadingSnapshot(true);
      try {
        const res = await fetch(
          `/api/environment?city=${encodeURIComponent(target)}${coordQuery}${force ? '&refresh=1' : ''}`
        );
        if (res.ok) {
          const data = (await res.json()) as EnvironmentalSnapshot;
          setSnapshot(data);
          setLastPolledAt(new Date().toISOString());
          await evaluateAndDispatchPm25Notification(data, profileRef.current, false);
        }
      } catch {
        // Keep last known snapshot
      } finally {
        setLoadingSnapshot(false);
      }
    },
    [activeCity, evaluateAndDispatchPm25Notification]
  );

  const detectLiveLocation = useCallback(async () => {
    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      setLocationError('Geolocation is not supported in this browser.');
      return;
    }

    setLocatingUser(true);
    setLocationError(null);

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000,
        });
      });

      const coords = {
        lat: Number(position.coords.latitude.toFixed(4)),
        lon: Number(position.coords.longitude.toFixed(4)),
      };
      setLiveCoords(coords);
      liveCoordsRef.current = coords;
      setLoadingSnapshot(true);

      const res = await fetch(
        `/api/environment?lat=${encodeURIComponent(coords.lat)}&lon=${encodeURIComponent(coords.lon)}&refresh=1`
      );
      if (res.ok) {
        const data = (await res.json()) as EnvironmentalSnapshot;
        setSnapshot(data);
        setActiveCityState(data.location.city);
        setNeedsLocationPrompt(false);
        if (typeof window !== 'undefined') {
          window.localStorage.removeItem(MANUAL_CITY_STORAGE_KEY);
        }
        setLastPolledAt(new Date().toISOString());
        await evaluateAndDispatchPm25Notification(data, profileRef.current, false);
      }
    } catch (err) {
      const msg =
        err && typeof err === 'object' && 'code' in err && (err as GeolocationPositionError).code === 1
          ? 'Location permission denied. Please choose where you want to check air quality.'
          : 'Unable to detect GPS location automatically. Choose your city below.';
      setLocationError(msg);
      setNeedsLocationPrompt(true);
    } finally {
      setLocatingUser(false);
      setLoadingSnapshot(false);
    }
  }, [evaluateAndDispatchPm25Notification]);

  const dismissLocationPrompt = useCallback(() => {
    setNeedsLocationPrompt(false);
  }, []);

  useEffect(() => {
    let active = true;
    const savedManualCity =
      typeof window !== 'undefined' ? window.localStorage.getItem(MANUAL_CITY_STORAGE_KEY) : null;

    Promise.all([
      fetch('/api/profile').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/impact').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/assistant').then((r) => (r.ok ? r.json() : null)),
      fetch(
        `/api/environment?city=${encodeURIComponent(savedManualCity || 'New Delhi')}`
      ).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([pData, iData, rData, envData]) => {
        if (!active) return;
        if (savedManualCity) {
          setActiveCityState(savedManualCity);
        }
        const loadedProfile: UserLifestyleProfile | null = pData?.profile || null;
        if (pData) {
          let mergedProfile = loadedProfile;
          if (typeof window !== 'undefined') {
            try {
              const savedRaw = window.localStorage.getItem(SESSION_STORAGE_KEY);
              if (savedRaw) {
                const parsed = JSON.parse(savedRaw) as {
                  authenticated?: boolean;
                  role?: UserRole;
                  name?: string;
                  email?: string;
                };
                if (parsed.authenticated === false) {
                  setIsAuthenticated(false);
                }
                if (parsed.role && mergedProfile) {
                  setCurrentRole(parsed.role);
                  mergedProfile = {
                    ...mergedProfile,
                    role: parsed.role,
                    name: parsed.name || mergedProfile.name,
                    email: parsed.email || mergedProfile.email,
                  };
                }
              }
            } catch {
              // Ignore invalid stored session
            }
          }
          setProfile(mergedProfile);
          profileRef.current = mergedProfile;
          setRoutine(pData.routine);
        }
        if (iData) {
          setImpactLogs(iData.impactLogs || []);
          setCommunities(iData.communities || []);
          setAlerts(iData.alerts || []);
        }
        if (rData) {
          setSavedRecommendations(rData.savedRecommendations || []);
        }
        if (envData) {
          setSnapshot(envData);
          snapshotRef.current = envData;
          setLastPolledAt(new Date().toISOString());
          void evaluateAndDispatchPm25Notification(envData, loadedProfile, false);
        }
        setLoadingSnapshot(false);
        // Never auto-prompt geolocation on initial load (mobile first-visit UX shows city status first; GPS runs when user clicks Live GPS).
      })
      .catch(() => {
        if (active) setLoadingSnapshot(false);
      });
    return () => {
      active = false;
    };
  }, [evaluateAndDispatchPm25Notification]);

  // Real-time background polling mechanism for PM2.5 threshold monitoring
  const pollingIntervalSeconds = profile?.notificationPrefs?.pollingIntervalSeconds ?? 30;

  useEffect(() => {
    if (!realtimePollingEnabled) return;
    const intervalMs = Math.min(300, Math.max(15, pollingIntervalSeconds)) * 1000;

    const executeRealtimePoll = async () => {
      try {
        const coords = liveCoordsRef.current;
        const coordQuery = coords
          ? `&lat=${encodeURIComponent(coords.lat)}&lon=${encodeURIComponent(coords.lon)}`
          : '';
        const res = await fetch(
          `/api/environment?city=${encodeURIComponent(activeCity)}${coordQuery}&refresh=1`
        );
        if (!res.ok) return;
        const freshData = (await res.json()) as EnvironmentalSnapshot;
        setSnapshot(freshData);
        setLastPolledAt(new Date().toISOString());
        await evaluateAndDispatchPm25Notification(freshData, profileRef.current, false);
      } catch {
        // Ignore transient network errors during background poll
      }
    };

    const timerId = window.setInterval(executeRealtimePoll, intervalMs);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void executeRealtimePoll();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(timerId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [
    activeCity,
    pollingIntervalSeconds,
    realtimePollingEnabled,
    evaluateAndDispatchPm25Notification,
  ]);

  const requestDesktopNotificationPermission = useCallback(async (): Promise<
    NotificationPermission | 'unsupported'
  > => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return 'unsupported';
    }
    try {
      const result = await window.Notification.requestPermission();
      setNotificationPermission(result);
      if (result === 'granted' && snapshotRef.current) {
        await evaluateAndDispatchPm25Notification(
          snapshotRef.current,
          profileRef.current,
          true
        );
      }
      return result;
    } catch {
      return window.Notification.permission;
    }
  }, [evaluateAndDispatchPm25Notification]);

  const triggerRealtimePm25Check = useCallback(
    async (forceNotify = true) => {
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        window.Notification.permission === 'default'
      ) {
        try {
          const perm = await window.Notification.requestPermission();
          setNotificationPermission(perm);
        } catch {
          // Proceed with check even if permission dialog was dismissed
        }
      }

      try {
        const coords = liveCoordsRef.current;
        const coordQuery = coords
          ? `&lat=${encodeURIComponent(coords.lat)}&lon=${encodeURIComponent(coords.lon)}`
          : '';
        const res = await fetch(
          `/api/environment?city=${encodeURIComponent(activeCity)}${coordQuery}&refresh=1`
        );
        if (res.ok) {
          const freshData = (await res.json()) as EnvironmentalSnapshot;
          setSnapshot(freshData);
          setLastPolledAt(new Date().toISOString());
          await evaluateAndDispatchPm25Notification(
            freshData,
            profileRef.current,
            forceNotify
          );
          return;
        }
      } catch {
        // Fallback to current snapshot in memory
      }

      if (snapshotRef.current) {
        await evaluateAndDispatchPm25Notification(
          snapshotRef.current,
          profileRef.current,
          forceNotify
        );
      }
    },
    [activeCity, evaluateAndDispatchPm25Notification]
  );

  const dismissLastDesktopNotification = useCallback(() => {
    setLastDesktopNotification(null);
  }, []);

  const setActiveCity = useCallback(
    (city: string) => {
      setLiveCoords(null);
      liveCoordsRef.current = null;
      setLocationError(null);
      setNeedsLocationPrompt(false);
      setActiveCityState(city);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(MANUAL_CITY_STORAGE_KEY, city);
      }
      void refreshSnapshot(city, false, null);
    },
    [refreshSnapshot]
  );

  const signInDemoUser = useCallback(
    (role: UserRole = 'admin', customUser?: { name?: string; email?: string }) => {
      const preset = ROLE_PRESETS[role] || ROLE_PRESETS.user;
      const nextName = customUser?.name?.trim() || preset.name;
      const nextEmail = customUser?.email?.trim() || preset.email;

      setIsAuthenticated(true);
      setCurrentRole(role);
      setProfile((prev) =>
        prev ? { ...prev, role, name: nextName, email: nextEmail } : prev
      );

      if (typeof window !== 'undefined') {
        window.localStorage.setItem(
          SESSION_STORAGE_KEY,
          JSON.stringify({ authenticated: true, role, name: nextName, email: nextEmail })
        );
      }
      void fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'demo_signin', role, name: nextName, email: nextEmail }),
      });
    },
    []
  );

  const signOutUser = useCallback(() => {
    setIsAuthenticated(false);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({ authenticated: false, role: currentRole })
      );
    }
    void fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
  }, [currentRole]);

  const deleteSavedRecommendation = useCallback(
    async (id: string): Promise<{ ok: boolean; error?: string }> => {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-aircare-role': currentRole,
        },
        body: JSON.stringify({ action: 'delete_recommendation', id, actorRole: currentRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Delete not permitted for this role.' };
      }
      setSavedRecommendations(data.all || []);
      return { ok: true };
    },
    [currentRole]
  );

  const updateProfile = useCallback(
    async (partial: Partial<UserLifestyleProfile>) => {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'update_profile', profile: partial }),
      });
      if (res.ok) {
        const data = await res.json();
        const updatedProfile = data.profile as UserLifestyleProfile;
        setProfile(updatedProfile);
        profileRef.current = updatedProfile;
        if (partial.city && partial.city !== activeCity) {
          setActiveCity(partial.city);
        } else if (snapshotRef.current && partial.notificationPrefs) {
          await evaluateAndDispatchPm25Notification(
            snapshotRef.current,
            updatedProfile,
            false
          );
        }
      }
    },
    [activeCity, setActiveCity, evaluateAndDispatchPm25Notification]
  );

  const toggleRoutineTask = useCallback(async (activityId: string) => {
    const res = await fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'toggle_routine_activity', activityId }),
    });
    if (res.ok) {
      const data = await res.json();
      setRoutine(data.routine);
    }
  }, []);

  const addRoutineTask = useCallback(
    async (activity: {
      time: string;
      title: string;
      category: string;
      expectedAqi: number;
      recommendation: string;
    }) => {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'add_routine_activity', activity }),
      });
      if (res.ok) {
        const data = await res.json();
        setRoutine(data.routine);
      }
    },
    []
  );

  const regenerateRoutineForCity = useCallback(
    async (city?: string) => {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'regenerate_routine', city: city || activeCity }),
      });
      if (res.ok) {
        const data = await res.json();
        setRoutine(data.routine);
      }
    },
    [activeCity]
  );

  const saveRecommendation = useCallback(
    async (rec: {
      title: string;
      recommendationAction: string;
      howItHelps: string;
      measurableImpact: string;
      priority?: 'High' | 'Medium' | 'Low';
    }) => {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_recommendation',
          ...rec,
          city: activeCity,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setSavedRecommendations(data.all || []);
      }
    },
    [activeCity]
  );

  const logCommuteImpact = useCallback(
    async (payload: {
      distanceKm: number;
      baselineMode: string;
      alternativeMode: string;
      title?: string;
    }) => {
      const res = await fetch('/api/impact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'log_impact',
          ...payload,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setImpactLogs(data.impactLogs || []);
      }
    },
    []
  );

  const toggleCommunityJoin = useCallback(async (communityId: string) => {
    const res = await fetch('/api/impact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_community', communityId }),
    });
    if (res.ok) {
      const data = await res.json();
      setCommunities(data.communities || []);
    }
  }, []);

  const markAlertRead = useCallback(async (alertId: string) => {
    const res = await fetch('/api/impact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'mark_alert_read', alertId }),
    });
    if (res.ok) {
      const data = await res.json();
      setAlerts(data.alerts || []);
    }
  }, []);

  return (
    <AirCareContext.Provider
      value={{
        activeCity,
        setActiveCity,
        liveCoords,
        locatingUser,
        locationError,
        needsLocationPrompt,
        dismissLocationPrompt,
        detectLiveLocation,
        aqiScale,
        setAqiScale,
        snapshot,
        loadingSnapshot,
        refreshSnapshot,
        profile,
        routine,
        savedRecommendations,
        impactLogs,
        communities,
        alerts,
        isAuthenticated,
        currentRole,
        canAccessAdmin: currentRole === 'admin' || currentRole === 'demo_admin',
        canMutateAdmin: currentRole === 'admin',
        canEditProfile: currentRole === 'admin' || currentRole === 'user' || currentRole === 'moderator',
        canBroadcastAlerts: currentRole === 'admin' || currentRole === 'moderator',
        signInDemoUser,
        signOutUser,
        deleteSavedRecommendation,
        updateProfile,
        toggleRoutineTask,
        addRoutineTask,
        regenerateRoutineForCity,
        saveRecommendation,
        logCommuteImpact,
        toggleCommunityJoin,
        markAlertRead,
        notificationPermission,
        requestDesktopNotificationPermission,
        realtimePollingEnabled,
        setRealtimePollingEnabled,
        lastPolledAt,
        lastDesktopNotification,
        dismissLastDesktopNotification,
        triggerRealtimePm25Check,
      }}
    >
      {children}
    </AirCareContext.Provider>
  );
}

export function useAirCare() {
  const ctx = useContext(AirCareContext);
  if (!ctx) {
    throw new Error('useAirCare must be used within AirCareProvider');
  }
  return ctx;
}

