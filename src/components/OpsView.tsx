/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { 
  Users, 
  AlertOctagon, 
  Trash2, 
  Zap, 
  Activity, 
  Plus, 
  UserCheck, 
  RotateCw, 
  CheckCircle2, 
  Clock, 
  Sparkles, 
  Flame, 
  ShieldAlert,
  ArrowRight
} from "lucide-react";
import { StadiumState, Incident, VolunteerTask, ZoneId } from "../types.ts";
import TelemetryGrid from "./TelemetryGrid.tsx";
import IncidentForm from "./IncidentForm.tsx";

interface OpsViewProps {
  state: StadiumState;
  onRefresh: () => void;
  onUpdateTask: (id: string, status: "pending" | "ongoing" | "completed", assignee?: string) => void;
  onAddIncident: (incident: { title: string; description: string; zone: ZoneId; type: string }) => Promise<void>;
}

export default function OpsView({ state, onRefresh, onUpdateTask, onAddIncident }: OpsViewProps) {
  // Filter state for incidents
  const [incidentFilter, setIncidentFilter] = useState<"all" | "active" | "resolved">("all");

  // Volunteer name suggestions
  const volunteerNames = ["Volunteer Dave", "Volunteer Maria", "Volunteer Kenji", "Volunteer Fatima", "Volunteer Chloe"];

  // Filter incidents list
  const filteredIncidents = state.incidents.filter((inc) => {
    if (incidentFilter === "active") return inc.status !== "resolved";
    if (incidentFilter === "resolved") return inc.status === "resolved";
    return true;
  });

  return (
    <div className="space-y-8 text-gray-900" id="ops-view-container">
      
      {/* 1. Zone Telemetry Grid & Heatmap */}
      <TelemetryGrid state={state} onRefresh={onRefresh} />

      {/* 2. Incident Queue & Manual Triage Form Wrapper */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Incident Live Triage Feed (8 Cols) */}
        <div className="lg:col-span-8 bg-white rounded-xl shadow-xs border border-gray-100 p-6 flex flex-col h-[520px]" id="incidents-panel">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4 mb-4">
            <div>
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <AlertOctagon className="w-5 h-5 text-red-600" aria-hidden="true" />
                Live Incident Triage Queue
              </h2>
              <p className="text-[11px] text-gray-400">Classified & prioritized by the AI Decision Engine</p>
            </div>

            {/* Filter buttons */}
            <div className="flex items-center bg-gray-50 rounded-lg p-1 border border-gray-200 text-xs font-semibold">
              <button 
                onClick={() => setIncidentFilter("all")} 
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${incidentFilter === "all" ? "bg-white text-gray-900 shadow-2xs" : "text-gray-500"}`}
              >
                All
              </button>
              <button 
                onClick={() => setIncidentFilter("active")} 
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${incidentFilter === "active" ? "bg-white text-gray-900 shadow-2xs" : "text-gray-500"}`}
              >
                Active
              </button>
              <button 
                onClick={() => setIncidentFilter("resolved")} 
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${incidentFilter === "resolved" ? "bg-white text-gray-900 shadow-2xs" : "text-gray-500"}`}
              >
                Resolved
              </button>
            </div>
          </div>

          {/* Incidents Table-card queue */}
          <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-sm scroll-smooth" role="region" aria-label="Incident feed">
            {filteredIncidents.length === 0 ? (
              <div className="text-center py-16 text-gray-400 font-medium">
                No matching stadium incidents. Operational green status.
              </div>
            ) : (
              filteredIncidents.map((inc) => {
                const priorityStyles = 
                  inc.priority === "critical" ? "bg-red-500 text-white" :
                  inc.priority === "high" ? "bg-orange-500 text-white" :
                  inc.priority === "medium" ? "bg-amber-400 text-gray-950" :
                  "bg-blue-500 text-white";

                return (
                  <div 
                    key={inc.id}
                    className="p-4 bg-gray-50 border border-gray-150 rounded-xl transition-all hover:bg-gray-100 flex flex-col md:flex-row md:items-start md:justify-between gap-4 shadow-3xs"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Zone Indicator */}
                        <span className="text-[9px] font-mono font-extrabold px-1.5 py-0.2 bg-white border border-gray-200 text-gray-700 rounded-sm">
                          {inc.zone}
                        </span>
                        
                        {/* Priority Badge */}
                        <span className={`text-[9px] font-extrabold px-2 py-0.2 rounded-sm tracking-wider uppercase ${priorityStyles}`}>
                          {inc.priority}
                        </span>

                        {/* Status Icon Indicator */}
                        <span className={`text-[10px] font-bold ${inc.status === "resolved" ? "text-emerald-700" : "text-amber-700"}`}>
                          ● {inc.status.toUpperCase()}
                        </span>
                      </div>

                      <h3 className="font-bold text-gray-900 text-sm leading-snug">{inc.title}</h3>
                      <p className="text-xs text-gray-500 leading-relaxed max-w-2xl">{inc.description}</p>
                      
                      {/* AI recommendation details */}
                      {inc.recommendedAction && (
                        <div className="mt-2 text-xs bg-indigo-50/50 border border-indigo-100/50 rounded-lg p-2.5">
                          <div className="font-bold text-indigo-900 flex items-center gap-1 mb-1">
                            <Sparkles className="w-3.5 h-3.5 text-indigo-600 animate-pulse" />
                            AI Recommended Action Flow:
                          </div>
                          <p className="text-[11px] text-indigo-800 leading-relaxed">{inc.recommendedAction}</p>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-2 shrink-0 justify-end md:items-end font-medium">
                      <span className="text-[10px] font-mono text-gray-400">
                        {new Date(inc.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Manual Incident Report & Triage Component */}
        <IncidentForm onAddIncident={onAddIncident} />
      </div>

      {/* 3. Volunteer Kanban Task Assignment Board */}
      <section className="bg-white rounded-xl shadow-xs border border-gray-100 p-6" id="volunteer-tasks-section">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-4">
          <div>
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-1.5">
              <UserCheck className="w-5 h-5 text-indigo-600" aria-hidden="true" />
              Volunteer Kanban Task Board & Assignments
            </h2>
            <p className="text-[11px] text-gray-400">Manage volunteer workflows dispatched by the AI Decision Engine</p>
          </div>
          
          <span className="bg-indigo-50 text-indigo-800 text-xs font-bold px-2 py-0.5 rounded-sm">
            {state.tasks.filter(t => t.status !== "completed").length} Tasks Pending
          </span>
        </div>

        {/* Three Columns layout: Pending, In Progress, Completed */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* COLUMN 1: PENDING */}
          <div className="bg-gray-50/50 border border-gray-150 rounded-xl p-4 flex flex-col min-h-[300px]">
            <h3 className="text-xs font-bold uppercase text-gray-500 tracking-wider flex items-center justify-between mb-4">
              <span>Pending AI Dispatch</span>
              <span className="bg-gray-200 text-gray-700 text-[10px] px-2 py-0.2 rounded-full font-mono">
                {state.tasks.filter((t) => t.status === "pending").length}
              </span>
            </h3>

            <div className="space-y-3 flex-1 overflow-y-auto">
              {state.tasks.filter((t) => t.status === "pending").map((task) => (
                <div key={task.id} className="p-3 bg-white border border-gray-200 rounded-lg shadow-3xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-mono font-extrabold px-1 bg-gray-50 rounded-sm">
                      {task.id}
                    </span>
                    <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-sm uppercase ${task.priority === "critical" ? "bg-red-500 text-white" : "bg-amber-100 text-amber-800"}`}>
                      {task.priority}
                    </span>
                  </div>

                  <h4 className="text-xs font-bold text-gray-900">{task.title}</h4>
                  <p className="text-[11px] text-gray-500 leading-relaxed">{task.description}</p>

                  <div className="pt-2 border-t border-gray-100 flex flex-col gap-2">
                    {/* Volunteer Assignee dropdown */}
                    <div className="flex items-center gap-1 text-[10px]">
                      <span className="text-gray-400 font-semibold">Assignee:</span>
                      <select
                        onChange={(e) => onUpdateTask(task.id, "ongoing", e.target.value)}
                        className="bg-gray-50 border border-gray-200 rounded-sm text-[10px] py-0.5 px-1 font-semibold"
                        defaultValue=""
                      >
                        <option value="" disabled>Select Volunteer</option>
                        {volunteerNames.map((name) => (
                          <option key={name} value={name}>{name}</option>
                        ))}
                      </select>
                    </div>

                    {/* Simple progression buttons */}
                    <button
                      onClick={() => onUpdateTask(task.id, "ongoing", task.assignee || "Volunteer General")}
                      className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 text-left flex items-center gap-0.5"
                    >
                      Start Task <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* COLUMN 2: IN PROGRESS */}
          <div className="bg-gray-50/50 border border-gray-150 rounded-xl p-4 flex flex-col min-h-[300px]">
            <h3 className="text-xs font-bold uppercase text-gray-500 tracking-wider flex items-center justify-between mb-4">
              <span>In Action Flow</span>
              <span className="bg-amber-100 text-amber-800 text-[10px] px-2 py-0.2 rounded-full font-mono">
                {state.tasks.filter((t) => t.status === "ongoing").length}
              </span>
            </h3>

            <div className="space-y-3 flex-1 overflow-y-auto">
              {state.tasks.filter((t) => t.status === "ongoing").map((task) => (
                <div key={task.id} className="p-3 bg-white border border-gray-200 rounded-lg shadow-3xs space-y-3 border-l-3 border-l-amber-500">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-mono font-extrabold px-1 bg-gray-50 rounded-sm">
                      {task.id}
                    </span>
                    <span className="text-[9px] font-semibold text-gray-500 flex items-center gap-0.5">
                      <Clock className="w-3 h-3 text-amber-500 animate-pulse" /> In-Route
                    </span>
                  </div>

                  <h4 className="text-xs font-bold text-gray-900">{task.title}</h4>
                  <p className="text-[11px] text-gray-500 leading-relaxed">{task.description}</p>

                  <div className="pt-2 border-t border-gray-100 space-y-2 text-[10px] font-semibold">
                    <div className="text-gray-700 bg-amber-50 rounded p-1">
                      🧑‍✈️ **Assignee:** {task.assignee || "Volunteer Assigned"}
                    </div>
                    
                    <button
                      onClick={() => onUpdateTask(task.id, "completed")}
                      className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-[10px] flex items-center justify-center gap-1 uppercase transition-all cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Mark Resolved
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* COLUMN 3: COMPLETED */}
          <div className="bg-gray-50/50 border border-gray-150 rounded-xl p-4 flex flex-col min-h-[300px]">
            <h3 className="text-xs font-bold uppercase text-gray-500 tracking-wider flex items-center justify-between mb-4">
              <span>Resolved / Safe Status</span>
              <span className="bg-emerald-100 text-emerald-800 text-[10px] px-2 py-0.2 rounded-full font-mono">
                {state.tasks.filter((t) => t.status === "completed").length}
              </span>
            </h3>

            <div className="space-y-3 flex-1 overflow-y-auto">
              {state.tasks.filter((t) => t.status === "completed").map((task) => (
                <div key={task.id} className="p-3 bg-white border border-gray-200 rounded-lg shadow-3xs opacity-80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-mono font-extrabold px-1 bg-gray-50 rounded-sm">
                      {task.id}
                    </span>
                    <span className="text-[9px] font-bold text-emerald-700 flex items-center gap-0.5">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Complete
                    </span>
                  </div>

                  <h4 className="text-xs font-bold text-gray-900 line-through decoration-gray-400">{task.title}</h4>
                  <div className="text-[10px] text-gray-500 bg-gray-50 rounded p-1">
                    Resolved by **{task.assignee || "General Steward"}**
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </section>

    </div>
  );
}
