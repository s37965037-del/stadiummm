/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { StadiumState, ZoneId, ZoneState, Incident, VolunteerTask, TransportInfo, FanNotification } from "../../src/types.ts";
import { runDecisionEngine, DecisionEvent } from "./decisionEngine.ts";

// Global in-memory state
let state: StadiumState = {
  zones: {
    "Zone A": {
      id: "Zone A",
      name: "Main Entrance & Plaza",
      crowdDensity: 45,
      binFillLevel: 30,
      energyUsage: 120,
      status: "normal",
      isAccessible: true,
      sensoryFriendly: true,
    },
    "Zone B": {
      id: "Zone B",
      name: "North Stands & Concourse",
      crowdDensity: 65,
      binFillLevel: 55,
      energyUsage: 95,
      status: "normal",
      isAccessible: true,
      sensoryFriendly: false,
    },
    "Zone C": {
      id: "Zone C",
      name: "South Stands & Food Court",
      crowdDensity: 82,
      binFillLevel: 75,
      energyUsage: 140,
      status: "congested",
      isAccessible: false,
      sensoryFriendly: false,
    },
    "Zone D": {
      id: "Zone D",
      name: "East Premium Lounge & VIP",
      crowdDensity: 50,
      binFillLevel: 25,
      energyUsage: 180,
      status: "normal",
      isAccessible: true,
      sensoryFriendly: true,
    },
    "Zone E": {
      id: "Zone E",
      name: "West Media Tribune & Staff",
      crowdDensity: 35,
      binFillLevel: 40,
      energyUsage: 80,
      status: "normal",
      isAccessible: true,
      sensoryFriendly: false,
    },
  },
  incidents: [
    {
      id: "inc-1",
      title: "Spilled Soda near concessions",
      type: "maintenance",
      zone: "Zone C",
      description: "Large liquid spill creating a slip hazard near concession stall #4.",
      priority: "medium",
      status: "triaged",
      timestamp: Date.now() - 30 * 60 * 1000,
      recommendedAction: "Dispatch cleaning team. Set up caution cones around the area.",
      routedTo: ["volunteer_task", "ops_alert"],
    },
    {
      id: "inc-2",
      title: "Lost Ticket Barrier Access",
      type: "crowd",
      zone: "Zone B",
      description: "Turnstile #12 is failing to read mobile barcodes. Crowd bottleneck forming.",
      priority: "high",
      status: "assigned",
      timestamp: Date.now() - 15 * 60 * 1000,
      recommendedAction: "Dispatch gates volunteer to manually check tickets. Notify security to assist with line queuing.",
      routedTo: ["volunteer_task", "ops_alert"],
    },
  ],
  tasks: [
    {
      id: "task-1",
      title: "Clear Concessions Liquid Hazard",
      description: "Clean the large liquid spill near stall #4 to prevent slips.",
      zone: "Zone C",
      priority: "medium",
      status: "ongoing",
      assignee: "Volunteer Maria",
      incidentId: "inc-1",
      timestamp: Date.now() - 25 * 60 * 1000,
    },
    {
      id: "task-2",
      title: "Gate B12 Manual Scan Setup",
      description: "Manually verify bar codes at Gate Turnstile #12 until maintenance arrives.",
      zone: "Zone B",
      priority: "high",
      status: "ongoing",
      assignee: "Volunteer John",
      incidentId: "inc-2",
      timestamp: Date.now() - 10 * 60 * 1000,
    },
  ],
  transport: [
    {
      id: "trans-1",
      name: "Metro Station Shuttle (Line A)",
      type: "shuttle",
      status: "operating",
      waitTimeMin: 8,
      capacityPercent: 70,
    },
    {
      id: "trans-2",
      name: "Express Terminal Parking Shuttle (Line B)",
      type: "shuttle",
      status: "delayed",
      waitTimeMin: 22,
      capacityPercent: 95,
    },
    {
      id: "trans-3",
      name: "Central Stadium Rail Link (Metro)",
      type: "metro",
      status: "operating",
      waitTimeMin: 4,
      capacityPercent: 60,
    },
    {
      id: "trans-4",
      name: "West Parking Lot Access (P4)",
      type: "parking",
      status: "congested",
      waitTimeMin: 15,
      capacityPercent: 88,
    },
  ],
  notifications: [
    {
      id: "notif-1",
      title: "Shuttle Delays (Line B)",
      message: "Line B Shuttles are delayed due to high traffic near terminal parking. Expected waits are currently 22 minutes.",
      timestamp: Date.now() - 12 * 60 * 1000,
      severity: "warning",
    },
  ],
};

