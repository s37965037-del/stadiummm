/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Type } from "@google/genai";
import { ZoneId, PriorityLevel, IncidentType } from "../../src/types.ts";

export interface DecisionEvent {
  type: "incident_reported" | "crowd_alert" | "transport_delay" | "sustainability_alert";
  title: string;
  description: string;
  zone: ZoneId;
  metadata?: Record<string, unknown>;
}

export interface DecisionResult {
  priority: PriorityLevel;
  type: IncidentType;
  recommendedAction: string;
  routedTo: ("fan_notification" | "volunteer_task" | "ops_alert")[];
  title: string;
}

let aiInstance: GoogleGenAI | null = null;

/**
 * Lazily initializes and returns the Gemini client.
 * Returns null if the API key is not configured.
 */
export function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === "MY_GEMINI_API_KEY" || key.trim() === "") {
    return null;
  }
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiInstance;
}

/**
 * Deterministic rule-based decision engine fallback.
 * @param event - The input event to classify
 * @returns Standard triage recommendations
 */
export function runFallbackEngine(event: DecisionEvent): DecisionResult {
  const desc = event.description.toLowerCase() + " " + event.title.toLowerCase();

  if (event.type === "incident_reported") {
    // Medical triage
    if (desc.includes("heart") || desc.includes("unconscious") || desc.includes("breathing") || desc.includes("injury") || desc.includes("medical") || desc.includes("hurt")) {
      return {
        priority: "critical",
        type: "medical",
        recommendedAction: `Alert medical team in ${event.zone}. Dispatch a volunteer immediately to guide paramedics.`,
        routedTo: ["ops_alert", "volunteer_task"],
        title: event.title,
      };
    }
    // Security triage
    if (desc.includes("fight") || desc.includes("theft") || desc.includes("security") || desc.includes("unauthorized") || desc.includes("trespass") || desc.includes("confrontation")) {
      return {
        priority: "critical",
        type: "security",
        recommendedAction: `Alert Zone Security Supervisor for ${event.zone}. Dispatch nearby personnel to monitor from a safe distance.`,
        routedTo: ["ops_alert"],
        title: event.title,
      };
    }
    // Crowd congestion incident
    if (desc.includes("crowd") || desc.includes("blocked") || desc.includes("stuck") || desc.includes("congested") || desc.includes("overflow") || desc.includes("gate")) {
      return {
        priority: "high",
        type: "crowd",
        recommendedAction: `Deploy crowd safety marshals to ${event.zone}. Redirect fans to alternative paths.`,
        routedTo: ["ops_alert", "volunteer_task", "fan_notification"],
        title: event.title,
      };
    }
    // Maintenance issues
    return {
      priority: desc.includes("leak") || desc.includes("flood") || desc.includes("spill") ? "medium" : "low",
      type: "maintenance",
      recommendedAction: `Notify stadium facilities team to handle maintenance in ${event.zone}. Dispatch volunteers to place warning cones if wet.`,
      routedTo: ["ops_alert", "volunteer_task"],
      title: event.title,
    };
  }

  if (event.type === "crowd_alert") {
    const density = typeof event.metadata?.density === "number" ? event.metadata.density : 50;
    if (density > 85) {
      return {
        priority: "critical",
        type: "crowd",
        recommendedAction: `CRITICAL CONGESTION: Restrict entry to ${event.zone}. Update Fan View Map and suggest alternate routes immediately. Dispatch volunteer marshals.`,
        routedTo: ["ops_alert", "volunteer_task", "fan_notification"],
        title: `Crowd Alert: ${event.zone} Density at ${density}%`,
      };
    } else if (density > 70) {
      return {
        priority: "high",
        type: "crowd",
        recommendedAction: `HEAVY CROWD: Monitor ingress pathways in ${event.zone}. Send caution alert to on-duty volunteers.`,
        routedTo: ["ops_alert", "volunteer_task"],
        title: `Crowd Alert: Heavy Flow in ${event.zone} (${density}%)`,
      };
    } else {
      return {
        priority: "low",
        type: "crowd",
        recommendedAction: `Normal crowd flow in ${event.zone}. Continue routine monitoring.`,
        routedTo: ["ops_alert"],
        title: `Crowd Alert: Normal Flow (${density}%)`,
      };
    }
  }

  if (event.type === "transport_delay") {
    const delay = typeof event.metadata?.waitTimeMin === "number" ? event.metadata.waitTimeMin : 10;
    if (delay > 20) {
      return {
        priority: "high",
        type: "maintenance",
        recommendedAction: `TRANSPORT ALERT: Shuttles experiencing delays over ${delay} mins. Notify fans in Fan View and suggest public transit alternatives.`,
        routedTo: ["fan_notification", "ops_alert"],
        title: `${event.title} - ${delay}min Delay`,
      };
    } else {
      return {
        priority: "medium",
        type: "maintenance",
        recommendedAction: `Monitor transport queue times. Minor shuttle delay reported.`,
        routedTo: ["ops_alert"],
        title: `${event.title} - Minor Delay`,
      };
    }
  }

  if (event.type === "sustainability_alert") {
    const fillLevel = typeof event.metadata?.fillLevel === "number" ? event.metadata.fillLevel : 50;
    if (fillLevel > 80) {
      return {
        priority: "high",
        type: "maintenance",
        recommendedAction: `SUSTAINABILITY: Waste bins in ${event.zone} are at ${fillLevel}% capacity. Dispatch volunteer cleanup patrol immediately.`,
        routedTo: ["volunteer_task", "ops_alert"],
        title: `Bin Alert: Waste Bin Full in ${event.zone}`,
      };
    } else {
      return {
        priority: "low",
        type: "maintenance",
        recommendedAction: `Routine check scheduled. Bins at ${fillLevel}% in ${event.zone}.`,
        routedTo: ["ops_alert"],
        title: `Bin Alert: Normal Level`,
      };
    }
  }

  // Final catch-all
  return {
    priority: "low",
    type: "maintenance",
    recommendedAction: "Log incident and monitor status during regular cycles.",
    routedTo: ["ops_alert"],
    title: event.title || "Operations Event",
  };
}

