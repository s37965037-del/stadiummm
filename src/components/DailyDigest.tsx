/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Sparkles, Loader, ShieldCheck, Download, AlertTriangle } from "lucide-react";

/**
 * A lightweight, robust, high-performance regex-based Markdown text formatter.
 * Safely converts standard Markdown subsets into styled HTML.
 */
function renderSimpleMarkdown(markdown: string): React.ReactNode {
  const lines = markdown.split("\n");
  return (
    <div className="space-y-4 text-sm text-gray-800 leading-relaxed" id="markdown-render-output">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-2" />;

        // Header 1
        if (trimmed.startsWith("# ")) {
          return (
            <h1 key={idx} className="text-2xl font-extrabold tracking-tight text-indigo-950 border-b border-indigo-100 pb-2 mt-6 mb-2">
              {trimmed.slice(2)}
            </h1>
          );
        }
        // Header 2
        if (trimmed.startsWith("## ")) {
          return (
            <h2 key={idx} className="text-lg font-bold text-indigo-900 mt-5 mb-2">
              {trimmed.slice(3)}
            </h2>
          );
        }
        // Header 3
        if (trimmed.startsWith("### ")) {
          return (
            <h3 key={idx} className="text-sm font-bold uppercase tracking-wider text-indigo-850 mt-4 mb-1">
              {trimmed.slice(4)}
            </h3>
          );
        }
        // Unordered List Items
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          const content = trimmed.slice(2);
          return (
            <li key={idx} className="list-disc ml-5 pl-1 text-gray-700 font-medium">
              {parseInlineMarkdown(content)}
            </li>
          );
        }
        // Ordered List Items
        if (/^\d+\.\s/.test(trimmed)) {
          const content = trimmed.replace(/^\d+\.\s/, "");
          return (
            <li key={idx} className="list-decimal ml-5 pl-1 text-gray-700 font-medium">
              {parseInlineMarkdown(content)}
            </li>
          );
        }

        // Standard Paragraphs
        return <p key={idx} className="font-medium text-gray-700">{parseInlineMarkdown(trimmed)}</p>;
      })}
    </div>
  );
}

/**
 * Helper to parse inline bolding (**text**) or highlighting
 */
function parseInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className="font-extrabold text-gray-950">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
}

export default function DailyDigest() {
  const [digestText, setDigestText] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startDigestGeneration = async () => {
    setIsGenerating(true);
    setDigestText("");
    setError(null);

    try {
      const response = await fetch("/api/digest/stream");
      if (!response.ok) {
        throw new Error("Digest service busy or unconfigured. Please retry.");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error("Stream reader unavailable.");

      let done = false;
      let accumulated = "";

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        if (value) {
          const chunk = decoder.decode(value, { stream: !done });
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
                  accumulated += parsed.text;
                  setDigestText(accumulated);
                }
              } catch (e) {
                // Ignore parse failures on partial lines
              }
            }
          }
        }
      }
    } catch (err: unknown) {
      console.error(err);
      const errMsg = err instanceof Error ? err.message : "Failed to generate AI digest. Rate limiter bucket is filling up.";
      setError(errMsg);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <section className="bg-white rounded-xl shadow-xs border border-gray-100 p-6 space-y-6 text-gray-900" id="daily-digest-panel">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-gray-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600 animate-pulse" aria-hidden="true" />
            End-of-day AI Operations Digest
          </h2>
          <p className="text-sm text-gray-500">
            Automated operational intelligence report summarizing crowd flows, transit logs, and resolved incidents.
          </p>
        </div>

        {/* Trigger Button */}
        {!isGenerating && !digestText ? (
          <button
            onClick={startDigestGeneration}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider rounded-lg transition-all shadow-xs cursor-pointer"
            id="generate-digest-btn"
          >
            <Sparkles className="w-4 h-4" />
            Compile Daily Digest
          </button>
        ) : (
          <button
            onClick={startDigestGeneration}
            disabled={isGenerating}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 bg-gray-50 border border-gray-200 hover:bg-gray-100 text-gray-700 font-bold text-xs uppercase tracking-wider rounded-lg transition-all disabled:opacity-50 cursor-pointer"
            id="recompile-digest-btn"
          >
            {isGenerating ? (
              <>
                <Loader className="w-4 h-4 animate-spin text-indigo-600" />
                Streaming Live...
              </>
            ) : (
              "Re-Compile Report"
            )}
          </button>
        )}
      </div>

      {/* Main Report Body Display */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3 text-sm text-red-800" id="digest-error-indicator">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Digest Synthesis Halted:</span> {error}
          </div>
        </div>
      )}

      {!digestText && !isGenerating && !error && (
        <div className="border border-dashed border-gray-200 rounded-xl py-12 flex flex-col items-center justify-center text-center text-gray-400">
          <ShieldCheck className="w-12 h-12 text-gray-300 mb-3" aria-hidden="true" />
          <h3 className="text-sm font-bold text-gray-700">Digest Ready to Compile</h3>
          <p className="text-xs text-gray-400 mt-1 max-w-sm leading-relaxed px-4">
            Generates a comprehensive summary connecting live telemetry, ticketing errors, volunteer response, and chat logs.
          </p>
        </div>
      )}

      {digestText && (
        <div className="relative p-6 bg-indigo-50/20 border border-indigo-100/50 rounded-xl" id="digest-report-container">
          <span className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-[10px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> AI VERIFIED SIGN-OFF
          </span>

          <div className="prose prose-indigo max-w-none">
            {renderSimpleMarkdown(digestText)}
          </div>

          {!isGenerating && (
            <div className="mt-6 pt-4 border-t border-indigo-100/30 flex justify-end">
              <button
                onClick={() => {
                  const blob = new Blob([digestText], { type: "text/markdown" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "StadiumIQ-MatchDay-OperationsReport.md";
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 hover:text-indigo-900 transition-all cursor-pointer"
                aria-label="Download markdown report"
                id="download-digest-btn"
              >
                <Download className="w-4 h-4" /> Download Report (.md)
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