/**
 * Returns the current stadium operational state.
 */
export function getStadiumState(): StadiumState {
  return state;
}

/**
 * Feeds a new event into the system through the decision engine.
 * @param event - The decision event to process
 */
export async function feedEventIntoSystem(event: DecisionEvent): Promise<Incident> {
  const result = await runDecisionEngine(event);
  const incidentId = `inc-${Math.random().toString(36).slice(2, 9)}`;

  const newIncident: Incident = {
    id: incidentId,
    title: result.title,
    type: result.type,
    zone: event.zone,
    description: event.description,
    priority: result.priority,
    status: result.routedTo.includes("volunteer_task") ? "assigned" : "triaged",
    timestamp: Date.now(),
    recommendedAction: result.recommendedAction,
    routedTo: result.routedTo,
  };

  state.incidents.unshift(newIncident);

  // If routed to volunteer, create a volunteer task automatically
  if (result.routedTo.includes("volunteer_task")) {
    const taskId = `task-${Math.random().toString(36).slice(2, 9)}`;
    const newTask: VolunteerTask = {
      id: taskId,
      title: `Action: ${result.title}`,
      description: result.recommendedAction,
      zone: event.zone,
      priority: result.priority,
      status: "pending",
      assignee: null,
      incidentId: incidentId,
      timestamp: Date.now(),
    };
    state.tasks.unshift(newTask);
  }

  // If routed to fan notification, create a fan notification
  if (result.routedTo.includes("fan_notification")) {
    const notifId = `notif-${Math.random().toString(36).slice(2, 9)}`;
    const newNotif: FanNotification = {
      id: notifId,
      title: result.title,
      message: result.recommendedAction,
      timestamp: Date.now(),
      severity: result.priority === "critical" ? "error" : (result.priority === "high" ? "warning" : "info"),
      zone: event.zone,
    };
    state.notifications.unshift(newNotif);
  }

  return newIncident;
}

/**
 * Updates a volunteer task status or assignee.
 * @param taskId - ID of the task
 * @param status - Target status
 * @param assignee - Assignee name
 */
export function updateTaskState(taskId: string, status?: "pending" | "ongoing" | "completed", assignee?: string | null): void {
  const task = state.tasks.find((t) => t.id === taskId);
  if (task) {
    if (status !== undefined) task.status = status;
    if (assignee !== undefined) task.assignee = assignee;

    // Synchronize underlying incident status
    if (task.incidentId) {
      const incident = state.incidents.find((i) => i.id === task.incidentId);
      if (incident) {
        if (task.status === "completed") {
          incident.status = "resolved";
        } else if (task.status === "ongoing") {
          incident.status = "assigned";
        }
      }
    }
  }
}

/**
 * Manually updates an incident status (e.g. resolved).
 * @param incidentId - ID of the incident
 * @param status - Target status
 */
export function updateIncidentStatus(incidentId: string, status: "reported" | "triaged" | "assigned" | "resolved"): void {
  const incident = state.incidents.find((i) => i.id === incidentId);
  if (incident) {
    incident.status = status;
    // Sync task status if it exists
    const task = state.tasks.find((t) => t.incidentId === incidentId);
    if (task) {
      if (status === "resolved") {
        task.status = "completed";
      } else if (status === "assigned") {
        task.status = "ongoing";
      }
    }
  }
}

// Track triggered thresholds to avoid spamming alerts in the simulation
const triggeredAlerts = new Set<string>();

