/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it } from "node:test";
import assert from "node:assert";
import { runFallbackEngine, runDecisionEngine } from "../../../server/logic/decisionEngine.ts";

describe("AI Decision Engine Logic", () => {
  describe("runFallbackEngine", () => {
    it("should handle happy path (normal maintenance incident)", () => {
      const result = runFallbackEngine({
        type: "incident_reported",
        title: "Spill in lobby",
        description: "A minor puddle of water near the entrance",
        zone: "Zone A",
      });
      assert.strictEqual(result.priority, "medium");
      assert.strictEqual(result.type, "maintenance");
      assert.ok(result.routedTo.includes("volunteer_task"));
    });

    it("should handle negative/invalid input (unrecognized types)", () => {
      const result = runFallbackEngine({
        type: "incident_reported",
        title: "Unknown anomaly",
        description: "Something weird in the corridors",
        zone: "Zone B",
      });
      // Should fall back to low-priority maintenance
      assert.strictEqual(result.priority, "low");
      assert.strictEqual(result.type, "maintenance");
    });

    it("should handle empty/missing input (blank descriptions)", () => {
      const result = runFallbackEngine({
        type: "incident_reported",
        title: "",
        description: "",
        zone: "Zone C",
      });
      assert.strictEqual(result.priority, "low");
      assert.strictEqual(result.type, "maintenance");
    });

    it("should handle extreme/boundary input (critical medical emergency)", () => {
      const result = runFallbackEngine({
        type: "incident_reported",
        title: "Medical emergency",
        description: "Fan experiencing heart chest pain and looks unconscious",
        zone: "Zone C",
      });
      assert.strictEqual(result.priority, "critical");
      assert.strictEqual(result.type, "medical");
      assert.ok(result.routedTo.includes("ops_alert"));
    });

    it("should handle extreme/boundary input (critical crowd density)", () => {
      const result = runFallbackEngine({
        type: "crowd_alert",
        title: "Crowd congestion",
        description: "Overcrowding at pathways",
        zone: "Zone D",
        metadata: { density: 95 },
      });
      assert.strictEqual(result.priority, "critical");
      assert.strictEqual(result.type, "crowd");
      assert.ok(result.routedTo.includes("fan_notification"));
    });
  });

  describe("runDecisionEngine", () => {
    it("should return valid DecisionResult structure (when Gemini is active or fallback)", async () => {
      const result = await runDecisionEngine({
        type: "sustainability_alert",
        title: "Waste bin full",
        description: "Waste bin overflow in Food Court",
        zone: "Zone E",
        metadata: { fillLevel: 90 },
      });
      assert.ok(["low", "medium", "high", "critical"].includes(result.priority));
      assert.ok(["crowd", "medical", "maintenance", "security"].includes(result.type));
      assert.ok(typeof result.recommendedAction === "string" && result.recommendedAction.length > 0);
      assert.ok(Array.isArray(result.routedTo));
    });

    it("should fall back gracefully to fallback engine when Gemini API is unconfigured/missing", async () => {
      const originalKey = process.env.GEMINI_API_KEY;
      try {
        // Force fallback by clearing key
        delete process.env.GEMINI_API_KEY;
        const result = await runDecisionEngine({
          type: "sustainability_alert",
          title: "Waste bin full",
          description: "Waste bin overflow in Food Court",
          zone: "Zone E",
          metadata: { fillLevel: 90 },
        });
        assert.strictEqual(result.priority, "high");
        assert.strictEqual(result.type, "maintenance");
        assert.ok(result.routedTo.includes("volunteer_task"));
      } finally {
        process.env.GEMINI_API_KEY = originalKey;
      }
    });
  });
});
