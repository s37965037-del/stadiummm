/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Activity, RotateCw, Users, Trash2, Zap, Flame } from "lucide-react";
import { StadiumState } from "../types.ts";

interface TelemetryGridProps {
  state: StadiumState;
  onRefresh: () => void;
}

export default function TelemetryGrid({ state, onRefresh }: TelemetryGridProps) {
  return (
    <section className="bg-white rounded-xl shadow-xs border border-gray-100 p-6" id="telemetry-heatmap-section">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-gray-900 flex items-center gap-2">
            <Activity className="w-5 h-5 text-red-600" aria-hidden="true" />
            Live Operations Telemetry & Heatmap
          </h2>
          <p className="text-sm text-gray-500">
            Aggregated real-time zone metrics feed. Highlighted sections exceed safe operations thresholds.
          </p>
        </div>
        
        <button
          onClick={onRefresh}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 border border-gray-200 hover:bg-gray-100 text-xs font-semibold text-gray-700 rounded-lg transition-all"
          id="refresh-ops-btn"
        >
          <RotateCw className="w-3.5 h-3.5 animate-spin-hover" />
          Refresh Telemetry
        </button>
      </div>

      {/* Grid layout for Zone summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {Object.values(state.zones).map((zone) => {
          const isHighDensity = zone.crowdDensity > 80;
          const isHighWaste = zone.binFillLevel > 80;

          return (
            <div 
              key={zone.id}
              className={`p-4 rounded-xl border transition-all ${
                isHighDensity 
                  ? "bg-red-50 border-red-200 text-red-950 shadow-xs" 
                  : isHighWaste 
                  ? "bg-amber-50 border-amber-200 text-amber-950 shadow-xs"
                  : "bg-gray-50/50 border-gray-150 text-gray-900"
              }`}
            >
              <div className="flex items-start justify-between">
                <span className="text-[10px] uppercase tracking-wider font-mono font-extrabold px-1.5 py-0.5 bg-white border rounded-sm shadow-3xs">
                  {zone.id}
                </span>
                
                {/* Status Indicator Badges */}
                <div className="flex gap-1">
                  {isHighDensity && (
                    <span className="bg-red-500 text-white text-[9px] font-extrabold px-1.5 py-0.2 rounded-sm flex items-center gap-0.5" aria-label="Crowd density limit exceeded">
                      <Flame className="w-2.5 h-2.5" /> DENSE
                    </span>
                  )}
                  {isHighWaste && (
                    <span className="bg-amber-500 text-white text-[9px] font-extrabold px-1.5 py-0.2 rounded-sm flex items-center gap-0.5" aria-label="Waste collection required">
                      <Trash2 className="w-2.5 h-2.5" /> WASTE
                    </span>
                  )}
                </div>
              </div>

              <h3 className="text-sm font-bold tracking-tight mt-3">{zone.name}</h3>

              {/* Sub-telemetry values */}
              <div className="mt-4 space-y-2 text-xs font-semibold">
                
                {/* Crowd Density Gauge */}
                <div>
                  <div className="flex justify-between mb-1 text-[11px]">
                    <span className="text-gray-500 flex items-center gap-1">
                      <Users className="w-3 h-3 text-gray-400" /> Density
                    </span>
                    <span>{zone.crowdDensity}%</span>
                  </div>
                  <div className="w-full bg-gray-200/60 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full ${zone.crowdDensity > 80 ? "bg-red-500" : (zone.crowdDensity > 65 ? "bg-amber-500" : "bg-indigo-600")}`}
                      style={{ width: `${zone.crowdDensity}%` }}
                    ></div>
                  </div>
                </div>

                {/* Sustainability Bin Level Gauge */}
                <div>
                  <div className="flex justify-between mb-1 text-[11px]">
                    <span className="text-gray-500 flex items-center gap-1">
                      <Trash2 className="w-3 h-3 text-gray-400" /> Bin Fill
                    </span>
                    <span>{zone.binFillLevel}%</span>
                  </div>
                  <div className="w-full bg-gray-200/60 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full ${zone.binFillLevel > 80 ? "bg-amber-500" : "bg-emerald-600"}`}
                      style={{ width: `${zone.binFillLevel}%` }}
                    ></div>
                  </div>
                </div>

                {/* Grid Power Utilization Info */}
                <div className="flex justify-between items-center text-[11px] pt-1 border-t border-gray-200/30">
                  <span className="text-gray-500 flex items-center gap-1">
                    <Zap className="w-3 h-3 text-gray-400" /> Grid Load
                  </span>
                  <span className="font-mono text-gray-700">{zone.energyUsage} kW</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
