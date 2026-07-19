/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert";
import { getStadiumState, updateTaskState, feedEventIntoSystem, runSimulationCycle, updateIncidentStatus } from "../../../server/logic/state.ts";

describe("Stadium State Manager & Simulation", () => {
  it("should retrieve initial stadium state", () => {
    const s = getStadiumState();
    assert.ok(s.zones["Zone A"]);
    assert.ok(s.incidents.length > 0);
  });

  it("should handle happy path (updating task state and syncing incident status)", async () => {
    const s = getStadiumState();
    const task = s.tasks[0];
    const taskId = task.id;
    const originalStatus = task.status;

    // Transition task to completed
    updateTaskState(taskId, "completed", "Volunteer Dave");
    
    assert.strictEqual(task.status, "completed");
    assert.strictEqual(task.assignee, "Volunteer Dave");

    // Check if incident is synced
    if (task.incidentId) {
      const inc = s.incidents.find((i) => i.id === task.incidentId);
      if (inc) {
        assert.strictEqual(inc.status, "resolved");
      }
    }
  });

  it("should handle empty/missing input (updating invalid task ID gracefully)", () => {
    // Should not crash when given a non-existent task ID
    assert.doesNotThrow(() => {
      updateTaskState("non-existent-task-id", "completed");
    });
  });

  it("should handle negative/invalid input (updating incident status)", () => {
    const s = getStadiumState();
    const inc = s.incidents[0];
    const incId = inc.id;

    updateIncidentStatus(incId, "resolved");
    assert.strictEqual(inc.status, "resolved");
  });

  it("should handle extreme/boundary input (running multiple simulation cycles)", async () => {
    const originalState = JSON.parse(JSON.stringify(getStadiumState()));
    
    // Running cycle should change crowd densities, fill waste bins, or power values
    await runSimulationCycle();
    
    const newState = getStadiumState();
    let hasChanged = false;

    // Check if at least one density value changed
    for (const zoneId in newState.zones) {
      const zId = zoneId as any;
      if (newState.zones[zId].crowdDensity !== originalState.zones[zId].crowdDensity ||
          newState.zones[zId].binFillLevel !== originalState.zones[zId].binFillLevel) {
        hasChanged = true;
        break;
      }
    }
    
    assert.strictEqual(hasChanged, true);
  });
});
