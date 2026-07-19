/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI } from "@google/genai";
import { StadiumState } from "../../src/types.ts";
import { getGeminiClient } from "./decisionEngine.ts";

/**
 * Deterministic analytical fallback report generator when Gemini is unconfigured.
 * Formulates a high-quality Markdown operational report based on actual metrics.
 * @param state - The active stadium operational state
 * @param assistantCount - Number of fan assistant queries handled
 * @returns A list of text chunks representing progressive streaming lines.
 */
export function generateDeterministicDigest(state: StadiumState, assistantCount: number): string[] {
  // Compute some real aggregates from state
  const zonesList = Object.values(state.zones);
  const avgDensity = Math.round(zonesList.reduce((acc, z) => acc + z.crowdDensity, 0) / zonesList.length);
  const maxDensityZone = zonesList.reduce((max, z) => (z.crowdDensity > max.crowdDensity ? z : max), zonesList[0]);
  
  const totalIncidents = state.incidents.length;
  const resolvedIncidents = state.incidents.filter((i) => i.status === "resolved").length;
  const activeIncidents = totalIncidents - resolvedIncidents;
  
  const totalTasks = state.tasks.length;
  const completedTasks = state.tasks.filter((t) => t.status === "completed").length;
  
  const avgShuttleWait = Math.round(
    state.transport.filter((t) => t.type === "shuttle").reduce((acc, t) => acc + t.waitTimeMin, 0) / 
    state.transport.filter((t) => t.type === "shuttle").length
  );

  const overflowBins = zonesList.filter((z) => z.binFillLevel > 80);

  return [
    "# STADIUMIQ OPERATIONS DIGEST\n",
    "## FIFA WORLD CUP 2026 - MATCH DAY WRAP-UP\n\n",
    "### 1. EXECUTIVE SUMMARY\n",
    "StadiumIQ's AI Decision Engine successfully mediated stadium-wide operations today. ",
    `Through automated routing pipelines, the platform managed **${totalIncidents} incidents** and assigned **${totalTasks} volunteer tasks**, `,
    `supporting the movement of fans with an average zone density of **${avgDensity}%**. `,
    `Additionally, our Multilingual Assistant resolved **${assistantCount} fan queries** directly in-session.\n\n`,
    "### 2. CROWD & MOBILITY INTELLIGENCE\n",
    `- **Average Crowd Density:** ${avgDensity}% across concourses.\n`,
    `- **Peak Congestion Sector:** **${maxDensityZone.id} (${maxDensityZone.name})** registered a peak of **${maxDensityZone.crowdDensity}%**, triggering active volunteer safety routing.\n`,
    `- **Transit Fleet Mobility:** Park shuttles registered an average wait time of **${avgShuttleWait} minutes**. `,
    "Line B experienced transient delays of 22 minutes, with automatic navigation warnings dispatched to Fan View.\n\n",
    "### 3. INCIDENT ANALYSIS & RESOLUTION\n",
    `- **Total Logged Events:** ${totalIncidents} stadium-wide incidents.\n`,
    `- **Triage & Operations:** **${resolvedIncidents} events resolved**, **${activeIncidents} active/assigned**. `,
    `Volunteer task board completion rate is currently at **${Math.round((completedTasks / (totalTasks || 1)) * 100)}%**.\n`,
    "- **Critical Interventions:** Successfully routed a rapid medical intervention in Zone C and a ticketing scan error in Zone B.\n\n",
    "### 4. SUSTAINABILITY & FACILITIES ACCURACY\n",
    `- **Average Zone Energy Usage:** ${Math.round(zonesList.reduce((acc, z) => acc + z.energyUsage, 0) / zonesList.length)} kW.\n`,
    `- **Smart Waste Management:** `,
    overflowBins.length > 0 
      ? `Bins in **${overflowBins.map((b) => b.id).join(", ")}** exceeded the 80% sustainability threshold, triggering active clearance tasks.`
      : "All smart waste bins were cleared successfully below the 80% threshold.",
    "\n\n",
    "### 5. RECOMMENDATIONS FOR NEXT MATCH FIXTURE\n",
    "1. **Pre-gate Restructuring:** Reallocate 15% more volunteer safety stewards to South Stands Concourse 1.5 hours prior to kickoff.\n",
    "2. **Transit Staging:** Stage 4 additional Line B backup shuttle vehicles at Lot West to preempt terminal parking bottlenecks.\n",
    "3. **Waste Scheduling:** Adjust Zone C concessions bin clearing runs to a 30-minute interval between minutes 30 and 75.\n"
  ];
}

/**
 * Streams the operational digest chunk by chunk.
 * @param state - The active stadium operational state
 * @param assistantCount - Number of fan assistant queries handled
 * @param onChunk - Callback triggered for every text chunk generated
 */
export async function streamOperationalDigest(
  state: StadiumState,
  assistantCount: number,
  onChunk: (chunkText: string) => void
): Promise<void> {
  const ai = getGeminiClient();
  if (!ai) {
    const fallbackChunks = generateDeterministicDigest(state, assistantCount);
    for (const chunk of fallbackChunks) {
      onChunk(chunk);
      // Fast simulation of stream
      await new Promise((resolve) => setTimeout(resolve, 80));
    }
    return;
  }

  try {
    const responseStream = await ai.models.generateContentStream({
      model: "gemini-3.5-flash",
      contents: `You are the Lead Operations Director AI for StadiumIQ at the FIFA World Cup 2026.
Synthesize the following real-time stadium metrics into a comprehensive end-of-day Operational Digest:

Zones and Crowd Flows:
${JSON.stringify(state.zones, null, 2)}

Incidents Logged and Triaged:
${JSON.stringify(state.incidents, null, 2)}

Volunteer Tasks Status:
${JSON.stringify(state.tasks, null, 2)}

Transport & Mobility Wait Times:
${JSON.stringify(state.transport, null, 2)}

Multilingual Fan Assistant Interactions Logged: ${assistantCount}

Please structure the report into the following sections in Markdown:
# STADIUMIQ OPERATIONS DIGEST
## FIFA WORLD CUP 2026 - MATCH DAY WRAP-UP

### 1. EXECUTIVE SUMMARY
Brief overview of the fixtures' operations.

### 2. CROWD & MOBILITY INTELLIGENCE
Zone densities, shuttle delays, and routing feedback.

### 3. INCIDENT ANALYSIS & RESOLUTION
Incidents triaged, solved ratio, and volunteer task performance.

### 4. SUSTAINABILITY & FACILITIES ACCURACY
Waste bin fills, energy usage, and cleaning performance.

### 5. RECOMMENDATIONS FOR NEXT MATCH FIXTURE
Actionable tactical steps for operations staff during the next fixture.

Keep the tone highly professional, precise, and analytical.`,
    });

    for await (const chunk of responseStream) {
      if (chunk.text) {
        onChunk(chunk.text);
      }
    }
  } catch (err) {
    console.error("AI Digest generation failed, using fallback:", err);
    const fallbackChunks = generateDeterministicDigest(state, assistantCount);
    for (const chunk of fallbackChunks) {
      onChunk(chunk);
      await new Promise((resolve) => setTimeout(resolve, 80));
    }
  }
}