/**
 * Main AI Decision Engine logic pipeline.
 * Classifies, prioritizes, recommends actions, and routes events.
 * @param event - The input event
 * @returns AI or fallback triage result
 */
export async function runDecisionEngine(event: DecisionEvent): Promise<DecisionResult> {
  const ai = getGeminiClient();
  if (!ai) {
    return runFallbackEngine(event);
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `You are the core AI Decision Engine for StadiumIQ, the World Cup 2026 operations hub.
Analyze and triage the following event:
Event Type: ${event.type}
Title: ${event.title}
Description: ${event.description}
Zone: ${event.zone}
Metadata: ${JSON.stringify(event.metadata || {})}

Return a valid JSON object matching the requested schema. Make the recommendation highly specific to a World Cup context.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            priority: {
              type: Type.STRING,
              enum: ["low", "medium", "high", "critical"],
              description: "The operational priority level.",
            },
            type: {
              type: Type.STRING,
              enum: ["crowd", "medical", "maintenance", "security"],
              description: "The triage type category.",
            },
            recommendedAction: {
              type: Type.STRING,
              description: "Actionable recommendation for staff/volunteers or notice for fans.",
            },
            routedTo: {
              type: Type.ARRAY,
              items: {
                type: Type.STRING,
                enum: ["fan_notification", "volunteer_task", "ops_alert"],
              },
              description: "Who should receive this alert: fans, volunteers, or operations managers.",
            },
            title: {
              type: Type.STRING,
              description: "A short, concise action title.",
            },
          },
          required: ["priority", "type", "recommendedAction", "routedTo", "title"],
        },
      },
    });

    const text = response.text?.trim() || "";
    if (!text) {
      return runFallbackEngine(event);
    }

    const data = JSON.parse(text) as DecisionResult;
    // Validate types to ensure schema conformity
    if (
      ["low", "medium", "high", "critical"].includes(data.priority) &&
      ["crowd", "medical", "maintenance", "security"].includes(data.type) &&
      Array.isArray(data.routedTo) &&
      typeof data.recommendedAction === "string" &&
      typeof data.title === "string"
    ) {
      return data;
    }

    return runFallbackEngine(event);
  } catch (err) {
    console.error("Decision Engine failed, using fallback:", err);
    return runFallbackEngine(event);
  }
}
