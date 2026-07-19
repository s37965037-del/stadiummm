/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  Compass, 
  Activity, 
  Sparkles, 
  AlertTriangle, 
  Calendar, 
  HelpCircle, 
  CheckCircle,
  FileText
} from "lucide-react";
import { StadiumState, ZoneId } from "./types.ts";
import FanView from "./components/FanView.tsx";
import OpsView from "./components/OpsView.tsx";
import DailyDigest from "./components/DailyDigest.tsx";

export default function App() {
  const [state, setState] = useState<StadiumState | null>(null);
  const [activeTab, setActiveTab] = useState<"fan" | "ops">("fan");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch StadiumState from API
  const fetchState = async () => {
    try {
      const response = await fetch("/api/state");
      if (!response.ok) {
        throw new Error("Could not sync stadium operations state.");
      }
      const data: StadiumState = await response.json();
      setState(data);
      setError(null);
    } catch (err) {
      console.error("State sync failed:", err);
      setError("Operations server offline or starting up. Attempting re-synchronization...");
    } finally {
      setIsLoading(false);
    }
  };

  // Poll state every 5 seconds
  useEffect(() => {
    fetchState();
    const interval = setInterval(fetchState, 5000);
    return () => clearInterval(interval);
  }, []);

  // Handle task status transitions & assignees
  const handleUpdateTask = async (
    id: string, 
    status: "pending" | "ongoing" | "completed", 
    assignee?: string
  ) => {
    try {
      const response = await fetch(`/api/tasks/${id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, assignee }),
      });
      if (!response.ok) {
        throw new Error("Failed to update task on server.");
      }
      const resData = await response.json();
      if (resData.success && resData.state) {
        setState(resData.state);
      }
    } catch (err) {
      console.error(err);
      alert("Could not update task. Please try again.");
    }
  };

  // Handle manual incident creation and triage trigger
  const handleAddIncident = async (incident: { 
    title: string; 
    description: string; 
    zone: ZoneId; 
    type: string 
  }) => {
    const response = await fetch("/api/incidents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(incident),
    });

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      throw new Error(errBody.error || "Triage classification rejected.");
    }

    // Refresh state immediately
    await fetchState();
  };

  if (isLoading && !state) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 text-center" id="loading-fallback">
        <div className="p-4 bg-white border border-gray-200 rounded-2xl shadow-xs space-y-4 max-w-sm">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <h1 className="text-base font-bold text-gray-900">Synchronizing StadiumIQ</h1>
          <p className="text-xs text-gray-500 leading-relaxed">
            Linking live operations telemetry feed and pre-loading AI classification engines. Please wait...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans" id="applet-root">
      
      {/* 1. TOP MAIN HEADER */}
      <header className="bg-indigo-950 text-white border-b border-indigo-900/50" id="main-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="bg-indigo-600 text-white text-[9px] font-extrabold px-2 py-0.5 rounded-sm uppercase tracking-widest">
                FIFA World Cup 2026
              </span>
              <span className="bg-emerald-500/10 text-emerald-400 text-[9px] font-bold px-2 py-0.5 rounded-sm flex items-center gap-1 border border-emerald-500/20">
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></span>
                LIVE METRICS ACTIVE
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight flex items-center gap-2">
              StadiumIQ <span className="text-indigo-400 font-medium text-lg">Operations</span>
            </h1>
          </div>

          {/* Quick status feed indicator */}
          <div className="flex items-center gap-6 text-xs text-indigo-200 font-semibold">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-indigo-400" /> Match Day 3
            </span>
            <span className="flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-indigo-400" /> AI Triage Active
            </span>
          </div>
        </div>
      </header>

      {/* 2. LIVE SYNC STATUS & ALERT BANNER */}
      {error && (
        <div className="bg-amber-500 text-amber-950 font-bold text-xs py-2 px-4 text-center border-b border-amber-600/30 flex items-center justify-center gap-2" id="sync-warning-banner">
          <AlertTriangle className="w-4 h-4 text-amber-900 shrink-0" />
          {error}
        </div>
      )}

      {/* 3. PRIMARY VIEW SELECTOR BAR */}
      <div className="bg-white border-b border-gray-200" id="navigation-tabs-bar">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <nav className="flex space-x-1 py-3" aria-label="Views">
            <button
              onClick={() => setActiveTab("fan")}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                activeTab === "fan"
                  ? "bg-indigo-50 text-indigo-950 shadow-2xs"
                  : "text-gray-500 hover:text-gray-900 hover:bg-gray-50"
              }`}
              id="tab-fan-view"
            >
              <span className="flex items-center gap-2">
                <Compass className="w-4 h-4" />
                Fan Experience View
              </span>
            </button>

            <button
              onClick={() => setActiveTab("ops")}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                activeTab === "ops"
                  ? "bg-indigo-50 text-indigo-950 shadow-2xs"
                  : "text-gray-500 hover:text-gray-900 hover:bg-gray-50"
              }`}
              id="tab-ops-view"
            >
              <span className="flex items-center gap-2">
                <Activity className="w-4 h-4" />
                Match Operations Command
              </span>
            </button>
          </nav>

          {/* Inline Simulation Indicator */}
          <div className="hidden sm:flex items-center gap-2 text-[11px] font-bold text-gray-400 bg-gray-50 border border-gray-150 rounded-lg px-3 py-1">
            <span className="w-2 h-2 bg-indigo-500 rounded-full animate-ping"></span>
            Simulating Telemetry (8s steps)
          </div>
        </div>
      </div>

      {/* 4. MAIN WORKSPACE CONTENT GRID */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8" id="main-content-area">
        {state && (
          <>
            {activeTab === "fan" ? (
              <FanView state={state} onRefresh={fetchState} />
            ) : (
              <OpsView 
                state={state} 
                onRefresh={fetchState} 
                onUpdateTask={handleUpdateTask}
                onAddIncident={handleAddIncident}
              />
            )}

            {/* End-of-day AI Digest Section (Shared at Bottom) */}
            <DailyDigest />
          </>
        )}
      </main>

      {/* 5. FOOTER DISCLAIMER (Simulated Nature Honesty) */}
      <footer className="bg-gray-100 border-t border-gray-200 mt-auto py-8 text-center text-xs text-gray-400 font-medium" id="main-footer">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2">
          <p>
            **StadiumIQ** • FIFA World Cup 2026 Intelligent Coordinated Venue Support Platform
          </p>
          <p className="max-w-2xl mx-auto text-[10px] leading-relaxed">
            Disclaimer: Live crowd metrics, waste levels, transport waiting estimates, and maintenance telemetry are simulated 
            by a background server loop. All GenAI incident priority classification, recommended response routing, and daily digests 
            are processed dynamically via the Google Gemini 3.5 Flash Model (with rule-based deterministic fallback logic when API keys are unconfigured).
          </p>
        </div>
      </footer>
    </div>
  );
}
