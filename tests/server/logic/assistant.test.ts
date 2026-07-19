/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it } from "node:test";
import assert from "node:assert";
import { getMultilingualFallbackResponse, streamAssistantResponse } from "../../../server/logic/assistant.ts";

describe("Multilingual Assistant Logic", () => {
  describe("getMultilingualFallbackResponse", () => {
    it("should handle happy path (English query about restroom)", () => {
      const response = getMultilingualFallbackResponse("Where is the restroom?");
      assert.ok(response.join("").toLowerCase().includes("restroom"));
    });

    it("should handle Spanish detection and response", () => {
      const response = getMultilingualFallbackResponse("hola, dónde está el baño?");
      assert.ok(response.join("").toLowerCase().includes("baños"));
    });

    it("should handle French detection and response", () => {
      const response = getMultilingualFallbackResponse("bonjour, où sont les toilettes?");
      assert.ok(response.join("").toLowerCase().includes("toilettes"));
    });

    it("should handle Arabic detection and response", () => {
      const response = getMultilingualFallbackResponse("مرحبا، أين الطعام؟");
      // Arabic food court response is expected
      assert.ok(response.join("").includes("الطعام"));
    });

    it("should handle empty/missing input", () => {
      const response = getMultilingualFallbackResponse("");
      assert.ok(response.join("").toLowerCase().includes("welcome to stadiumiq"));
    });

    it("should handle negative/invalid input (unrelated garbage words)", () => {
      const response = getMultilingualFallbackResponse("xyz abc testing query");
      assert.ok(response.join("").toLowerCase().includes("welcome to stadiumiq"));
    });

    it("should handle extreme/boundary input (very long strings)", () => {
      const response = getMultilingualFallbackResponse("A".repeat(1000) + " comida");
      assert.ok(response.join("").toLowerCase().includes("comida"));
    });
  });

  describe("streamAssistantResponse", () => {
    it("should stream fallback chunks successfully when Gemini is inactive", async () => {
      const chunks: string[] = [];
      await streamAssistantResponse("Where is the restroom?", (chunk) => {
        chunks.push(chunk);
      });
      assert.ok(chunks.length > 0);
      assert.ok(chunks.join("").toLowerCase().includes("restroom"));
    });
  });
});
