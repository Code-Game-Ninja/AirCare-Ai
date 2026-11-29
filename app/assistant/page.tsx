'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import Markdown from 'react-markdown';
import {
  Send,
  RotateCcw,
  Trash2,
  BookmarkCheck,
  BookmarkPlus,
  Wrench,
  AlertTriangle,
  Database,
  CheckCircle2,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useAirCare } from '@/components/layout/AirCareProvider';
import { AIEnvironmentalResponse } from '@/types';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  structured?: AIEnvironmentalResponse;
  timestamp: string;
}

const SUGGESTED_PROMPTS = [
  {
    label: 'Safe to exercise now?',
    prompt: 'Is it safe to exercise outside right now and what is the best time window today?',
  },
  {
    label: "Today's air summary",
    prompt: 'Summarize today’s air quality, dominant pollutant, and top 3 precautions.',
  },
  {
    label: 'Family smog plan',
    prompt: 'Give a short protection plan for children and older parents during high smog.',
  },
  {
    label: 'Room purifier sizing',
    prompt: 'What HEPA purifier CADR and low-cost steps do I need for a 260 sq ft room?',
  },
  {
    label: 'Safer 14 km commute',
    prompt: 'Pick the safest commute for my 14 km trip and show CO2 avoided.',
  },
  {
    label: 'Severe smog checklist',
    prompt: 'Quick checklist when CPCB AQI exceeds 300.',
  },
];

