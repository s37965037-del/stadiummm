/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Token-bucket rate limiter for backend endpoints.
 */
export class TokenBucketLimiter {
  private capacity: number;
  private fillRate: number; // Tokens per millisecond
  private buckets: Map<string, { tokens: number; lastRefill: number }> = new Map();

  /**
   * Creates a rate limiter.
   * @param capacity - Max tokens in the bucket
   * @param refillRatePerMin - Number of tokens to add per minute
   */
  constructor(capacity: number, refillRatePerMin: number) {
    this.capacity = capacity;
    this.fillRate = refillRatePerMin / (60 * 1000);
  }

  /**
   * Attempts to consume specified number of tokens for a given key.
   * @param key - Identifier (e.g. IP or session)
   * @param tokensNeeded - Number of tokens to consume
   * @returns true if consumption succeeded, false if rate limited
   */
  public tryConsume(key: string, tokensNeeded = 1): boolean {
    const now = Date.now();
    let bucket = this.buckets.get(key);

    if (!bucket) {
      bucket = { tokens: this.capacity, lastRefill: now };
      this.buckets.set(key, bucket);
    } else {
      const elapsed = now - bucket.lastRefill;
      bucket.tokens = Math.min(this.capacity, bucket.tokens + elapsed * this.fillRate);
      bucket.lastRefill = now;
    }

    if (bucket.tokens >= tokensNeeded) {
      bucket.tokens -= tokensNeeded;
      return true;
    }
    return false;
  }
}
