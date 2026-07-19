/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from "react";
import { 
  MessageSquare, 
  MapPin, 
  Compass, 
  Accessibility, 
  Bus, 
  Send, 
  VolumeX, 
  Loader, 
  AlertTriangle, 
  Clock, 
  CheckCircle, 
  ArrowRight,
  Sparkles
} from "lucide-react";
import { StadiumState, ZoneId, ZoneState, TransportInfo, FanNotification } from "../types.ts";
import StadiumMap from "./StadiumMap.tsx";
import TransportStatus from "./TransportStatus.tsx";

interface FanViewProps {
  state: StadiumState;
  onRefresh: () => void;
}

interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
}

export default function FanView({ state, onRefresh }: FanViewProps) {
  // Multilingual Chat State
  const [chatInput, setChatInput] = useState("");
  const [chatLanguage, setChatLanguage] = useState<"en" | "es" | "fr" | "ar">("en");
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "ai",
      text: "Welcome to StadiumIQ for the FIFA World Cup 2026! I can assist you with stadium navigation, logistics, rules, and transport updates in English, Spanish, French, or Arabic.",
    },
  ]);
  const [isChatStreaming, setIsChatStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState("");

  // Navigation State
  const [navStart, setNavStart] = useState<ZoneId>("Zone A");
  const [navEnd, setNavEnd] = useState<ZoneId>("Zone C");
  const [showAccessibleOnly, setShowAccessibleOnly] = useState(false);

  // Suggested Route Calculation
  const suggestedRoute = useMemo(() => {
    if (navStart === navEnd) {
      return {
        path: [navStart],
        notes: "You are already in this zone.",
        congestedAlert: false,
        isAccessible: true,
      };
    }

    const zonesList = Object.values(state.zones);
    const startZone = state.zones[navStart];
    const endZone = state.zones[navEnd];

    // Find congested zones to bypass if possible
    const congestedZones = zonesList
      .filter((z) => z.crowdDensity > 75)
      .map((z) => z.id);

    // Simple pathfinding mock factoring in crowd densities
    const allZones: ZoneId[] = ["Zone A", "Zone B", "Zone C", "Zone D", "Zone E"];
    const path: ZoneId[] = [navStart];

    // Simple routing heuristic: prefer less congested zones
    let current = navStart;
    const visited = new Set<ZoneId>([navStart]);

    while (current !== navEnd) {
      // Find adjacent nodes in a mock stadium circle (A-B-C-D-E-A)
      const currIndex = allZones.indexOf(current);
      const options: ZoneId[] = [
        allZones[(currIndex + 1) % allZones.length],
        allZones[(currIndex - 1 + allZones.length) % allZones.length],
        navEnd // prioritize target directly if nearby
      ];

      // Sort options by accessibility (if required) and density
      const sortedOptions = options
        .filter((opt) => !visited.has(opt))
        .sort((a, b) => {
          if (a === navEnd) return -1;
          if (b === navEnd) return 1;
          const aDensity = state.zones[a]?.crowdDensity || 0;
          const bDensity = state.zones[b]?.crowdDensity || 0;
          const aCongested = congestedZones.includes(a) ? 1 : 0;
          const bCongested = congestedZones.includes(b) ? 1 : 0;
          return aCongested - bCongested || aDensity - bDensity;
        });

      if (sortedOptions.length === 0 || sortedOptions[0] === undefined) {
        path.push(navEnd);
        break;
      }

      current = sortedOptions[0];
      path.push(current);
      visited.add(current);
    }

    // Determine details
    const pathZones = path.map((id) => state.zones[id]);
    const pathHasCongestion = pathZones.some((z) => z && z.crowdDensity > 75);
    const pathIsAccessible = pathZones.every((z) => z && z.isAccessible);

    let notes = `Route standard flow: Pass from ${path.join(" ➔ ")}.`;
    if (pathHasCongestion) {
      notes += " Warning: This path traverses moderate crowd flow sectors. Please move carefully.";
    } else {
      notes += " Optimal path: Crowd densities are green and low along this route.";
    }

    if (showAccessibleOnly && !pathIsAccessible) {
      notes += " Notice: Accessible elevator detours are recommended near Zone C south corridors.";
    }

    return {
      path,
      notes,
      congestedAlert: pathHasCongestion,
      isAccessible: pathIsAccessible,
    };
  }, [navStart, navEnd, state.zones, showAccessibleOnly]);

  // Handle Assistant Chat Submission
  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isChatStreaming) return;

    const userMsg = chatInput.trim();
    setChatInput("");
    
    const userMessageId = `msg-${Date.now()}-user`;
    setChatHistory((prev) => [...prev, { id: userMessageId, sender: "user", text: userMsg }]);
    setIsChatStreaming(true);
    setStreamingText("Analyzing...");

    try {
      const response = await fetch(`/api/chat?query=${encodeURIComponent(userMsg)}`);
      if (!response.ok) {
        throw new Error("Failed to contact chat server");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error("No reader available");

      let done = false;
      let accumulated = "";

      // Remove the "Analyzing..." placeholder on first chunk
      let firstChunk = true;

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        if (value) {
          const chunk = decoder.decode(value, { stream: !done });
          // Parse Server Sent Events format (data: ...)
          const lines = chunk.split("\n");
          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const dataStr = line.slice(6).trim();
              if (dataStr === "[DONE]") {
                done = true;
                break;
              }
              try {
                const parsed = JSON.parse(dataStr);
                if (parsed.text) {
                  if (firstChunk) {
                    accumulated = parsed.text;
                    firstChunk = false;
                  } else {
                    accumulated += parsed.text;
                  }
                  setStreamingText(accumulated);
                }
              } catch (e) {
                // Ignore chunk parse errors
              }
            }
          }
        }
      }

      const aiMessageId = `msg-${Date.now()}-ai`;
      setChatHistory((prev) => [...prev, { id: aiMessageId, sender: "ai", text: accumulated }]);
      setStreamingText("");
    } catch (err) {
      console.error(err);
      setChatHistory((prev) => [
        ...prev,
        { id: `msg-${Date.now()}-err`, sender: "ai", text: "I'm experiencing connectivity issues right now. Restrooms are situated in all concourses, and food outlets reside mostly in Zone C." },
      ]);
      setStreamingText("");
    } finally {
      setIsChatStreaming(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-gray-900" id="fan-view-container">
      {/* LEFT COLUMN: Map & Navigation (7 Cols) */}
      <div className="lg:col-span-7 space-y-8">
        
        {/* Stadium Map and Wayfinding Panel */}
        <section className="bg-white rounded-xl shadow-xs border border-gray-100 p-6" id="navigation-section">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-gray-900 flex items-center gap-2">
                <Compass className="w-5 h-5 text-indigo-600" aria-hidden="true" />
                World Cup 2026 Interactive Wayfinding
              </h2>
              <p className="text-sm text-gray-500">
                Factor in live crowd flow density to avoid congested gate bottle-necks.
              </p>
            </div>
            
            {/* Refresh Live Telemetry */}
            <button
              onClick={onRefresh}
              className="self-start sm:self-auto text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 transition-all"
              id="refresh-map-btn"
            >
              Refresh Telemetry
            </button>
          </div>

          {/* SVG Stadium Map Layout Component */}
          <StadiumMap 
            zones={state.zones} 
            navEnd={navEnd} 
            setNavEnd={setNavEnd} 
            setNavStart={setNavStart} 
          />

          {/* Path Finding Inputs */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="start-zone-select" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                Starting Location
              </label>
              <select
                id="start-zone-select"
                value={navStart}
                onChange={(e) => setNavStart(e.target.value as ZoneId)}
                className="w-full bg-white border border-gray-200 rounded-lg py-2 px-3 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-sm font-medium"
              >
                {Object.values(state.zones).map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.id} - {z.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="end-zone-select" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                Target Destination
              </label>
              <select
                id="end-zone-select"
                value={navEnd}
                onChange={(e) => setNavEnd(e.target.value as ZoneId)}
                className="w-full bg-white border border-gray-200 rounded-lg py-2 px-3 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-sm font-medium"
              >
                {Object.values(state.zones).map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.id} - {z.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Accessible Filter Checkbox */}
          <div className="mt-4 flex items-center justify-between">
            <label htmlFor="accessible-filter-toggle" className="flex items-center gap-2 cursor-pointer text-sm font-medium text-gray-700">
              <input
                type="checkbox"
                id="accessible-filter-toggle"
                checked={showAccessibleOnly}
                onChange={(e) => setShowAccessibleOnly(e.target.checked)}
                className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
              />
              <span className="flex items-center gap-1">
                <Accessibility className="w-4 h-4 text-indigo-600" />
                Show only fully accessible (step-free) routes
              </span>
            </label>
          </div>

          {/* Calculated Suggested Route */}
          <div className="mt-6 p-4 bg-indigo-50/50 rounded-xl border border-indigo-100/50">
            <div className="flex items-start gap-3">
              <Compass className="w-5 h-5 text-indigo-600 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-indigo-900">Recommended Path Advice:</h3>
                <div className="flex items-center flex-wrap gap-1.5 mt-2 text-sm font-semibold text-indigo-800">
                  {suggestedRoute.path.map((zone, idx) => (
                    <React.Fragment key={zone}>
                      {idx > 0 && <ArrowRight className="w-3.5 h-3.5 text-indigo-400" />}
                      <span className="bg-white border border-indigo-200 px-2.5 py-1 rounded-md shadow-2xs">
                        {zone}
                      </span>
                    </React.Fragment>
                  ))}
                </div>
                <p className="text-xs text-indigo-700/90 mt-3 leading-relaxed">
                  {suggestedRoute.notes}
                </p>
                
                {/* Accessibility and Congestion Warnings */}
                <div className="flex flex-wrap gap-2 mt-3">
                  {suggestedRoute.congestedAlert && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2 py-0.5">
                      <AlertTriangle className="w-3 h-3 text-amber-600" /> Moderately Congested
                    </span>
                  )}
                  {showAccessibleOnly && suggestedRoute.isAccessible && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-0.5">
                      <CheckCircle className="w-3 h-3 text-emerald-600" /> 100% Step-free Verified
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Accessibility Assistant Panel */}
        <section className="bg-white rounded-xl p-6 border border-gray-100 shadow-xs" id="accessibility-assistance-panel">
          <h2 className="text-base font-bold text-gray-900 flex items-center gap-2 mb-4">
            <Accessibility className="w-5 h-5 text-indigo-600" aria-hidden="true" />
            Inclusive Stadium & Accessibility Directory
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 bg-gray-50 border border-gray-100 rounded-xl">
              <h3 className="text-sm font-bold text-gray-800 mb-1">Sensory Quiet Rooms</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Soundproof sensory decompression areas are open in **Zone A** (Level 1 Plaza) and **Zone D** (VIP Lounge Corridor). 
                Equipped with noise-canceling headsets, comfortable seating, and low-stimulus environments.
              </p>
            </div>

            <div className="p-4 bg-gray-50 border border-gray-100 rounded-xl">
              <h3 className="text-sm font-bold text-gray-800 mb-1">Accessible Elevator Hubs</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Step-free lift service operates in **Zone A**, **Zone D**, and **Zone E**. For **Zone C**, please utilize the 
                ramp access corridor parallel to concession stand #4. High contrast signage is visible.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* RIGHT COLUMN: Chat & Transport (5 Cols) */}
      <div className="lg:col-span-5 space-y-8">
        
        {/* Multilingual Fan AI Assistant Chat */}
        <section className="bg-white rounded-xl shadow-xs border border-gray-100 p-6 flex flex-col h-[460px]" id="chat-section">
          <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-4">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-indigo-50 rounded-lg">
                <MessageSquare className="w-5 h-5 text-indigo-600" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-gray-900">World Cup Multilingual Assistant</h2>
                <p className="text-[11px] text-gray-400">GenAI-enabled • Wayfinding, rules, food, logistics</p>
              </div>
            </div>

            {/* Language Selector */}
            <div>
              <label htmlFor="language-picker" className="sr-only">Choose Language</label>
              <select
                id="language-picker"
                value={chatLanguage}
                onChange={(e) => setChatLanguage(e.target.value as "en" | "es" | "fr" | "ar")}
                className="bg-gray-50 border border-gray-200 text-xs font-semibold rounded-lg py-1 px-2 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 cursor-pointer text-gray-700"
                aria-label="Language selection"
              >
                <option value="en">English (EN)</option>
                <option value="es">Español (ES)</option>
                <option value="fr">Français (FR)</option>
                <option value="ar">العربية (AR)</option>
              </select>
            </div>
          </div>

          {/* Chat Transcript Area */}
          <div 
            className="flex-1 overflow-y-auto space-y-4 pr-1 text-sm scroll-smooth mb-4" 
            id="chat-messages-container"
            role="log"
            aria-label="Chat Message History"
          >
            {chatHistory.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col max-w-[85%] ${
                  msg.sender === "user" ? "ml-auto items-end" : "mr-auto items-start"
                }`}
              >
                <span className="text-[10px] text-gray-400 uppercase font-bold mb-1 px-1">
                  {msg.sender === "user" ? "You" : "Stadium Assistant"}
                </span>
                <div
                  className={`rounded-2xl px-4 py-2.5 leading-relaxed shadow-3xs ${
                    msg.sender === "user"
                      ? "bg-indigo-600 text-white rounded-tr-xs"
                      : "bg-gray-100 text-gray-800 rounded-tl-xs border border-gray-200/50"
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {/* SSE Streaming Text Node */}
            {isChatStreaming && (
              <div className="flex flex-col items-start max-w-[85%]">
                <span className="text-[10px] text-gray-400 uppercase font-bold mb-1 px-1 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-indigo-500 animate-pulse" /> Stadium Assistant (Typing...)
                </span>
                <div 
                  className="rounded-2xl px-4 py-2.5 bg-gray-100 text-gray-800 rounded-tl-xs border border-gray-200/50 leading-relaxed shadow-3xs"
                  aria-live="polite"
                  id="chat-streaming-response"
                >
                  {streamingText || "..."}
                </div>
              </div>
            )}
          </div>

          {/* Form chat input submission */}
          <form onSubmit={handleChatSubmit} className="relative mt-auto flex items-center" id="chat-form">
            <label htmlFor="assistant-input" className="sr-only">Ask stadium assistant</label>
            <input
              id="assistant-input"
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={
                chatLanguage === "es" ? "Pregunte sobre baños, comida o transporte..." :
                chatLanguage === "fr" ? "Posez des questions sur les toilettes, nourriture..." :
                chatLanguage === "ar" ? "اسأل عن دورات المياه، الأكل، النقل..." :
                "Ask about restrooms, food stalls, shuttle routes..."
              }
              className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 pl-4 pr-12 text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500 font-medium"
              disabled={isChatStreaming}
            />
            <button
              type="submit"
              disabled={!chatInput.trim() || isChatStreaming}
              className="absolute right-2 p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-all cursor-pointer"
              aria-label="Send query"
              id="send-chat-btn"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>

        {/* Transport Wait Times & Transit Hubs */}
        <TransportStatus transport={state.transport} />
      </div>
    </div>
  );
}
