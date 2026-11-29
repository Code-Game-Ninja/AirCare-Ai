'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { MapPin, Wind, Compass, Layers, LocateFixed } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useAirCare } from '@/components/layout/AirCareProvider';
import { MonitoringStation } from '@/types';

export default function MapPage() {
  const {
    snapshot,
    activeCity,
    setActiveCity,
    aqiScale,
    liveCoords,
    locatingUser,
    detectLiveLocation,
  } = useAirCare();
  const [selectedStation, setSelectedStation] = useState<MonitoringStation | null>(null);
  const [layer, setLayer] = useState<'aqi' | 'pm25' | 'pm10' | 'no2'>('aqi');
  const [listOnlyMode, setListOnlyMode] = useState(false);

  const stations = snapshot?.stations || [];
  const activeStation = selectedStation || stations[0] || null;
  const centerLat = snapshot?.location.lat ?? 28.6139;
  const centerLon = snapshot?.location.lon ?? 77.209;
  const isUnresolved = snapshot?.location.resolved === false || snapshot?.verification?.status === 'unavailable';

  const referenceMs = snapshot?.fetchedAt ? new Date(snapshot.fetchedAt).getTime() : null;
  const formatStationAge = (iso?: string) => {
    if (!iso || !referenceMs) return 'Time unknown';
    const mins = Math.max(0, Math.round((referenceMs - new Date(iso).getTime()) / 60_000));
    if (!Number.isFinite(mins)) return 'Time unknown';
    if (mins <= 2) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.round(mins / 60);
    return `${hrs}h ago${hrs >= 2 ? ' (Stale)' : ''}`;
  };

  // Compute OpenStreetMap bbox around city center
  const bbox = `${(centerLon - 0.12).toFixed(4)}%2C${(centerLat - 0.08).toFixed(4)}%2C${(
    centerLon + 0.12
  ).toFixed(4)}%2C${(centerLat + 0.08).toFixed(4)}`;

  return (
    <AppShell
      title="Station Map"
      subtitle="Live ground monitors and AQI readings near your location."
      requireAuth={false}
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
      {/* Top Controls Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedStation(null);
              void detectLiveLocation();
            }}
            disabled={locatingUser}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              liveCoords
                ? 'bg-sky-600 text-white border-sky-600'
                : 'bg-sky-50 text-sky-900 border-sky-200 hover:bg-sky-100'
            }`}
          >
            <LocateFixed className={`w-3.5 h-3.5 ${locatingUser ? 'animate-spin' : ''}`} />
            <span>{locatingUser ? 'Locating...' : 'My Live GPS'}</span>
          </button>
          {['New Delhi', 'Mumbai', 'Bengaluru', 'Kolkata', 'Chennai', 'London'].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setSelectedStation(null);
                setActiveCity(c);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                !liveCoords && activeCity.toLowerCase() === c.toLowerCase()
                  ? 'bg-emerald-900 text-white border-emerald-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div
          role="group"
          aria-label="Select pollutant layer on map"
          className="flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200"
        >
          {(
            [
              { k: 'aqi', label: 'Composite AQI' },
              { k: 'pm25', label: 'PM2.5 (µg/m³)' },
              { k: 'pm10', label: 'PM10 (µg/m³)' },
              { k: 'no2', label: 'NO2 (µg/m³)' },
            ] as const
          ).map((item) => (
            <button
              key={item.k}
              type="button"
              onClick={() => setLayer(item.k)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                layer === item.k
                  ? 'bg-white text-emerald-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Interactive Map Canvas + Station Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-slate-900 border border-slate-200 rounded-xl overflow-hidden relative min-h-[480px] flex flex-col justify-between">
          {/* OpenStreetMap Embedded Cartography + Accessible Station List Fallback */}
          {!listOnlyMode && !isUnresolved ? (
            <iframe
              title={`OpenStreetMap Air Quality View for ${snapshot?.location.city || activeCity}`}
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${centerLat}%2C${centerLon}`}
              className="absolute inset-0 w-full h-full border-0 opacity-85"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-8 text-center">
              <div className="max-w-md text-slate-200 text-xs space-y-2">
                <div className="font-semibold text-sm text-white">
                  {isUnresolved
                    ? 'Location / Station Telemetry Unavailable'
                    : 'Accessible Station List Mode Active'}
                </div>
                <p className="text-slate-300">
                  {isUnresolved
                    ? snapshot?.verification?.reason || 'No verified monitoring stations found for this query.'
                    : 'Inspect verified station coordinates, timestamps, and CPCB/EPA sub-indices below without relying on external map tiles.'}
                </p>
              </div>
            </div>
          )}

          {/* Top-left Map Telemetry Overlay */}
          <div className="relative z-10 m-4 flex flex-wrap items-start justify-between gap-2">
            <div className="p-3.5 bg-white/95 backdrop-blur border border-slate-200 rounded-xl max-w-sm">
              <div className="text-xs text-slate-500">
                <span>{snapshot?.location.city || activeCity} Airshed</span>
                <span aria-hidden="true"> · </span>
                <span className="tabular-nums">
                  {isUnresolved ? 'Unverified' : `(${centerLat}, ${centerLon})`}
                </span>
              </div>
              <div className="text-sm font-bold text-slate-900 mt-0.5">
                {stations.length} {stations.length === 1 ? 'Station' : 'Stations'} Found
              </div>
              <div className="text-xs text-slate-600 mt-1">
                {stations.length > 0
                  ? 'Select any station card below to inspect timestamp, concentration method, and sub-indices.'
                  : 'No active monitors returned; select another city or retry sync.'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setListOnlyMode((p) => !p)}
              className="px-3 py-1.5 rounded-lg bg-white/95 hover:bg-white text-slate-800 border border-slate-200 text-xs font-semibold shadow-xs cursor-pointer"
            >
              {listOnlyMode ? 'Show Map Tiles' : 'Use List Mode (No Tiles)'}
            </button>
          </div>

          {/* Interactive Station Pin Selector Strip at Bottom of Map */}
          <div className="relative z-10 m-4 p-3 bg-white/95 backdrop-blur border border-slate-200 rounded-xl">
            <div className="text-xs font-semibold text-slate-700 mb-2">
              Ground Stations in {snapshot?.location.city || activeCity}:
            </div>
            {stations.length === 0 ? (
              <div className="text-xs text-slate-500 py-3">
                Station telemetry is currently unavailable for this location.
              </div>
            ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {stations.map((st) => {
                const isSelected = activeStation?.id === st.id;
                const displayVal =
                  layer === 'aqi'
                    ? `AQI ${aqiScale === 'IN_CPCB' ? st.indianAqi : st.usAqi}`
                    : layer === 'pm25'
                    ? `${st.pollutants.pm25 ?? '--'} µg/m³`
                    : layer === 'pm10'
                    ? `${st.pollutants.pm10 ?? '--'} µg/m³`
                    : `${st.pollutants.no2 ?? '--'} µg/m³`;
                const methodLabel =
                  st.concentrationMethod === 'epa_iaqi_inverted'
                    ? 'Est. IAQI→µg/m³'
                    : st.concentrationMethod === 'model_estimated'
                    ? 'Estimated'
                    : 'Measured';

                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSelectedStation(st)}
                    className={`p-2.5 rounded-lg border text-left transition-colors ${
                      isSelected
                        ? 'bg-emerald-900 text-white border-emerald-900'
                        : 'bg-white hover:bg-slate-50 text-slate-900 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-xs">
                      <span className="font-semibold truncate">{st.name}</span>
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                    </div>
                    <div className="flex items-baseline justify-between mt-1 text-xs font-mono tabular-nums">
                      <span>{displayVal}</span>
                      <span className={isSelected ? 'text-emerald-200' : 'text-slate-500'}>
                        {st.distanceKm} km · {formatStationAge(st.lastUpdated)}
                      </span>
                    </div>
                    <div className={`text-[10px] mt-0.5 ${isSelected ? 'text-emerald-100' : 'text-slate-400'}`}>
                      {st.verificationStatus === 'stale' ? 'Stale' : st.isLive ? 'Observed' : 'Demo'} · {methodLabel}
                    </div>
                  </button>
                );
              })}
            </div>
            )}
          </div>
        </div>

        {/* Right 4 Cols: Selected Station Telemetry Drawer */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          {activeStation ? (
            <div>
              <div className="text-xs text-slate-500 mb-1">
                <span>{activeStation.agency}</span>
                <span aria-hidden="true"> · </span>
                <span className="tabular-nums">{activeStation.distanceKm} km</span>
                <span aria-hidden="true"> · </span>
                <span className="font-mono">{formatStationAge(activeStation.lastUpdated)}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 mb-2">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                  {activeStation.verificationStatus === 'stale'
                    ? 'Stale'
                    : activeStation.isLive
                    ? 'Observed'
                    : 'Demo'}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-sky-50 text-sky-900 border border-sky-200">
                  {activeStation.concentrationMethod === 'epa_iaqi_inverted'
                    ? 'US IAQI Inverted to µg/m³'
                    : activeStation.concentrationMethod === 'model_estimated'
                    ? 'Estimated Concentration'
                    : 'Measured µg/m³'}
                </span>
              </div>
              <h2
                className="text-lg font-bold text-slate-900 mb-4"
                style={{ fontFamily: 'var(--font-display), sans-serif' }}
              >
                {activeStation.name}
              </h2>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl mb-5">
                <div className="flex items-baseline justify-between">
                  <div>
                    <div className="text-xs text-slate-500">Indian CPCB AQI</div>
                    <div
                      className="text-3xl font-bold text-slate-900 tabular-nums mt-0.5"
                      style={{ fontFamily: 'var(--font-mono), monospace' }}
                    >
                      {activeStation.indianAqi}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-slate-900">
                      {activeStation.category}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      US EPA Equiv: {activeStation.usAqi}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-600">Coordinates</span>
                  <span className="font-mono text-slate-900 tabular-nums">
                    {activeStation.lat}° N, {activeStation.lon}° E
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-600">PM2.5 Concentration</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {activeStation.pollutants.pm25} µg/m³
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-600">PM10 Concentration</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {activeStation.pollutants.pm10} µg/m³
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-600">Nitrogen Dioxide (NO2)</span>
                  <span className="font-mono text-slate-900 tabular-nums">
                    {activeStation.pollutants.no2} µg/m³
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-600">Surface Ozone (O3)</span>
                  <span className="font-mono text-slate-900 tabular-nums">
                    {activeStation.pollutants.o3} µg/m³
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-600">Carbon Monoxide (CO)</span>
                  <span className="font-mono text-slate-900 tabular-nums">
                    {activeStation.pollutants.co} mg/m³
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-slate-600">Sulphur Dioxide (SO2)</span>
                  <span className="font-mono text-slate-900 tabular-nums">
                    {activeStation.pollutants.so2} µg/m³
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-500">Select a station to inspect telemetry.</div>
          )}

          <div className="mt-6 pt-4 border-t border-slate-200 text-xs text-slate-500">
            Map tiles courtesy of OpenStreetMap Contributors. Station metadata indexed from CPCB
            CAAQMS and OpenAQ registries.
          </div>
        </div>
      </div>
      </motion.div>
    </AppShell>
  );
}
