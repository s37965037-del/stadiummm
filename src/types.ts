/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ZoneId = "Zone A" | "Zone B" | "Zone C" | "Zone D" | "Zone E";

export interface ZoneState {
  id: ZoneId;
  name: string;
  crowdDensity: number; // 0 - 100
  binFillLevel: number; // 0 - 100
  energyUsage: number; // in kW
  status: "normal" | "congested" | "critical";
  isAccessible: boolean;
  sensoryFriendly: boolean;
}

export type IncidentType = "crowd" | "medical" | "maintenance" | "security";
export type PriorityLevel = "low" | "medium" | "high" | "critical";
export type IncidentStatus = "reported" | "triaged" | "assigned" | "resolved";

export interface Incident {
  id: string;
  title: string;
  type: IncidentType;
  zone: ZoneId;
  description: string;
  priority: PriorityLevel;
  status: IncidentStatus;
  timestamp: number;
  recommendedAction: string;
  routedTo: ("fan_notification" | "volunteer_task" | "ops_alert")[];
}

export type TaskStatus = "pending" | "ongoing" | "completed";

export interface VolunteerTask {
  id: string;
  title: string;
  description: string;
  zone: ZoneId;
  priority: PriorityLevel;
  status: TaskStatus;
  assignee: string | null; // e.g., "Volunteer Dave", null if unassigned
  incidentId?: string;
  timestamp: number;
}

export interface TransportInfo {
  id: string;
  name: string;
  type: "shuttle" | "parking" | "metro";
  status: "operating" | "delayed" | "congested";
  waitTimeMin: number;
  capacityPercent: number;
}

export interface FanNotification {
  id: string;
  title: string;
  message: string;
  timestamp: number;
  severity: "info" | "warning" | "error";
  zone?: ZoneId;
}

export interface ChatHistoryItem {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: number;
}

export interface StadiumState {
  zones: Record<ZoneId, ZoneState>;
  incidents: Incident[];
  tasks: VolunteerTask[];
  transport: TransportInfo[];
  notifications: FanNotification[];
}
