/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it } from "node:test";
import assert from "node:assert";
import { generateDeterministicDigest, streamOperationalDigest } from "../../../server/logic/digest.ts";
import { getStadiumState } from "../../../server/logic/state.ts";

describe("Operational Digest Logic", () => {
  describe("generateDeterministicDigest", () => {
    it("should handle happy path (valid state and interaction count)", () => {
      const state = getStadiumState();
      const report = generateDeterministicDigest(state, 12);
      const output = report.join("");
      
      assert.ok(output.includes("STADIUMIQ OPERATIONS DIGEST"));
      assert.ok(output.includes("EXECUTIVE SUMMARY"));
      assert.ok(output.includes("12 fan queries"));
    });

    it("should handle empty/missing input (zero interactions)", () => {
      const state = getStadiumState();
      const report = generateDeterministicDigest(state, 0);
      const output = report.join("");
      
      assert.ok(output.includes("0 fan queries"));
    });

    it("should handle negative/invalid input (negative query count)", () => {
      const state = getStadiumState();
      const report = generateDeterministicDigest(state, -5);
      const output = report.join("");
      
      // Should handle negative input elegantly in formatting or display
      assert.ok(output.includes("-5 fan queries"));
    });

    it("should handle extreme/boundary input (very high query counts)", () => {
      const state = getStadiumState();
      const report = generateDeterministicDigest(state, 99999);
      const output = report.join("");
      
      assert.ok(output.includes("99999 fan queries"));
    });
  });

  describe("streamOperationalDigest", () => {
    it("should stream fallback report successfully when Gemini is inactive", async () => {
      const state = getStadiumState();
      const chunks: string[] = [];
      await streamOperationalDigest(state, 5, (chunk) => {
        chunks.push(chunk);
      });
      assert.ok(chunks.length > 0);
      assert.ok(chunks.join("").includes("STADIUMIQ OPERATIONS DIGEST"));
    });
  });
});
