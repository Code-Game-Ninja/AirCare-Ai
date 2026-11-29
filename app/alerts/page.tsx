'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import Link from 'next/link';
import {
  Bell,
  BellRing,
  CheckCircle2,
  Sliders,
  Radio,
  ShieldAlert,
  Clock,
  MapPin,
  Send,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useAirCare } from '@/components/layout/AirCareProvider';
import { PixelCard, PixelSection } from '@/components/ui/PixelAnimations';
import { isWithinQuietHours } from '@/lib/calculations/aqi';
import { SavedPlaceSchedule } from '@/types';

export default function AlertsPage() {
  const {
    alerts,
    markAlertRead,
    profile,
    updateProfile,
    snapshot,
    activeCity,
    notificationPermission,
    requestDesktopNotificationPermission,
    realtimePollingEnabled,
    setRealtimePollingEnabled,
    lastPolledAt,
    lastDesktopNotification,
    triggerRealtimePm25Check,
  } = useAirCare();

  const [quietHoursStart, setQuietHoursStart] = useState(
    profile?.notificationPrefs.quietHoursStart ?? '22:00'
  );
  const [quietHoursEnd, setQuietHoursEnd] = useState(
    profile?.notificationPrefs.quietHoursEnd ?? '07:00'
  );
  const [backgroundPushOptIn, setBackgroundPushOptIn] = useState(
    profile?.notificationPrefs.backgroundPushOptIn ?? false
  );
  const [swRegistrationNote, setSwRegistrationNote] = useState<string | null>(null);
  const [placeThresholds, setPlaceThresholds] = useState<SavedPlaceSchedule[]>(
    () =>
      profile?.savedPlaces ?? [
        {
          id: 'place-home',
          label: 'Home',
          city: activeCity,
          usualTime: '07:00 AM',
          thresholdPm25: 90,
        },
        {
          id: 'place-school',
          label: 'School',
          city: activeCity,
          usualTime: '08:00 AM',
          thresholdPm25: 75,
        },
        {
          id: 'place-work',
          label: 'Work',
          city: activeCity,
          usualTime: '09:30 AM',
          thresholdPm25: 90,
        },
      ]
  );

  const verificationStatus = snapshot?.verification?.status ?? 'unavailable';
  const canSendLiveAlerts = snapshot?.verification?.canTriggerLiveAlerts ?? false;
  const inQuietHoursNow = isWithinQuietHours(quietHoursStart, quietHoursEnd, new Date());

  const handleEnableBackgroundSw = async () => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      setSwRegistrationNote('Service Worker push is unsupported in this browser.');
      return;
    }
    try {
      await navigator.serviceWorker.register('/sw.js');
      if (notificationPermission !== 'granted') {
        await requestDesktopNotificationPermission();
      }
      setBackgroundPushOptIn(true);
      await updateProfile({
        notificationPrefs: {
          ...(profile?.notificationPrefs ?? {
            severeSmogAlerts: true,
            forecastDeterioration: true,
            routineReminders: true,
            communityChallenges: true,
            thresholdAqi: 200,
            thresholdPm25: 90,
            desktopNotificationsEnabled: true,
            pollingIntervalSeconds: 30,
          }),
          backgroundPushOptIn: true,
          desktopNotificationsEnabled: true,
        },
      });
      setSwRegistrationNote('Service Worker (/sw.js) registered for background delivery.');
    } catch {
      setSwRegistrationNote('Could not register Service Worker in this environment.');
    }
  };

  const [thresholdPm25Override, setThresholdPm25] = useState<number | null>(null);
  const [thresholdAqiOverride, setThresholdAqi] = useState<number | null>(null);
  const [desktopNotificationsOverride, setDesktopNotificationsEnabled] = useState<boolean | null>(
    null
  );
  const [pollingIntervalOverride, setPollingIntervalSeconds] = useState<number | null>(null);
  const [severeSmogOverride, setSevereSmog] = useState<boolean | null>(null);
  const [forecastDeteriorationOverride, setForecastDeterioration] = useState<boolean | null>(null);
  const [routineRemindersOverride, setRoutineReminders] = useState<boolean | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);
  const [testingPush, setTestingPush] = useState(false);

  const thresholdPm25 =
    thresholdPm25Override ?? profile?.notificationPrefs.thresholdPm25 ?? 90;
  const thresholdAqi =
    thresholdAqiOverride ?? profile?.notificationPrefs.thresholdAqi ?? 200;
  const desktopNotificationsEnabled =
    desktopNotificationsOverride ??
    profile?.notificationPrefs.desktopNotificationsEnabled ??
    true;
  const pollingIntervalSeconds =
    pollingIntervalOverride ??
    profile?.notificationPrefs.pollingIntervalSeconds ??
    30;
  const severeSmog =
    severeSmogOverride ?? profile?.notificationPrefs.severeSmogAlerts ?? true;
  const forecastDeterioration =
    forecastDeteriorationOverride ??
    profile?.notificationPrefs.forecastDeterioration ??
    true;
  const routineReminders =
    routineRemindersOverride ?? profile?.notificationPrefs.routineReminders ?? true;

  const currentPm25 = snapshot?.pollutants.pm25 ?? null;
  const isCurrentlyBreached =
    currentPm25 !== null && currentPm25 > thresholdPm25;

  const handleSaveAlertPrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      notificationPrefs: {
        severeSmogAlerts: severeSmog,
        forecastDeterioration,
        routineReminders,
        communityChallenges: true,
        thresholdAqi,
        thresholdPm25,
        desktopNotificationsEnabled,
        pollingIntervalSeconds,
        quietHoursStart,
        quietHoursEnd,
        backgroundPushOptIn,
      },
      savedPlaces: placeThresholds,
    });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  const handleTestRealtimeCheck = async () => {
    setTestingPush(true);
    try {
      await triggerRealtimePm25Check(true);
    } finally {
      setTestingPush(false);
    }
  };

  return (
    <AppShell
      title="Smog Alerts"
      subtitle="Live PM2.5 threshold monitoring and desktop push alerts."
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="space-y-6"
      >
        {/* Top Real-Time Telemetry & Browser Desktop Notification Engine Status */}
        <PixelSection>
          <PixelCard className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-slate-500">
                  <Radio
                    className={`w-3.5 h-3.5 ${
                      realtimePollingEnabled
                        ? 'text-emerald-600 animate-pulse'
                        : 'text-slate-400'
                    }`}
                  />
                  <span>
                    Real-Time PM2.5 Telemetry Monitor ·{' '}
                    {realtimePollingEnabled
                      ? `Polling Every ${pollingIntervalSeconds}s`
                      : 'Polling Paused'}
                  </span>
                  {lastPolledAt && (
                    <span className="text-slate-400">
                      · Last Sync{' '}
                      {new Date(lastPolledAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                  )}
                </div>
                <h2
                  className="text-lg font-semibold text-slate-950"
                  style={{ fontFamily: 'var(--font-display), sans-serif' }}
                >
                  {snapshot?.location.city || activeCity} Local PM2.5:{' '}
                  <span
                    className={`font-mono tabular-nums ${
                      isCurrentlyBreached ? 'text-rose-700' : 'text-emerald-800'
                    }`}
                  >
                    {currentPm25 !== null ? `${currentPm25} µg/m³` : 'Syncing...'}
                  </span>{' '}
                  <span className="text-sm font-normal text-slate-500">
                    (Configured Desktop Push Threshold: {thresholdPm25} µg/m³)
                  </span>
                </h2>
                <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-semibold ${
                      canSendLiveAlerts
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-amber-100 text-amber-950'
                    }`}
                  >
                    {canSendLiveAlerts
                      ? `Verified Live Alerts (${verificationStatus})`
                      : `Auto-Alerts Paused (${verificationStatus} telemetry)`}
                  </span>
                  {inQuietHoursNow && (
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-mono">
                      Quiet Hours Active ({quietHoursStart}–{quietHoursEnd})
                    </span>
                  )}
                  {swRegistrationNote && (
                    <span className="text-emerald-800 font-medium">{swRegistrationNote}</span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {notificationPermission !== 'granted' &&
                  notificationPermission !== 'unsupported' && (
                    <button
                      type="button"
                      onClick={() => void requestDesktopNotificationPermission()}
                      className="px-4 py-2 text-xs font-semibold rounded-full bg-slate-950 hover:bg-slate-800 text-white transition-colors flex items-center gap-1.5"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span>
                        {notificationPermission === 'denied'
                          ? 'Browser Permission Blocked'
                          : 'Authorize Browser Desktop Notifications'}
                      </span>
                    </button>
                  )}

                <button
                  type="button"
                  onClick={() => void handleTestRealtimeCheck()}
                  disabled={testingPush}
                  className="px-4 py-2 text-xs font-semibold rounded-full bg-emerald-900 hover:bg-emerald-800 text-white transition-colors flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {testingPush
                      ? 'Testing Delivery...'
                      : 'Test Delivery Now'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleEnableBackgroundSw()}
                  className="px-3.5 py-2 text-xs font-semibold rounded-full bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 transition-colors"
                >
                  {backgroundPushOptIn ? 'Background SW Active' : 'Enable Background Push (SW)'}
                </button>

                <button
                  type="button"
                  onClick={() => setRealtimePollingEnabled(!realtimePollingEnabled)}
                  className="px-3.5 py-2 text-xs font-medium rounded-full bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 transition-colors"
                >
                  {realtimePollingEnabled ? 'Pause Live Polling' : 'Resume Live Polling'}
                </button>
              </div>
            </div>

            {lastDesktopNotification && (
              <div className="mt-4 p-4 rounded-2xl bg-rose-50/85 border border-rose-200/90 flex flex-wrap items-start justify-between gap-3 text-xs">
                <div className="flex items-start gap-2.5 max-w-3xl">
                  <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-rose-950">
                      Latest Real-Time Threshold Dispatch: {lastDesktopNotification.title}
                    </div>
                    <p className="text-rose-900/90 mt-0.5 leading-relaxed">
                      {lastDesktopNotification.message}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full font-mono text-[11px] bg-white/90 text-rose-900 border border-rose-200">
                  {lastDesktopNotification.deliveredViaBrowserApi
                    ? 'OS Desktop Notification Sent'
                    : 'Live Workspace Push Active'}
                </span>
              </div>
            )}
          </PixelCard>
        </PixelSection>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left 8 Cols: Active Alerts Feed */}
          <PixelSection className="lg:col-span-8 space-y-4" delay={0.05}>
            {alerts.map((alert) => (
              <PixelCard
                key={alert.id}
                className={`p-5 transition-colors ${
                  alert.read ? 'opacity-80' : 'border-slate-300'
                }`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-slate-500 mb-1.5">
                  <div>
                    <span className="font-semibold text-slate-800 capitalize">
                      {alert.severity} Advisory
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{alert.city}</span>
                    {alert.pm25Value !== undefined && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono tabular-nums text-rose-800 font-semibold">
                          PM2.5 {alert.pm25Value} µg/m³
                        </span>
                      </>
                    )}
                    {alert.aqiValue && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono tabular-nums">CPCB AQI {alert.aqiValue}</span>
                      </>
                    )}
                  </div>
                  <span className="tabular-nums">
                    {new Date(alert.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 mb-1.5">{alert.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-3">{alert.message}</p>

                {(alert.source || alert.observedAt || alert.recommendedAction) && (
                  <div className="mb-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-[11px] text-slate-700 space-y-1">
                    <div className="flex flex-wrap gap-3 font-mono text-slate-500">
                      {alert.source && <span>Source: {alert.source}</span>}
                      {alert.observedAt && (
                        <span>
                          Observed: {new Date(alert.observedAt).toLocaleString()}
                        </span>
                      )}
                      {alert.verificationStatus && (
                        <span className="uppercase">{alert.verificationStatus}</span>
                      )}
                    </div>
                    {alert.recommendedAction && (
                      <div className="font-medium text-emerald-950">
                        Recommended Action: {alert.recommendedAction}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200/60 text-xs">
                  {alert.actionHref ? (
                    <Link
                      href={alert.actionHref}
                      className="font-semibold text-emerald-900 hover:underline"
                    >
                      {alert.actionLabel || 'Inspect Telemetry'} →
                    </Link>
                  ) : (
                    <span />
                  )}

                  {!alert.read ? (
                    <button
                      type="button"
                      onClick={() => markAlertRead(alert.id)}
                      className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium rounded-full transition-colors"
                    >
                      Mark as Acknowledged
                    </button>
                  ) : (
                    <span className="text-slate-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Acknowledged</span>
                    </span>
                  )}
                </div>
              </PixelCard>
            ))}
          </PixelSection>

          {/* Right 4 Cols: Alert Preferences Configurator */}
          <PixelSection className="lg:col-span-4" delay={0.1}>
            <PixelCard className="p-6">
              <div className="flex items-center gap-2 font-bold text-base text-slate-900 mb-1">
                <Sliders className="w-4 h-4 text-emerald-800" />
                <span>Real-Time Push Thresholds</span>
              </div>
              <p className="text-xs text-slate-500 mb-5">
                Configure exact local PM2.5 (µg/m³) and CPCB AQI thresholds for browser-native
                desktop notifications.
              </p>

              <form onSubmit={handleSaveAlertPrefs} className="space-y-4 text-xs">
                <div>
                  <label
                    htmlFor="threshold-pm25"
                    className="block font-semibold text-slate-700 mb-1.5"
                  >
                    Desktop Push PM2.5 Threshold:{' '}
                    <span className="font-mono text-emerald-900">{thresholdPm25} µg/m³</span>
                  </label>
                  <input
                    id="threshold-pm25"
                    type="range"
                    min={15}
                    max={250}
                    step={5}
                    value={thresholdPm25}
                    onChange={(e) => setThresholdPm25(Number(e.target.value))}
                    className="w-full accent-emerald-900"
                  />
                  <div className="flex justify-between text-slate-400 mt-1 font-mono text-[11px]">
                    <span>15 (WHO)</span>
                    <span>60 (CPCB)</span>
                    <span>90 (Poor)</span>
                    <span>250</span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="threshold-aqi"
                    className="block font-semibold text-slate-700 mb-1.5"
                  >
                    Trigger Smog Warning Above CPCB AQI:{' '}
                    <span className="font-mono text-emerald-900">{thresholdAqi}</span>
                  </label>
                  <input
                    id="threshold-aqi"
                    type="range"
                    min={100}
                    max={400}
                    step={25}
                    value={thresholdAqi}
                    onChange={(e) => setThresholdAqi(Number(e.target.value))}
                    className="w-full accent-emerald-900"
                  />
                  <div className="flex justify-between text-slate-400 mt-1 font-mono text-[11px]">
                    <span>100</span>
                    <span>200 (Poor)</span>
                    <span>300 (Very Poor)</span>
                    <span>400</span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="polling-interval"
                    className="block font-semibold text-slate-700 mb-1.5"
                  >
                    Real-Time Polling Cadence
                  </label>
                  <select
                    id="polling-interval"
                    value={pollingIntervalSeconds}
                    onChange={(e) => setPollingIntervalSeconds(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 font-medium"
                  >
                    <option value={15}>Every 15 seconds (High-Frequency Telemetry)</option>
                    <option value={30}>Every 30 seconds (Balanced Real-Time)</option>
                    <option value={60}>Every 60 seconds (Battery Saver)</option>
                  </select>
                </div>

                {/* Quiet Hours */}
                <div className="pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-800 mb-2">
                    <Clock className="w-3.5 h-3.5 text-emerald-800" />
                    <span>Quiet Hours (Auto-Notifications Suppressed)</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="quiet-start" className="block text-[11px] text-slate-500 mb-0.5">
                        Start (24h)
                      </label>
                      <input
                        id="quiet-start"
                        type="time"
                        value={quietHoursStart}
                        onChange={(e) => setQuietHoursStart(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-900 font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="quiet-end" className="block text-[11px] text-slate-500 mb-0.5">
                        End (24h)
                      </label>
                      <input
                        id="quiet-end"
                        type="time"
                        value={quietHoursEnd}
                        onChange={(e) => setQuietHoursEnd(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-900 font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Saved Places PM2.5 Thresholds */}
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                    <MapPin className="w-3.5 h-3.5 text-emerald-800" />
                    <span>Saved Places Alert Thresholds</span>
                  </div>
                  {placeThresholds.map((pl, idx) => (
                    <div
                      key={pl.id}
                      className="flex items-center justify-between gap-2 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200/70"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">
                          {pl.label} ({pl.city})
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">{pl.usualTime}</div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <input
                          type="number"
                          min={15}
                          max={300}
                          step={5}
                          aria-label={`${pl.label} PM2.5 threshold`}
                          value={pl.thresholdPm25 ?? 90}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setPlaceThresholds((prev) =>
                              prev.map((p, i) =>
                                i === idx ? { ...p, thresholdPm25: val } : p
                              )
                            );
                          }}
                          className="w-16 px-2 py-1 rounded border border-slate-200 bg-white font-mono text-right text-slate-900"
                        />
                        <span className="text-[11px] text-slate-500">µg/m³</span>
                      </div>
                    </div>
                  ))}
                </div>

                <label className="flex items-start gap-2.5 pt-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={desktopNotificationsEnabled}
                    onChange={(e) => setDesktopNotificationsEnabled(e.target.checked)}
                    className="mt-0.5 accent-emerald-900"
                  />
                  <div>
                    <div className="font-semibold text-slate-900">
                      Browser-Native Desktop Notifications
                    </div>
                    <div className="text-slate-500">
                      Push OS desktop alerts via the Web Notifications API when local PM2.5 exceeds{' '}
                      {thresholdPm25} µg/m³
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={severeSmog}
                    onChange={(e) => setSevereSmog(e.target.checked)}
                    className="mt-0.5 accent-emerald-900"
                  />
                  <div>
                    <div className="font-semibold text-slate-900">Severe Winter Smog Episodes</div>
                    <div className="text-slate-500">
                      Alert when overnight thermal inversion traps PM2.5 above safe limits
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={forecastDeterioration}
                    onChange={(e) => setForecastDeterioration(e.target.checked)}
                    className="mt-0.5 accent-emerald-900"
                  />
                  <div>
                    <div className="font-semibold text-slate-900">
                      Afternoon Ventilation Windows
                    </div>
                    <div className="text-slate-500">
                      Notify when diurnal solar mixing lowers outdoor AQI by &gt;30%
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={routineReminders}
                    onChange={(e) => setRoutineReminders(e.target.checked)}
                    className="mt-0.5 accent-emerald-900"
                  />
                  <div>
                    <div className="font-semibold text-slate-900">
                      Saved Routine &amp; HEPA Maintenance Reminders
                    </div>
                    <div className="text-slate-500">
                      10-day pre-filter vacuuming and school transit N95 reminders
                    </div>
                  </div>
                </label>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 bg-emerald-900 hover:bg-emerald-800 text-white font-semibold rounded-full transition-colors mt-2"
                >
                  Save Alert Preferences
                </button>

                {savedBanner && (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-center font-medium">
                    Alert preferences and PM2.5 push threshold updated.
                  </div>
                )}
              </form>
            </PixelCard>
          </PixelSection>
        </div>
      </motion.div>
    </AppShell>
  );
}

