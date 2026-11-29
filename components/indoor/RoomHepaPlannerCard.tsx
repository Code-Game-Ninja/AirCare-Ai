'use client';

import React, { useState } from 'react';
import { ShieldCheck, Plus, Trash2, Calendar, Info } from 'lucide-react';
import { useAirCare } from '@/components/layout/AirCareProvider';
import { calculateRoomHepaRequirements } from '@/lib/calculations/emissions';
import { SavedIndoorRoomPlan } from '@/types';

export function RoomHepaPlannerCard({
  outdoorPm25,
  currentAreaSqFt,
  currentCeilingFt,
}: {
  outdoorPm25: number;
  currentAreaSqFt: number;
  currentCeilingFt: number;
}) {
  const { profile, updateProfile } = useAirCare();
  const [roomName, setRoomName] = useState('Primary Bedroom');
  const [filterDays, setFilterDays] = useState(90);
  const [saving, setSaving] = useState(false);

  const savedRooms: SavedIndoorRoomPlan[] = profile?.indoorRooms ?? [];

  const handleSaveCurrentRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomName.trim()) return;
    setSaving(true);
    try {
      const calc = calculateRoomHepaRequirements({
        areaSqFt: currentAreaSqFt,
        ceilingHeightFt: currentCeilingFt,
        outdoorPm25,
      });
      const dueDate = new Date(Date.now() + filterDays * 86_400_000)
        .toISOString()
        .split('T')[0];

      const nextRoom: SavedIndoorRoomPlan = {
        id: `room-${Date.now()}`,
        roomName: roomName.trim(),
        areaSqFt: currentAreaSqFt,
        ceilingHeightFt: currentCeilingFt,
        targetAch: calc.targetAch,
        requiredCadrM3h: calc.requiredCadrM3h,
        filterReminderDate: dueDate,
      };
      await updateProfile({
        indoorRooms: [nextRoom, ...savedRooms].slice(0, 8),
      });
      setRoomName('');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveRoom = async (id: string) => {
    await updateProfile({
      indoorRooms: savedRooms.filter((r) => r.id !== id),
    });
  };

  return (
    <div className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2
            className="text-lg sm:text-xl font-normal text-slate-950"
            style={{ fontFamily: 'var(--font-display), sans-serif' }}
          >
            Room-by-Room Saved HEPA Plan &amp; Maintenance
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Save CADR sizing from the calculator above across bedrooms, study rooms, and nurseries.
          </p>
        </div>

        <form onSubmit={handleSaveCurrentRoom} className="flex flex-wrap items-center gap-2 text-xs">
          <input
            type="text"
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
            placeholder="Room name (e.g. Kids Room)"
            aria-label="Room name"
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
          />
          <select
            value={filterDays}
            onChange={(e) => setFilterDays(Number(e.target.value))}
            aria-label="Filter replacement reminder interval"
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
          >
            <option value={30}>Pre-filter check (30d)</option>
            <option value={90}>HEPA service (90d)</option>
            <option value={180}>Full cartridge (180d)</option>
          </select>
          <button
            type="submit"
            disabled={saving || !roomName.trim()}
            className="px-4 py-2 bg-slate-950 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Save Room ({currentAreaSqFt} sq ft)</span>
          </button>
        </form>
      </div>

      {savedRooms.length === 0 ? (
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600">
          No rooms saved yet. Dial in a room above and click <strong>Save Room</strong> to track required CADR and filter replacement dates.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {savedRooms.map((room) => (
            <div
              key={room.id}
              className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-semibold text-slate-950 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{room.roomName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRemoveRoom(room.id)}
                  aria-label={`Delete ${room.roomName}`}
                  className="text-slate-400 hover:text-rose-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="font-mono text-slate-700">
                {room.areaSqFt} sq ft × {room.ceilingHeightFt} ft ·{' '}
                <strong>{room.requiredCadrM3h} m³/h</strong>
              </div>
              {room.filterReminderDate && (
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Calendar className="w-3 h-3" />
                  <span>Filter check due: {room.filterReminderDate}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200/70 text-[11px] text-sky-950 flex items-start gap-2 leading-relaxed">
        <Info className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
        <div>
          <strong>Model Assumptions &amp; Scope:</strong> Unsealed indoor PM2.5 estimates assume a typical closed-window infiltration factor of <strong>0.64</strong> and AHAM/ASHRAE <strong>5 air changes/hour (ACH)</strong> at continuous HEPA CADR operation. Displayed values are modeled estimates from ambient station telemetry (live hardware IAQ laser-sensor pairing is planned for a future release).
        </div>
      </div>
    </div>
  );
}