/**
 * Advances the simulator cycle. Slices / updates metrics randomly.
 * Pipes threshold breaches into the Decision Engine automatically.
 */
export async function runSimulationCycle(): Promise<void> {
  const zonesList: ZoneId[] = ["Zone A", "Zone B", "Zone C", "Zone D", "Zone E"];

  // 1. Update zone statistics
  for (const zoneId of zonesList) {
    const zone = state.zones[zoneId];

    // Change density by -5, 0, or +5 percentage points
    const densityChange = [ -5, 0, 5 ][Math.floor(Math.random() * 3)];
    zone.crowdDensity = Math.min(98, Math.max(10, zone.crowdDensity + densityChange));
    zone.status = zone.crowdDensity > 85 ? "critical" : (zone.crowdDensity > 70 ? "congested" : "normal");

    // Automatically trigger crowd alerts if threshold is crossed and not recently triggered
    const crowdAlertKey = `crowd-${zoneId}-${zone.status}`;
    if (zone.crowdDensity > 85 && !triggeredAlerts.has(crowdAlertKey)) {
      triggeredAlerts.add(crowdAlertKey);
      await feedEventIntoSystem({
        type: "crowd_alert",
        title: `Automatic Density Alert: ${zoneId}`,
        description: `${zoneId} density has risen to ${zone.crowdDensity}%, reaching heavy critical limits. Staff redirection necessary.`,
        zone: zoneId,
        metadata: { density: zone.crowdDensity },
      });
    }

    // Fill waste bins by +1 to +4 percent
    const fillChange = Math.floor(Math.random() * 4) + 1;
    zone.binFillLevel = Math.min(100, zone.binFillLevel + fillChange);

    const binAlertKey = `bin-${zoneId}-${zone.binFillLevel > 85}`;
    if (zone.binFillLevel > 85 && !triggeredAlerts.has(binAlertKey)) {
      triggeredAlerts.add(binAlertKey);
      await feedEventIntoSystem({
        type: "sustainability_alert",
        title: `Smart Bin Overflow: ${zoneId}`,
        description: `Sensors indicate waste bin fill level has exceeded threshold in ${zoneId} (${zone.binFillLevel}%).`,
        zone: zoneId,
        metadata: { fillLevel: zone.binFillLevel },
      });
    }

    // Small energy variance
    const energyChange = Math.floor(Math.random() * 11) - 5; // -5 to +5 kW
    zone.energyUsage = Math.max(50, zone.energyUsage + energyChange);
  }

  // 2. Update shuttle times
  for (const transport of state.transport) {
    const delayChange = [ -2, 0, 3 ][Math.floor(Math.random() * 3)];
    transport.waitTimeMin = Math.max(2, transport.waitTimeMin + delayChange);
    transport.capacityPercent = Math.min(100, Math.max(15, transport.capacityPercent + [ -5, 0, 5 ][Math.floor(Math.random() * 3)]));
    transport.status = transport.waitTimeMin > 20 ? "delayed" : (transport.capacityPercent > 85 ? "congested" : "operating");

    const transAlertKey = `trans-${transport.id}-${transport.status}`;
    if (transport.waitTimeMin > 20 && !triggeredAlerts.has(transAlertKey)) {
      triggeredAlerts.add(transAlertKey);
      await feedEventIntoSystem({
        type: "transport_delay",
        title: `${transport.name} Delay`,
        description: `${transport.name} is reporting heavy delays. Wait times are now approximately ${transport.waitTimeMin} minutes.`,
        zone: "Zone A", // Assume transport routes hub in outer entrance plaza Zone A
        metadata: { waitTimeMin: transport.waitTimeMin },
      });
    }
  }
}

// Setup simulation run interval on server start
let intervalId: NodeJS.Timeout | null = null;

export function startStateSimulation(intervalMs = 8000): void {
  if (intervalId) return;
  intervalId = setInterval(() => {
    runSimulationCycle().catch((err) => console.error("Simulation loop error:", err));
  }, intervalMs);
}

export function stopStateSimulation(): void {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
}
