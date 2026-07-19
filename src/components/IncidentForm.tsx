/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Plus, RotateCw, Sparkles } from "lucide-react";
import { ZoneId } from "../types.ts";

interface IncidentFormProps {
  onAddIncident: (incident: { title: string; description: string; zone: ZoneId; type: string }) => Promise<void>;
}

export default function IncidentForm({ onAddIncident }: IncidentFormProps) {
  const [formTitle, setFormTitle] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formZone, setFormZone] = useState<ZoneId>("Zone A");
  const [formType, setFormType] = useState("maintenance");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionFeedback, setSubmissionFeedback] = useState<string | null>(null);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formDesc.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setSubmissionFeedback(null);

    try {
      await onAddIncident({
        title: formTitle.trim(),
        description: formDesc.trim(),
        zone: formZone,
        type: formType
      });
      setFormTitle("");
      setFormDesc("");
      setSubmissionFeedback("Successfully triaged! AI assigned volunteer task dispatched.");
      setTimeout(() => setSubmissionFeedback(null), 4000);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Triage failed. Rate limit exceeded or invalid fields.";
      setSubmissionFeedback(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="lg:col-span-4 bg-white rounded-xl shadow-xs border border-gray-100 p-6 flex flex-col h-[520px]" id="report-form-panel">
      <div>
        <h2 className="text-base font-bold text-gray-900 flex items-center gap-1.5">
          <Plus className="w-5 h-5 text-indigo-600" aria-hidden="true" />
          Manual Incident Triage Form
        </h2>
        <p className="text-[11px] text-gray-400 mb-4">Simulate operational telemetry on-demand</p>
      </div>

      <form onSubmit={handleFormSubmit} className="space-y-4 flex-1 flex flex-col">
        <div>
          <label htmlFor="incident-title-input" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Incident Title
          </label>
          <input
            id="incident-title-input"
            type="text"
            required
            value={formTitle}
            onChange={(e) => setFormTitle(e.target.value)}
            placeholder="e.g. Broken turnstile scanner gate #12"
            className="w-full bg-gray-50 border border-gray-200 rounded-lg py-2 px-3 text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500 font-semibold"
            disabled={isSubmitting}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="incident-zone-select" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Zone Sector
            </label>
            <select
              id="incident-zone-select"
              value={formZone}
              onChange={(e) => setFormZone(e.target.value as ZoneId)}
              className="w-full bg-gray-50 border border-gray-200 rounded-lg py-2 px-2 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              disabled={isSubmitting}
            >
              <option value="Zone A">Zone A (North Plaza)</option>
              <option value="Zone B">Zone B (East Stands)</option>
              <option value="Zone C">Zone C (South Stands)</option>
              <option value="Zone D">Zone D (VIP Lounge)</option>
              <option value="Zone E">Zone E (Staff Media)</option>
            </select>
          </div>

          <div>
            <label htmlFor="incident-type-select" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Action Category
            </label>
            <select
              id="incident-type-select"
              value={formType}
              onChange={(e) => setFormType(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-lg py-2 px-2 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              disabled={isSubmitting}
            >
              <option value="maintenance">Maintenance & Facilities</option>
              <option value="crowd_safety">Crowd Control & Safety</option>
              <option value="medical">Medical Assistance</option>
              <option value="ticketing">Ticketing / Ingress Scan</option>
            </select>
          </div>
        </div>

        <div className="flex-1 flex flex-col">
          <label htmlFor="incident-desc-textarea" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Detailed Incident Description
          </label>
          <textarea
            id="incident-desc-textarea"
            required
            value={formDesc}
            onChange={(e) => setFormDesc(e.target.value)}
            placeholder="Detail instructions for volunteer dispatch. e.g. scanner #4 is completely unresponsive, flashing orange. Needs physical override tool."
            className="w-full flex-1 bg-gray-50 border border-gray-200 rounded-lg py-2.5 px-3 text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500 resize-none font-medium leading-relaxed"
            disabled={isSubmitting}
          />
        </div>

        {submissionFeedback && (
          <div className={`p-2 rounded text-xs font-bold ${submissionFeedback.includes("failed") ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800"}`}>
            {submissionFeedback}
          </div>
        )}

        <button
          type="submit"
          disabled={!formTitle.trim() || !formDesc.trim() || isSubmitting}
          className="w-full py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
          id="submit-incident-btn"
        >
          {isSubmitting ? (
            <>
              <RotateCw className="w-4 h-4 animate-spin text-white" /> Classifying Incident...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" /> AI Triage & Dispatch Task
            </>
          )}
        </button>
      </form>
    </div>
  );
}
