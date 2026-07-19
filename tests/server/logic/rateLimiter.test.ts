/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it } from "node:test";
import assert from "node:assert";
import { TokenBucketLimiter } from "../../../server/logic/rateLimiter.ts";

describe("TokenBucketLimiter", () => {
  it("should handle happy path (consume available tokens)", () => {
    const limiter = new TokenBucketLimiter(5, 60); // 5 tokens, refill 60 per minute (1 per sec)
    const allowed = limiter.tryConsume("user1", 2);
    assert.strictEqual(allowed, true);
  });

  it("should handle negative/invalid input (requesting more than capacity)", () => {
    const limiter = new TokenBucketLimiter(3, 60);
    // Requesting more than the bucket's max capacity should fail
    const allowed = limiter.tryConsume("user1", 5);
    assert.strictEqual(allowed, false);
  });

  it("should handle empty/missing input (unseen user key)", () => {
    const limiter = new TokenBucketLimiter(2, 60);
    // Unseen key should initialize with full capacity and consume successfully
    const allowed = limiter.tryConsume("new_user", 1);
    assert.strictEqual(allowed, true);
  });

  it("should handle extreme/boundary input (rapid exhaustion)", () => {
    const limiter = new TokenBucketLimiter(2, 60);
    // Consume both tokens
    assert.strictEqual(limiter.tryConsume("user2", 1), true);
    assert.strictEqual(limiter.tryConsume("user2", 1), true);
    // Third attempt in quick succession should be blocked
    assert.strictEqual(limiter.tryConsume("user2", 1), false);
  });
});
