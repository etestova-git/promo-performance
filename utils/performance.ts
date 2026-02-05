/**
 * Interface for storing performance measurement results
 */
export interface PerformanceResult {
  query: string;
  version: 'old' | 'new';
  times: number[];      // All measured times in ms
  avgTimeMs: number;    // Average time excluding warm-up
}

/**
 * Interface for comparison results between old and new versions
 */
export interface ComparisonResult {
  query: string;
  oldAvgMs: number;
  newAvgMs: number;
  differenceMs: number;   // Positive means new is slower
  percentageDiff: number; // Positive means new is slower
  passed: boolean;        // True if new is not slower than old
}

/**
 * Calculates the average of an array of numbers.
 *
 * @param values - Array of numeric values
 * @returns The arithmetic mean
 */
export function calculateAverage(values: number[]): number {
  if (values.length === 0) return 0;
  const sum = values.reduce((acc, val) => acc + val, 0);
  return sum / values.length;
}

/**
 * Calculates average time excluding the first run (warm-up).
 * If only one measurement exists, returns that value.
 *
 * @param times - Array of measured times in ms
 * @returns Average time excluding warm-up run
 */
export function calculateAverageExcludingWarmup(times: number[]): number {
  if (times.length === 0) return 0;
  if (times.length === 1) return times[0];

  // Skip first run (warm-up) and average the rest
  const timesWithoutWarmup = times.slice(1);
  return calculateAverage(timesWithoutWarmup);
}

/**
 * Compares performance results between old and new versions.
 *
 * @param oldResult - Performance result for old version
 * @param newResult - Performance result for new version
 * @returns Comparison result with pass/fail status
 */
export function compareResults(
  oldResult: PerformanceResult,
  newResult: PerformanceResult
): ComparisonResult {
  const differenceMs = newResult.avgTimeMs - oldResult.avgTimeMs;
  const percentageDiff = oldResult.avgTimeMs > 0
    ? ((differenceMs / oldResult.avgTimeMs) * 100)
    : 0;

  return {
    query: oldResult.query,
    oldAvgMs: oldResult.avgTimeMs,
    newAvgMs: newResult.avgTimeMs,
    differenceMs,
    percentageDiff,
    // Test passes if new search is not slower than old search
    passed: newResult.avgTimeMs <= oldResult.avgTimeMs,
  };
}

/**
 * Formats a performance result for console output.
 *
 * @param result - Performance result to format
 * @returns Formatted string: "Query | Version | AvgTimeMs"
 */
export function formatResultForConsole(result: PerformanceResult): string {
  return `${result.query} | ${result.version} | ${result.avgTimeMs.toFixed(2)}ms`;
}

/**
 * Formats a comparison result for console output.
 *
 * @param comparison - Comparison result to format
 * @returns Formatted string with comparison details
 */
export function formatComparisonForConsole(comparison: ComparisonResult): string {
  const status = comparison.passed ? '✓ PASS' : '✗ FAIL';
  const diffSign = comparison.differenceMs >= 0 ? '+' : '';
  return [
    `Query: "${comparison.query}"`,
    `  Old: ${comparison.oldAvgMs.toFixed(2)}ms`,
    `  New: ${comparison.newAvgMs.toFixed(2)}ms`,
    `  Diff: ${diffSign}${comparison.differenceMs.toFixed(2)}ms (${diffSign}${comparison.percentageDiff.toFixed(1)}%)`,
    `  Status: ${status}`,
  ].join('\n');
}
