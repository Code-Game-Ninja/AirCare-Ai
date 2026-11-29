'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Users, Home, Car, Shield } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useAirCare } from '@/components/layout/AirCareProvider';
import { FamilyMemberGroup, UserLifestyleProfile } from '@/types';

export default function ProfilePage() {
  const { profile, updateProfile, canEditProfile, currentRole } = useAirCare();

  const [edits, setEdits] = useState<Partial<UserLifestyleProfile>>({});
  const [savedNotice, setSavedNotice] = useState(false);

  const name = edits.name ?? profile?.name ?? 'Arjun Mehta';
  const city = edits.city ?? profile?.city ?? 'New Delhi';
  const familySize = edits.familySize ?? profile?.familySize ?? 4;
  const homeType = edits.homeType ?? profile?.homeType ?? 'apartment';
  const roomAreaSqFt = edits.roomAreaSqFt ?? profile?.roomAreaSqFt ?? 260;
  const commuteMethod = edits.commuteMethod ?? profile?.commuteMethod ?? 'car_petrol';
  const dailyCommuteKm = edits.dailyCommuteKm ?? profile?.dailyCommuteKm ?? 14;
  const workSchedule = edits.workSchedule ?? profile?.workSchedule ?? '09:00 AM – 06:00 PM';
  const outdoorExerciseHabit =
    edits.outdoorExerciseHabit ?? profile?.outdoorExerciseHabit ?? 'morning';
  const budgetTier = edits.budgetTier ?? profile?.budgetTier ?? 'medium';
  const householdNotes = edits.householdNotes ?? profile?.householdNotes ?? '';
  const familyMembers = edits.familyMembers ?? profile?.familyMembers ?? [];

  const setName = (v: string) => setEdits((p) => ({ ...p, name: v }));
  const setCity = (v: string) => setEdits((p) => ({ ...p, city: v }));
  const setFamilySize = (v: number) => setEdits((p) => ({ ...p, familySize: v }));
  const setHomeType = (v: UserLifestyleProfile['homeType']) =>
    setEdits((p) => ({ ...p, homeType: v }));
  const setRoomAreaSqFt = (v: number) => setEdits((p) => ({ ...p, roomAreaSqFt: v }));
  const setCommuteMethod = (v: UserLifestyleProfile['commuteMethod']) =>
    setEdits((p) => ({ ...p, commuteMethod: v }));
  const setDailyCommuteKm = (v: number) => setEdits((p) => ({ ...p, dailyCommuteKm: v }));
  const setWorkSchedule = (v: string) => setEdits((p) => ({ ...p, workSchedule: v }));
  const setOutdoorExerciseHabit = (v: UserLifestyleProfile['outdoorExerciseHabit']) =>
    setEdits((p) => ({ ...p, outdoorExerciseHabit: v }));
  const setBudgetTier = (v: UserLifestyleProfile['budgetTier']) =>
    setEdits((p) => ({ ...p, budgetTier: v }));
  const setHouseholdNotes = (v: string) => setEdits((p) => ({ ...p, householdNotes: v }));
  const setFamilyMembers = (
    updater: (prev: FamilyMemberGroup[]) => FamilyMemberGroup[]
  ) => setEdits((p) => ({ ...p, familyMembers: updater(familyMembers) }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditProfile) return;
    await updateProfile({
      name,
      city,
      familySize,
      homeType,
      roomAreaSqFt,
      commuteMethod,
      dailyCommuteKm,
      workSchedule,
      outdoorExerciseHabit,
      budgetTier,
      householdNotes,
      familyMembers,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3500);
  };

  const updateFamilyGroupCount = (
    category: FamilyMemberGroup['category'],
    count: number
  ) => {
    setFamilyMembers((prev) =>
      prev.map((m) => (m.category === category ? { ...m, count: Math.max(0, count) } : m))
    );
  };

  return (
    <AppShell
      title="Personalized Lifestyle & Family Protection Profile"
      subtitle="Customize how AirCare AI adapts daily routines, HEPA CADR sizing, and commuting recommendations for your household—without storing sensitive medical records."
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Personal, Home & Commute Parameters */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div>
            <h2
              className="text-base font-bold text-slate-900 mb-1"
              style={{ fontFamily: 'var(--font-display), sans-serif' }}
            >
              1. Location, Home Architecture & Filtration Context
            </h2>
            <p className="text-xs text-slate-500">
              Used by the AI assistant to calculate room air volume and query local airshed APIs.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label htmlFor="prof-name" className="block font-semibold text-slate-700 mb-1">
                Full Name or Household Alias
              </label>
              <input
                id="prof-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="prof-city" className="block font-semibold text-slate-700 mb-1">
                Primary City / Airshed
              </label>
              <input
                id="prof-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="prof-home" className="block font-semibold text-slate-700 mb-1">
                Home Type
              </label>
              <select
                id="prof-home"
                value={homeType}
                onChange={(e) =>
                  setHomeType(e.target.value as UserLifestyleProfile['homeType'])
                }
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              >
                <option value="apartment">Multi-Story Apartment / Flat</option>
                <option value="independent_house">Independent House / Ground Floor</option>
                <option value="shared_housing">Student Hostel / Shared Housing</option>
              </select>
            </div>

            <div>
              <label htmlFor="prof-area" className="block font-semibold text-slate-700 mb-1">
                Primary Living / Bedroom Area (sq ft)
              </label>
              <input
                id="prof-area"
                type="number"
                min={60}
                max={1200}
                value={roomAreaSqFt}
                onChange={(e) => setRoomAreaSqFt(Number(e.target.value))}
                className="w-full px-3 py-2 font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <h2
              className="text-base font-bold text-slate-900 mb-1"
              style={{ fontFamily: 'var(--font-display), sans-serif' }}
            >
              2. Daily Commute, Exercise & Budget Preferences
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Powers automatic carbon emission comparisons and diurnal workout rescheduling.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label htmlFor="prof-commute" className="block font-semibold text-slate-700 mb-1">
                  Typical Daily Commute Method
                </label>
                <select
                  id="prof-commute"
                  value={commuteMethod}
                  onChange={(e) =>
                    setCommuteMethod(
                      e.target.value as UserLifestyleProfile['commuteMethod']
                    )
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                >
                  <option value="car_petrol">Single-Occupancy Petrol Car</option>
                  <option value="car_diesel">Single-Occupancy Diesel Car</option>
                  <option value="car_ev">Electric Vehicle (EV)</option>
                  <option value="metro">Metro / Suburban Rail</option>
                  <option value="bus">City Bus</option>
                  <option value="carpool">Shared Carpool</option>
                  <option value="two_wheeler">Motorized Two-Wheeler</option>
                  <option value="cycling">Active Cycling</option>
                  <option value="walking">Active Walking</option>
                </select>
              </div>

              <div>
                <label htmlFor="prof-dist" className="block font-semibold text-slate-700 mb-1">
                  Daily Travel Distance (km)
                </label>
                <input
                  id="prof-dist"
                  type="number"
                  min={1}
                  max={150}
                  value={dailyCommuteKm}
                  onChange={(e) => setDailyCommuteKm(Number(e.target.value))}
                  className="w-full px-3 py-2 font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="prof-sched" className="block font-semibold text-slate-700 mb-1">
                  Work or Study Schedule
                </label>
                <input
                  id="prof-sched"
                  type="text"
                  value={workSchedule}
                  onChange={(e) => setWorkSchedule(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="prof-ex" className="block font-semibold text-slate-700 mb-1">
                  Preferred Exercise Timing
                </label>
                <select
                  id="prof-ex"
                  value={outdoorExerciseHabit}
                  onChange={(e) =>
                    setOutdoorExerciseHabit(
                      e.target.value as UserLifestyleProfile['outdoorExerciseHabit']
                    )
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                >
                  <option value="morning">Early Morning (06:00 AM – 08:30 AM)</option>
                  <option value="evening">Evening (05:30 PM – 08:00 PM)</option>
                  <option value="flexible">Flexible / Midday Window</option>
                  <option value="indoor_only">Indoor Gym / Home Workout Only</option>
                </select>
              </div>

              <div>
                <label htmlFor="prof-budget" className="block font-semibold text-slate-700 mb-1">
                  Indoor Air Solution Budget Tier
                </label>
                <select
                  id="prof-budget"
                  value={budgetTier}
                  onChange={(e) =>
                    setBudgetTier(e.target.value as UserLifestyleProfile['budgetTier'])
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                >
                  <option value="low">Low-Cost Practical (Weatherstripping & DIY)</option>
                  <option value="medium">Medium-Cost (Room True HEPA H13 Purifier)</option>
                  <option value="advanced">Advanced (Whole-Home Positive Pressure / ERV)</option>
                </select>
              </div>

              <div>
                <label htmlFor="prof-famsize" className="block font-semibold text-slate-700 mb-1">
                  Total Household Size
                </label>
                <input
                  id="prof-famsize"
                  type="number"
                  min={1}
                  max={20}
                  value={familySize}
                  onChange={(e) => setFamilySize(Number(e.target.value))}
                  className="w-full px-3 py-2 font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Family Member Groups & Save Action */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2
              className="text-base font-bold text-slate-900 mb-1"
              style={{ fontFamily: 'var(--font-display), sans-serif' }}
            >
              3. Household Member Categories (Optional)
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Enables age-appropriate smog precautions (such as school bus transit masks or
              rescheduling senior morning walks) without collecting clinical diagnoses.
            </p>

            <div className="space-y-4 text-xs">
              {familyMembers.map((group) => (
                <div
                  key={group.category}
                  className="p-4 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-bold text-slate-900 capitalize">
                      {group.category.replace('_', ' ')}
                    </span>
                    <div className="flex items-center gap-2">
                      <label htmlFor={`cnt-${group.category}`} className="text-slate-500">
                        Count:
                      </label>
                      <input
                        id={`cnt-${group.category}`}
                        type="number"
                        min={0}
                        max={10}
                        value={group.count}
                        onChange={(e) =>
                          updateFamilyGroupCount(group.category, Number(e.target.value))
                        }
                        className="w-16 px-2 py-1 font-mono bg-white border border-slate-200 rounded text-slate-900"
                      />
                    </div>
                  </div>
                  <div className="text-slate-600">{group.outdoorSchedule}</div>
                </div>
              ))}
            </div>

            <div className="mt-4 text-xs">
              <label htmlFor="prof-notes" className="block font-semibold text-slate-700 mb-1">
                Optional Household Precaution Context
              </label>
              <textarea
                id="prof-notes"
                rows={3}
                value={householdNotes}
                onChange={(e) => setHouseholdNotes(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={!canEditProfile}
              title={!canEditProfile ? `${currentRole} role has view-only profile access` : 'Save profile'}
              className="w-full mt-5 py-3 px-4 bg-emerald-900 hover:bg-emerald-800 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              {canEditProfile
                ? 'Save Lifestyle & Family Profile'
                : `View Only (${currentRole.replace('_', ' ')} cannot edit profile)`}
            </button>

            {savedNotice && (
              <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 text-emerald-950 rounded-lg text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" />
                <span>
                  Profile updated! Your AI Assistant, Daily Routine, and Indoor CADR calculations
                  are now synced.
                </span>
              </div>
            )}

            <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={async () => {
                  const res = await fetch('/api/auth', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'export_account' }),
                  });
                  if (!res.ok) return;
                  const blob = await res.blob();
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `aircare-account-export-${new Date().toISOString().split('T')[0]}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 font-semibold cursor-pointer"
              >
                Export Account JSON
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (
                    !window.confirm(
                      'Delete this signed-in account and clear its isolated profile? Demo presets cannot be deleted.'
                    )
                  ) {
                    return;
                  }
                  const res = await fetch('/api/auth', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'delete_account' }),
                  });
                  if (res.ok) {
                    window.location.href = '/login';
                  }
                }}
                className="px-3.5 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-900 border border-rose-200 font-semibold cursor-pointer"
              >
                Delete Account Data
              </button>
            </div>
          </div>
        </div>
      </form>
      </motion.div>
    </AppShell>
  );
}