export default function AssistantPage() {
  const {
    activeCity,
    liveCoords,
    snapshot,
    saveRecommendation,
    deleteSavedRecommendation,
    savedRecommendations,
    currentRole,
  } = useAirCare();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});

  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      id: 'welcome-turn',
      role: 'assistant',
      text: `Live telemetry ready for **${activeCity}**. Pick a quick suggestion below or ask anything.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const sendQuery = async (promptText: string) => {
    const cleanPrompt = promptText.trim();
    if (!cleanPrompt || loading) return;

    const userTurn: ChatTurn = {
      id: `usr-${Date.now()}`,
      role: 'user',
      text: cleanPrompt,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userTurn]);
    setInput('');
    setLoading(true);
    setErrorMsg(null);

    try {
      const history = messages
        .filter((m) => m.id !== 'welcome-turn')
        .slice(-6)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: cleanPrompt,
          city: activeCity,
          lat: liveCoords?.lat,
          lon: liveCoords?.lon,
          history,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate environmental assessment');
      }

      const aiResponse = data as AIEnvironmentalResponse;
      const assistantTurn: ChatTurn = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        text: aiResponse.answer,
        structured: aiResponse,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, assistantTurn]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach AI assistant');
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerateLast = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUser) {
      sendQuery(lastUser.text);
    }
  };

  const handleSaveRec = async (
    key: string,
    rec: {
      title: string;
      action: string;
      how_it_helps: string;
      measurable_impact: string;
      priority: 'High' | 'Medium' | 'Low';
    }
  ) => {
    await saveRecommendation({
      title: rec.title,
      recommendationAction: rec.action,
      howItHelps: rec.how_it_helps,
      measurableImpact: rec.measurable_impact,
      priority: rec.priority,
    });
    setSavedIds((prev) => ({ ...prev, [key]: true }));
  };

  return (
    <AppShell
      title="Ask AI"
      subtitle="Quick answers & tailored clean-air suggestions from live telemetry."
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6"
      >
        {/* Left 8 Cols: Conversational Interface */}
        <div className="lg:col-span-8 flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden">
          {/* Toolbar */}
          <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-600 flex items-center gap-2">
              <strong className="text-slate-900">{snapshot?.location.city || activeCity}</strong>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                CPCB AQI {snapshot?.indianAqi.aqi ?? '--'} ({snapshot?.indianAqi.category ?? '...'})
              </span>
              {liveCoords && (
                <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-mono text-[10px]">
                  LIVE GPS
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRegenerateLast}
                disabled={loading || messages.length < 2}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white border border-slate-200 rounded-md disabled:opacity-40 flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Retry</span>
              </button>
              <button
                type="button"
                onClick={() => setMessages(messages.slice(0, 1))}
                disabled={loading || messages.length < 2}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-red-700 bg-white border border-slate-200 rounded-md disabled:opacity-40 flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          {/* Suggested Prompts Strip */}
          <div className="px-5 py-3 bg-emerald-50/30 border-b border-slate-200">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Quick Suggestions
            </div>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_PROMPTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => sendQuery(item.prompt)}
                  disabled={loading}
                  className="px-3 py-1.5 text-xs font-medium bg-white hover:bg-emerald-50 text-slate-800 border border-slate-200 rounded-full transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Message Stream */}
          <div className="p-5 space-y-5 max-h-[620px] overflow-y-auto">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div className="text-[11px] text-slate-400 mb-1">
                  <span>{m.role === 'user' ? 'You' : 'AirCare AI'}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="tabular-nums">{m.timestamp}</span>
                </div>

                <div
                  className={`max-w-3xl rounded-2xl p-4 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-emerald-900 text-white'
                      : 'bg-slate-50 border border-slate-200 text-slate-800'
                  }`}
                >
                  <div className="markdown-body prose prose-sm max-w-none">
                    <Markdown>{m.text}</Markdown>
                  </div>

                  {/* Structured Suggestions & Collapsible Telemetry */}
                  {m.structured && (
                    <div className="mt-4 pt-3 border-t border-slate-200 space-y-3">
                      {m.structured.recommendations && m.structured.recommendations.length > 0 && (
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                            Suggested Actions
                          </div>
                          <div className="space-y-2">
                            {m.structured.recommendations.map((rec, idx) => {
                              const recKey = `${m.id}-rec-${idx}`;
                              const isSaved = savedIds[recKey];
                              return (
                                <div
                                  key={recKey}
                                  className="p-3 bg-white border border-slate-200 rounded-xl flex flex-col sm:flex-row items-start justify-between gap-2.5"
                                >
                                  <div className="text-xs space-y-0.5">
                                    <div className="font-semibold text-slate-900">
                                      {rec.title}{' '}
                                      <span className="font-normal text-slate-400">
                                        · {rec.priority}
                                      </span>
                                    </div>
                                    <div className="text-slate-600">{rec.action}</div>
                                    <div className="text-emerald-800 font-medium">
                                      {rec.measurable_impact}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleSaveRec(recKey, rec)}
                                    disabled={isSaved}
                                    className={`px-2.5 py-1 text-xs font-medium rounded-full border transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                                      isSaved
                                        ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                                        : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200'
                                    }`}
                                  >
                                    {isSaved ? (
                                      <>
                                        <BookmarkCheck className="w-3.5 h-3.5 text-emerald-800" />
                                        <span>Saved</span>
                                      </>
                                    ) : (
                                      <>
                                        <BookmarkPlus className="w-3.5 h-3.5" />
                                        <span>Save</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Explicit Confidence & Grounded Citations */}
                      <div className="p-3 bg-white border border-slate-200 rounded-xl text-xs space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-semibold uppercase text-[10px] tracking-wider ${
                              m.structured.confidence === 'high'
                                ? 'bg-emerald-100 text-emerald-900'
                                : m.structured.confidence === 'moderate'
                                  ? 'bg-sky-100 text-sky-900'
                                  : 'bg-amber-100 text-amber-950'
                            }`}
                          >
                            {m.structured.confidence || 'moderate'} Confidence
                          </span>
                          <span className="text-[11px] font-mono text-slate-500">
                            {m.structured.location} · {m.structured.data_freshness}
                          </span>
                        </div>
                        {m.structured.confidence_reason && (
                          <div className="text-[11px] text-slate-600 leading-relaxed">
                            {m.structured.confidence_reason}
                          </div>
                        )}
                        {m.structured.citations && m.structured.citations.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {m.structured.citations.map((cit, ci) => (
                              <span
                                key={`${cit}-${ci}`}
                                className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-[10px]"
                              >
                                {cit}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Collapsible Telemetry & Sources */}
                      <details className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-600">
                        <summary className="cursor-pointer font-medium text-slate-700 flex items-center gap-1.5 select-none">
                          <Database className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
                          <span>
                            Sources &amp; Tool Trace ({m.structured.tool_traces?.length ?? 0} tools ·{' '}
                            {m.structured.data_freshness})
                          </span>
                        </summary>
                        <div className="mt-2.5 pt-2 border-t border-slate-100 space-y-2">
                          <div>
                            <strong>Location:</strong> {m.structured.location}
                          </div>
                          <div>
                            <strong>Sources:</strong> {m.structured.data_sources.join(' · ')}
                          </div>
                          {m.structured.tool_traces && m.structured.tool_traces.length > 0 && (
                            <div className="space-y-1 pt-1">
                              <div className="font-semibold text-emerald-950 flex items-center gap-1">
                                <Wrench className="w-3 h-3" />
                                <span>Tools Used</span>
                              </div>
                              {m.structured.tool_traces.map((tr, i) => (
                                <div
                                  key={`${tr.toolName}-${i}`}
                                  className="flex flex-wrap justify-between gap-2 text-[11px] text-slate-500"
                                >
                                  <span className="font-mono text-emerald-900">{tr.toolName}()</span>
                                  <span className="font-mono tabular-nums">{tr.durationMs} ms</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </details>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600">
                Checking live AQI, weather, and your profile...
              </div>
            )}

            {errorMsg && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          {/* Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuery(input);
            }}
            className="p-4 bg-white border-t border-slate-200 flex items-center gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask e.g. 'Is it safe to exercise outside in Delhi tomorrow morning?'"
              aria-label="Ask the AirCare AI assistant an environmental question"
              className="flex-1 px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-800"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-5 py-2.5 bg-emerald-900 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <span>Ask AI</span>
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Right 4 Cols: Saved Recommendations & Active Context */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h2
              className="text-base font-bold text-slate-900 mb-1"
              style={{ fontFamily: 'var(--font-display), sans-serif' }}
            >
              Saved Recommendations ({savedRecommendations.length})
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Actionable precautions saved from your AI consultations.
            </p>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {savedRecommendations.map((rec) => (
                <div key={rec.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                  <div className="flex items-center justify-between gap-2 text-slate-500 mb-1">
                    <div>
                      <span>{rec.city}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{rec.priority} Priority</span>
                    </div>
                    <button
                      type="button"
                      disabled={currentRole === 'demo_admin'}
                      title={
                        currentRole === 'demo_admin'
                          ? 'Demo Admin is view-only and cannot delete'
                          : 'Delete saved item'
                      }
                      onClick={async () => {
                        const res = await deleteSavedRecommendation(rec.id);
                        if (!res.ok && res.error) setErrorMsg(res.error);
                      }}
                      className="p-1 rounded text-slate-400 hover:text-red-600 disabled:opacity-35 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="font-semibold text-slate-900 mb-1">{rec.title}</div>
                  <p className="text-slate-700 leading-relaxed mb-1.5">{rec.action}</p>
                  <div className="text-emerald-900 font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{rec.measurableImpact}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-emerald-50/40 border border-slate-200 rounded-xl p-4 text-xs space-y-2">
            <div className="font-semibold text-slate-900 text-sm">
              Connected Live Sources
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {['Open-Meteo AQ', 'WAQI Stations', 'OpenAQ v3', 'WeatherAPI', 'Gemini AI'].map(
                (badge) => (
                  <span
                    key={badge}
                    className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 font-medium"
                  >
                    {badge}
                  </span>
                )
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </AppShell>
  );
}
