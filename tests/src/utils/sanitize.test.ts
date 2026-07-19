/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it } from "node:test";
import assert from "node:assert";
import { sanitizeStr, sanitizeVal } from "../../../src/utils/sanitize.ts";

describe("Sanitization Utilities", () => {
  describe("sanitizeStr", () => {
    it("should handle happy path (valid string)", () => {
      const result = sanitizeStr("Stadium Operations");
      assert.strictEqual(result, "Stadium Operations");
    });

    it("should handle negative/invalid input (control characters)", () => {
      const result = sanitizeStr("Hello\x1FWorld\x00!");
      assert.strictEqual(result, "HelloWorld!");
    });

    it("should handle empty/missing input", () => {
      assert.strictEqual(sanitizeStr(null), "");
      assert.strictEqual(sanitizeStr(undefined), "");
    });

    it("should handle extreme/boundary input (length constraints)", () => {
      const longStr = "A".repeat(1000);
      const result = sanitizeStr(longStr, 10);
      assert.strictEqual(result, "A".repeat(10));
    });
  });

  describe("sanitizeVal", () => {
    it("should handle happy path (valid positive number)", () => {
      assert.strictEqual(sanitizeVal(42), 42);
      assert.strictEqual(sanitizeVal("25.5"), 25.5);
    });

    it("should handle negative/invalid input", () => {
      assert.strictEqual(sanitizeVal(-10), 0);
    });

    it("should handle empty/missing input", () => {
      assert.strictEqual(sanitizeVal("invalid_number", 5), 5);
      assert.strictEqual(sanitizeVal(null, 12), 12);
    });

    it("should handle extreme/boundary input (large values)", () => {
      assert.strictEqual(sanitizeVal(1e9), 1e9);
    });
  });
});
