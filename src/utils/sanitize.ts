/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Sanitizes a string input to a safe format and length.
 * @param val - Unsanitized input
 * @param maxLen - Maximum allowed length
 * @returns Cleaned string
 */
export function sanitizeStr(val: unknown, maxLen = 500): string {
  return String(val ?? "").trim().slice(0, maxLen).replace(/[\x00-\x1F\x7F]/g, "");
}

/**
 * Sanitizes a numeric input to a positive number.
 * @param val - Unsanitized input
 * @param fallback - Fallback number in case of invalid value
 * @returns Validated positive number
 */
export function sanitizeVal(val: unknown, fallback = 0): number {
  const num = typeof val === "number" ? val : parseFloat(String(val));
  return Number.isNaN(num) ? fallback : Math.max(0, num);
}
