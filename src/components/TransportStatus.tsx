/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Bus, Clock } from "lucide-react";
import { TransportInfo } from "../types.ts";

interface TransportStatusProps {
  transport: TransportInfo[];
}

export default function TransportStatus({ transport }: TransportStatusProps) {
  return (
    <section className="bg-white rounded-xl shadow-xs border border-gray-100 p-6" id="transportation-section">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
            <Bus className="w-4 h-4 text-indigo-600" aria-hidden="true" />
            Transit & Parking Terminal Status
          </h2>
          <p className="text-[11px] text-gray-400">Live feed simulated shuttle queue estimations</p>
        </div>
        
        <span className="bg-indigo-50 text-indigo-800 text-[10px] font-bold px-2 py-0.5 rounded-sm">
          FIFA HUB
        </span>
      </div>

      {/* Transportation Cards Layout */}
      <div className="grid grid-cols-1 gap-3">
        {transport.map((trans) => (
          <div 
            key={trans.id} 
            className="p-3 bg-gray-50 border border-gray-100 rounded-xl flex items-center justify-between gap-4 shadow-3xs"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-gray-800 truncate">{trans.name}</span>
                {trans.status === "delayed" && (
                  <span className="inline-flex items-center text-[9px] font-bold text-red-700 bg-red-50 border border-red-100 rounded-sm px-1.5 py-0.2" aria-label="Delay status">
                    DELAY
                  </span>
                )}
                {trans.status === "congested" && (
                  <span className="inline-flex items-center text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-100 rounded-sm px-1.5 py-0.2" aria-label="Congested status">
                    BUSY
                  </span>
                )}
              </div>
              
              {/* Wait Time Indicator */}
              <div className="flex items-center gap-4 mt-2 text-xs text-gray-500 font-medium">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-gray-400" /> Wait time: <strong>{trans.waitTimeMin} mins</strong>
                </span>
                <span>
                  Cap: {trans.capacityPercent}%
                </span>
              </div>
            </div>

            {/* Capacity Radial Indicator representation */}
            <div className="text-right">
              <div className="text-xs font-bold text-gray-900">{trans.waitTimeMin}m</div>
              <div className="w-16 bg-gray-200 h-1 rounded-full overflow-hidden mt-1.5">
                <div 
                  className={`h-full ${trans.capacityPercent > 85 ? "bg-red-500" : (trans.capacityPercent > 65 ? "bg-amber-500" : "bg-emerald-500")}`}
                  style={{ width: `${trans.capacityPercent}%` }}
                ></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
