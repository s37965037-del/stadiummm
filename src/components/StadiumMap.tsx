/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { ZoneId, ZoneState } from "../types.ts";

interface StadiumMapProps {
  zones: Record<ZoneId, ZoneState>;
  navEnd: ZoneId;
  setNavEnd: (zoneId: ZoneId) => void;
  setNavStart: (zoneId: ZoneId) => void;
}

export default function StadiumMap({
  zones,
  navEnd,
  setNavEnd,
  setNavStart,
}: StadiumMapProps) {
  // Keyboard shortcut handlers for SVG Zone Map
  const handleZoneKeyDown = (e: React.KeyboardEvent, zoneId: ZoneId) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (e.shiftKey) {
        setNavStart(zoneId);
      } else {
        setNavEnd(zoneId);
      }
    }
  };

  return (
    <div className="relative border border-gray-100 bg-gray-50 rounded-xl p-4 flex flex-col items-center justify-center min-h-[300px]">
      <span className="absolute top-2 right-2 px-2 py-0.5 text-[10px] uppercase font-mono tracking-wider text-gray-400 bg-white border border-gray-200 rounded-sm">
        SIMULATED TELEMETRY MAP
      </span>

      {/* Stadium Circular SVG representation */}
      <svg viewBox="0 0 400 400" className="w-full max-w-[340px] h-auto drop-shadow-sm" aria-label="Stadium Floor Map Layout">
        {/* Pitch in the middle */}
        <rect x="150" y="130" width="100" height="140" rx="4" fill="#10B981" opacity="0.85" />
        <rect x="155" y="135" width="90" height="130" fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.5" />
        <circle cx="200" cy="200" r="25" fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.5" />

        {/* Zone A: North/Plaza */}
        <path
          d="M 120,80 A 150,150 0 0,1 280,80 L 260,110 A 110,110 0 0,0 140,110 Z"
          fill={zones["Zone A"].crowdDensity > 80 ? "#EF4444" : (zones["Zone A"].crowdDensity > 65 ? "#F59E0B" : "#818CF8")}
          className="cursor-pointer transition-all hover:opacity-90 stroke-white stroke-[3px]"
          tabIndex={0}
          role="button"
          aria-label={`Zone A: Main Entrance & Plaza. Density is ${zones["Zone A"].crowdDensity}%. Press Space to set as end, Shift+Space for start.`}
          onKeyDown={(e) => handleZoneKeyDown(e, "Zone A")}
          onClick={() => setNavEnd("Zone A")}
        />
        <text x="200" y="65" textAnchor="middle" fill="#111827" className="font-bold text-xs pointer-events-none">A</text>

        {/* Zone B: East Stands */}
        <path
          d="M 280,80 A 150,150 0 0,1 340,240 L 305,230 A 110,110 0 0,0 260,110 Z"
          fill={zones["Zone B"].crowdDensity > 80 ? "#EF4444" : (zones["Zone B"].crowdDensity > 65 ? "#F59E0B" : "#818CF8")}
          className="cursor-pointer transition-all hover:opacity-90 stroke-white stroke-[3px]"
          tabIndex={0}
          role="button"
          aria-label={`Zone B: East Stands. Density is ${zones["Zone B"].crowdDensity}%. Press Space to set as end, Shift+Space for start.`}
          onKeyDown={(e) => handleZoneKeyDown(e, "Zone B")}
          onClick={() => setNavEnd("Zone B")}
        />
        <text x="315" y="160" textAnchor="middle" fill="#111827" className="font-bold text-xs pointer-events-none">B</text>

        {/* Zone C: South Stands */}
        <path
          d="M 340,240 A 150,150 0 0,1 200,350 L 200,310 A 110,110 0 0,0 305,230 Z"
          fill={zones["Zone C"].crowdDensity > 80 ? "#EF4444" : (zones["Zone C"].crowdDensity > 65 ? "#F59E0B" : "#818CF8")}
          className="cursor-pointer transition-all hover:opacity-90 stroke-white stroke-[3px]"
          tabIndex={0}
          role="button"
          aria-label={`Zone C: South Stands. Density is ${zones["Zone C"].crowdDensity}%. Press Space to set as end, Shift+Space for start.`}
          onKeyDown={(e) => handleZoneKeyDown(e, "Zone C")}
          onClick={() => setNavEnd("Zone C")}
        />
        <text x="280" y="300" textAnchor="middle" fill="#111827" className="font-bold text-xs pointer-events-none">C</text>

        {/* Zone D: VIP / East Lounge */}
        <path
          d="M 200,350 A 150,150 0 0,1 60,240 L 95,230 A 110,110 0 0,0 200,310 Z"
          fill={zones["Zone D"].crowdDensity > 80 ? "#EF4444" : (zones["Zone D"].crowdDensity > 65 ? "#F59E0B" : "#818CF8")}
          className="cursor-pointer transition-all hover:opacity-90 stroke-white stroke-[3px]"
          tabIndex={0}
          role="button"
          aria-label={`Zone D: West Stands. Density is ${zones["Zone D"].crowdDensity}%. Press Space to set as end, Shift+Space for start.`}
          onKeyDown={(e) => handleZoneKeyDown(e, "Zone D")}
          onClick={() => setNavEnd("Zone D")}
        />
        <text x="120" y="300" textAnchor="middle" fill="#111827" className="font-bold text-xs pointer-events-none">D</text>

        {/* Zone E: West Stands */}
        <path
          d="M 60,240 A 150,150 0 0,1 120,80 L 140,110 A 110,110 0 0,0 95,230 Z"
          fill={zones["Zone E"].crowdDensity > 80 ? "#EF4444" : (zones["Zone E"].crowdDensity > 65 ? "#F59E0B" : "#818CF8")}
          className="cursor-pointer transition-all hover:opacity-90 stroke-white stroke-[3px]"
          tabIndex={0}
          role="button"
          aria-label={`Zone E: Staff Media. Density is ${zones["Zone E"].crowdDensity}%. Press Space to set as end, Shift+Space for start.`}
          onKeyDown={(e) => handleZoneKeyDown(e, "Zone E")}
          onClick={() => setNavEnd("Zone E")}
        />
        <text x="85" y="160" textAnchor="middle" fill="#111827" className="font-bold text-xs pointer-events-none">E</text>
      </svg>

      {/* Quick Map Legend */}
      <div className="flex flex-wrap gap-4 items-center mt-4 text-xs font-medium justify-center">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 bg-indigo-400 rounded-xs" aria-hidden="true"></span> Normal (&lt;65%)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 bg-amber-500 rounded-xs" aria-hidden="true"></span> Busy (65%-80%)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 bg-red-500 rounded-xs" aria-hidden="true"></span> Crowded (&gt;80%)
        </span>
      </div>
    </div>
  );
}
