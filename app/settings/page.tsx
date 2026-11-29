'use client';

import React from 'react';
import { motion } from 'motion/react';
import Link from 'next/link';
import { Sliders, ShieldCheck, Database, ArrowRight } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useAirCare } from '@/components/layout/AirCareProvider';

export default function SettingsPage() {
  const { aqiScale, setAqiScale, activeCity, setActiveCity, profile } = useAirCare();

  return (
    <AppShell
      title="Application Preferences & Integration Settings"
      subtitle="Configure default AQI calculation methodology, regional units, privacy controls, and inspect server-side environmental data integrations."
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6"
      >
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div>
            <h2
              className="text-base font-bold text-slate-900 mb-1"
              style={{ fontFamily: 'var(--font-display), sans-serif' }}
            >
              1. AQI Methodology & Unit Standards
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Choose whether dashboards default to the Indian Central Pollution Control Board (CPCB)
              National AQI scale or the US EPA AQI scale.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <button
                type="button"
                onClick={() => setAqiScale('IN_CPCB')}
                className={`p-4 rounded-xl border text-left transition-colors ${
                  aqiScale === 'IN_CPCB'
                    ? 'bg-emerald-50/70 border-emerald-800 text-slate-900'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="font-bold text-sm mb-1">
                  Indian CPCB National AQI (Default for India)
                </div>
                <p className="text-slate-600 leading-relaxed">
                  Official 6-pollutant Indian statutory scale (PM2.5 breakpoints: 30 / 60 / 90 / 120
                  / 250 µg/m³).
                </p>
              </button>

              <button
                type="button"
                onClick={() => setAqiScale('US_EPA')}
                className={`p-4 rounded-xl border text-left transition-colors ${
                  aqiScale === 'US_EPA'
                    ? 'bg-emerald-50/70 border-emerald-800 text-slate-900'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="font-bold text-sm mb-1">US EPA Standard AQI</div>
                <p className="text-slate-600 leading-relaxed">
                  Revised US EPA particulate scale (PM2.5 breakpoints: 9.0 / 35.4 / 55.4 / 125.4
                  µg/m³).
                </p>
              </button>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-200">
            <h2
              className="text-base font-bold text-slate-900 mb-1"
              style={{ fontFamily: 'var(--font-display), sans-serif' }}
            >
              2. Default Monitored Airshed
            </h2>
            <p className="text-xs text-slate-500 mb-3">
              Select the default city loaded on startup across your dashboard and AI assistant.
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                'New Delhi',
                'Mumbai',
                'Bengaluru',
                'Kolkata',
                'Chennai',
                'Hyderabad',
                'Pune',
                'Gurugram',
              ].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setActiveCity(c)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    activeCity.toLowerCase() === c.toLowerCase()
                      ? 'bg-emerald-900 text-white border-emerald-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center gap-2 font-bold text-base text-slate-900 mb-2">
              <ShieldCheck className="w-4 h-4 text-emerald-800" />
              <span>Server-Side Security & API Credentials</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              All external API calls involving credentials (such as Gemini AI, WAQI, OpenAQ, and
              WeatherAPI) execute strictly on the server via Next.js Route Handlers. Private API
              keys are stored in environment variables and are never exposed to browser bundles.
            </p>
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 space-y-1.5 mb-4">
              <div>
                <strong>Active Role:</strong> {profile?.role === 'admin' ? 'Administrator' : 'User'}
              </div>
              <div>
                <strong>SSRF & Domain Guard:</strong> Enforced (HTTPS Allowlist)
              </div>
              <div>
                <strong>Default Free Connectors:</strong> Open-Meteo Air Quality, Open-Meteo
                Weather, OpenStreetMap Nominatim, CPCB Station Registry
              </div>
            </div>
            <Link
              href="/admin/integrations"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900 hover:underline"
            >
              <span>Manage API Connectors in Administrator Console</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </motion.div>
    </AppShell>
  );
}
