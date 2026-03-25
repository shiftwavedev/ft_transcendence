/**
 * @brief Parse and validate a route parameter as a positive integer
 * @param value - Raw string from request params or query
 * @returns Parsed integer, or null if the value is not a positive integer
 */
export function parsePositiveInt(value: string): number | null {
  const n = parseInt(value, 10);
  return isNaN(n) || n <= 0 ? null : n;
}
