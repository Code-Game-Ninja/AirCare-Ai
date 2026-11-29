'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Circle,
  RefreshCw,
  Plus,
  Clock,
  CalendarCheck,
  MapPin,
  AlertTriangle,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useAirCare } from '@/components/layout/AirCareProvider';
import { PixelCard } from '@/components/ui/PixelAnimations';
import { SavedPlaceSchedule } from '@/types';

export default function DailyPlanPage() {
  const {
    routine,
    profile,
    snapshot,
    activeCity,
    toggleRoutineTask,
    addRoutineTask,
    regenerateRoutineForCity,
    updateProfile,
  } = useAirCare();

  const [newTime, setNewTime] = useState('04:00 PM');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('exercise');
  const [newRecommendation, setNewRecommendation] = useState('');
  const [regenerating, setRegenerating] = useState(false);
  const [placesDraft, setPlacesDraft] = useState<SavedPlaceSchedule[]>(() =>
    profile?.savedPlaces?.length
      ? profile.savedPlaces
      : [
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
  const [savingPlaces, setSavingPlaces] = useState(false);

  const handlePlaceChange = (
    index: number,
    field: 'city' | 'usualTime',
    value: string
  ) => {
    setPlacesDraft((prev) =>
      prev.map((p, i) => (i === index ? { ...p, [field]: value } : p))
    );
  };

  const handleSavePlacesAndAdapt = async () => {
    setSavingPlaces(true);
    try {
      await updateProfile({ savedPlaces: placesDraft });
      await regenerateRoutineForCity(activeCity);
    } finally {
      setSavingPlaces(false);
    }
  };

  const completedCount =
    routine?.activities.filter((a) => a.completed).length ?? 0;
  const totalCount = routine?.activities.length ?? 1;
  const progressPercent = Math.round((completedCount / totalCount) * 100);

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await addRoutineTask({
      time: newTime,
      title: newTitle.trim(),
      category: newCategory,
      expectedAqi: snapshot?.indianAqi.aqi ?? 220,
      recommendation:
        newRecommendation.trim() ||
        'Verify hourly PM2.5 curve before starting activity.',
    });
    setNewTitle('');
    setNewRecommendation('');
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    await regenerateRoutineForCity(activeCity);
    setRegenerating(false);
  };

  return (
    <AppShell
      title="Daily Routine"
      subtitle="Best outdoor, ventilation, and commute windows for today's AQI."
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
      {/* Top Summary Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        <PixelCard className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs text-slate-500 mb-2">
              <span>Schedule Date: {routine?.date}</span>
              <span aria-hidden="true"> · </span>
              <span>Airshed: {routine?.city || activeCity}</span>
              <span aria-hidden="true"> · </span>
              <span>Profile: {profile?.name} ({profile?.familySize} family members)</span>
            </div>
            <h2
              className="text-xl font-bold text-slate-900 mb-2"
              style={{ fontFamily: 'var(--font-display), sans-serif' }}
            >
              Diurnal Smog Adaptation Summary
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-4">
              {routine?.summary}
            </p>
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-3">
            {routine?.hasSuitableWindow === false && (
              <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  <strong>No suitable window today:</strong>{' '}
                  {routine?.bestWindowNote ||
                    'All verified forecast hours remain above AQI 150. Move aerobic activity indoors with True HEPA.'}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-6 text-xs">
                <div>
                  <span className="text-slate-500">Best Outdoor Window: </span>
                  <strong
                    className={`font-mono tabular-nums ${
                      routine?.hasSuitableWindow === false
                        ? 'text-amber-900'
                        : 'text-emerald-950'
                    }`}
                  >
                    {routine?.bestOutdoorWindow ||
                      (snapshot?.verification?.status === 'unavailable'
                        ? 'Unavailable'
                        : 'Evaluating hourly curve...')}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">Ventilation Window: </span>
                  <strong className="text-emerald-950 font-mono tabular-nums">
                    {routine?.bestVentilationWindow || 'Evaluating forecast...'}
                  </strong>
                </div>
              </div>
              {routine?.bestWindowNote && routine?.hasSuitableWindow !== false && (
                <div className="text-[11px] text-slate-600 w-full">
                  {routine.bestWindowNote}
                </div>
              )}

              <button
                type="button"
                onClick={handleRegenerate}
                disabled={regenerating}
                className="px-4 py-2 bg-emerald-900 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${regenerating ? 'animate-spin' : ''}`} />
                <span>Adapt Schedule to {activeCity} Forecast</span>
              </button>
            </div>
          </div>
        </PixelCard>

        {/* Streak & Completion Progress */}
        <PixelCard delay={0.05} className="lg:col-span-4 bg-emerald-50/40 border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-emerald-900 mb-1">
              Routine Consistency Tracker
            </div>
            <div className="flex items-baseline justify-between gap-2 my-2">
              <div
                className="text-4xl font-bold text-slate-900 tabular-nums"
                style={{ fontFamily: 'var(--font-mono), monospace' }}
              >
                {completedCount}/{totalCount}
              </div>
              <div className="text-right">
                <div className="text-sm font-bold text-emerald-950 tabular-nums">
                  {routine?.streakDays ?? 6}-Day Streak
                </div>
                <div className="text-xs text-slate-500">{progressPercent}% Completed Today</div>
              </div>
            </div>
            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden my-3">
              <div
                className="h-full bg-emerald-800 transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Completing timed ventilation and N95 commute precautions consistently reduces weekly
            cumulative particulate exposure by 55–75%.
          </p>
        </PixelCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Timeline List */}
        <div className="lg:col-span-8 space-y-4">
          {routine?.activities.map((item, idx) => (
            <PixelCard
              key={item.id}
              delay={idx * 0.04}
              className={`p-5 rounded-xl border transition-colors ${
                item.completed
                  ? 'bg-slate-50/80 border-slate-200'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start gap-4">
                <button
                  type="button"
                  onClick={() => toggleRoutineTask(item.id)}
                  aria-label={`Mark "${item.title}" as ${
                    item.completed ? 'incomplete' : 'complete'
                  }`}
                  className="mt-0.5 text-emerald-900 hover:text-emerald-700 shrink-0"
                >
                  {item.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-800" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-400" />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                    <div className="text-xs text-slate-500">
                      <span className="font-mono font-semibold text-emerald-950 tabular-nums">
                        {item.time}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span className="capitalize">{item.category}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">Projected AQI {item.expectedAqi}</span>
                    </div>
                    <span className="text-xs font-medium text-slate-500">
                      {item.completed ? 'Completed' : 'Pending'}
                    </span>
                  </div>

                  <h3
                    className={`text-base font-bold mb-1.5 ${
                      item.completed ? 'line-through text-slate-500' : 'text-slate-900'
                    }`}
                  >
                    {item.title}
                  </h3>

                  <p className="text-sm text-slate-700 leading-relaxed mb-3">
                    {item.recommendation}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
                    <div>
                      <span className="font-semibold text-slate-800">Why it matters: </span>
                      <span className="text-slate-600">{item.whyItMatters}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-emerald-950">Measurable impact: </span>
                      <span className="text-emerald-900">{item.measurableBenefit}</span>
                    </div>
                  </div>
                </div>
              </div>
            </PixelCard>
          ))}
        </div>

        {/* Right Column: Saved Places & Custom Schedule */}
        <div className="lg:col-span-4 space-y-6">
          <PixelCard className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center gap-2 mb-1">
              <MapPin className="w-4 h-4 text-emerald-800" />
              <h2
                className="text-base font-bold text-slate-900"
                style={{ fontFamily: 'var(--font-display), sans-serif' }}
              >
                Saved Places Schedule
              </h2>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Configure Home, School, and Work timing so forecast adaptation protects real transition hours.
            </p>
            <div className="space-y-3 text-xs">
              {placesDraft.map((place, idx) => (
                <div
                  key={place.id}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2"
                >
                  <div className="font-semibold text-slate-900">{place.label}</div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-0.5">
                        City / Hub
                      </label>
                      <input
                        type="text"
                        value={place.city}
                        onChange={(e) => handlePlaceChange(idx, 'city', e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-0.5">
                        Usual Window
                      </label>
                      <input
                        type="text"
                        value={place.usualTime}
                        onChange={(e) => handlePlaceChange(idx, 'usualTime', e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded text-slate-900 font-mono"
                      />
                    </div>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={handleSavePlacesAndAdapt}
                disabled={savingPlaces}
                className="w-full py-2.5 px-4 bg-slate-950 hover:bg-slate-800 text-white font-semibold rounded-lg transition-colors"
              >
                {savingPlaces ? 'Adapting Forecast Schedule...' : 'Save Places & Adapt Plan'}
              </button>
            </div>
          </PixelCard>

          <PixelCard className="bg-white border border-slate-200 rounded-xl p-6 sticky top-24">
            <h2
              className="text-base font-bold text-slate-900 mb-1"
              style={{ fontFamily: 'var(--font-display), sans-serif' }}
            >
              Add Custom Activity to Routine
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Schedule a school run, evening walk, or room airing slot to track consistency.
            </p>

            <form onSubmit={handleAddActivity} className="space-y-4 text-xs">
              <div>
                <label htmlFor="routine-time" className="block font-medium text-slate-700 mb-1">
                  Time Slot
                </label>
                <input
                  id="routine-time"
                  type="text"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="routine-title" className="block font-medium text-slate-700 mb-1">
                  Activity Title
                </label>
                <input
                  id="routine-title"
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Children Park Play or Bedroom HEPA Pre-Clean"
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="routine-cat" className="block font-medium text-slate-700 mb-1">
                  Category
                </label>
                <select
                  id="routine-cat"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                >
                  <option value="exercise">Outdoor / Indoor Exercise</option>
                  <option value="commute">Commute Protection</option>
                  <option value="ventilation">Room Ventilation</option>
                  <option value="family">Children & Older Adults</option>
                  <option value="indoor">Indoor Filtration</option>
                </select>
              </div>

              <div>
                <label htmlFor="routine-rec" className="block font-medium text-slate-700 mb-1">
                  Precaution Note
                </label>
                <textarea
                  id="routine-rec"
                  rows={3}
                  value={newRecommendation}
                  onChange={(e) => setNewRecommendation(e.target.value)}
                  placeholder="e.g. Check if PM2.5 is below 90 µg/m³ before heading to the park."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-emerald-900 hover:bg-emerald-800 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add to Today’s Schedule</span>
              </button>
            </form>
          </PixelCard>
        </div>
      </div>
      </motion.div>
    </AppShell>
  );
}
