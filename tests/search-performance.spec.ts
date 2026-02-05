import { test, expect, Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import {
  parseSearchQueriesCSV,
  calculateAverageExcludingWarmup,
  compareResults,
  formatResultForConsole,
  formatComparisonForConsole,
  type PerformanceResult,
  type ComparisonResult,
} from '../utils';

/**
 * Configuration for the performance comparison test
 */
const CONFIG = {
  // URLs for old and new search versions
  NEW_SEARCH_URL: 'https://demo.onlinepatent.ru/trademarks/?q=',
  OLD_SEARCH_URL: 'https://onlinepatent.ru/trademarks/?q=',

  // Number of times to run each query (first run is warm-up)
  RUNS_PER_QUERY: 3,

  // Path to CSV file containing search queries
  CSV_FILE_PATH: './test-data/search-queries.csv',

  // Timeout for waiting for search results (ms)
  RESULTS_TIMEOUT: 60000,

  // Path to output CSV file for results
  RESULTS_CSV_PATH: './test-data/search-results.csv',
};

/**
 * Generates CSV content for performance comparison results.
 *
 * @param allResults - Array of all performance results
 * @param comparisonResults - Array of comparison results
 * @returns CSV string content
 */
function generateResultsCSV(
  allResults: PerformanceResult[],
  comparisonResults: ComparisonResult[]
): string {
  const lines: string[] = [];

  // PERFORMANCE COMPARISON SUMMARY table
  lines.push('PERFORMANCE COMPARISON SUMMARY');
  lines.push('Query,Version,AvgTimeMs');
  for (const result of allResults) {
    // Escape commas in query by wrapping in quotes
    const escapedQuery = result.query.includes(',') ? `"${result.query}"` : result.query;
    lines.push(`${escapedQuery},${result.version},${result.avgTimeMs.toFixed(2)}`);
  }

  // Empty line separator
  lines.push('');

  // DETAILED COMPARISON RESULTS table
  lines.push('DETAILED COMPARISON RESULTS');
  lines.push('Query,OldAvgMs,NewAvgMs,DifferenceMs,PercentageDiff,Status');
  for (const comparison of comparisonResults) {
    const escapedQuery = comparison.query.includes(',') ? `"${comparison.query}"` : comparison.query;
    const status = comparison.passed ? 'PASS' : 'FAIL';
    const diffSign = comparison.differenceMs >= 0 ? '+' : '';
    lines.push([
      escapedQuery,
      comparison.oldAvgMs.toFixed(2),
      comparison.newAvgMs.toFixed(2),
      `${diffSign}${comparison.differenceMs.toFixed(2)}`,
      `${diffSign}${comparison.percentageDiff.toFixed(1)}%`,
      status,
    ].join(','));
  }

  return lines.join('\n');
}

/**
 * Saves results to a CSV file.
 *
 * @param filePath - Path to the output CSV file
 * @param allResults - Array of all performance results
 * @param comparisonResults - Array of comparison results
 */
function saveResultsToCSV(
  filePath: string,
  allResults: PerformanceResult[],
  comparisonResults: ComparisonResult[]
): void {
  const absolutePath = path.isAbsolute(filePath)
    ? filePath
    : path.resolve(process.cwd(), filePath);

  const csvContent = generateResultsCSV(allResults, comparisonResults);
  fs.writeFileSync(absolutePath, csvContent, 'utf-8');
  console.log(`\n📁 Results saved to: ${absolutePath}`);
}

/**
 * Performs a search and measures the time from typing to results rendered.
 *
 * Performance measurement logic:
 * 1. Start timer with performance.now()
 * 2. Clear any existing search input
 * 3. Type the search query into the input field
 * 4. Trigger search by pressing Enter
 * 5. Wait for dom loaded
 * 6. Stop timer and calculate elapsed time
 *
 * @param page - Playwright Page object
 * @param query - Search query to execute
 * @returns Time in milliseconds from search initiation to results rendered
 */
async function measureSearchTime(page: Page, query: string): Promise<number> {
  // Get the search input element
  const searchInput = page.getByPlaceholder("Введите товарный знак или название...");

  // Clear any existing text in the search input
  await searchInput.clear();

  // Start timing BEFORE user interaction begins
  // This captures the full UI response time from user action to results
  const startTime = performance.now();

  // Type the search query into the input
  // Using fill() for faster, more reliable input than type()
  await searchInput.fill(query);

  // Trigger the search by pressing Enter
  // Alternative: click search button with page.click(CONFIG.SELECTORS.SEARCH_BUTTON)
  await searchInput.press('Enter');

  // Wait for DOM to stabilize after search
  // domcontentloaded - DOM is fully parsed, then wait for network to settle
  await page.waitForLoadState('domcontentloaded');
  //await page.waitForLoadState('load');

  // Stop timing AFTER DOM is fully rendered
  const endTime = performance.now();

  // Calculate and return elapsed time in milliseconds
  const elapsedMs = endTime - startTime;

  return elapsedMs;
}

/**
 * Runs multiple search measurements for a single query.
 * Performs warm-up run plus additional runs for averaging.
 *
 * @param page - Playwright Page object
 * @param query - Search query to execute
 * @param version - Search version ('old' or 'new')
 * @returns PerformanceResult with all measurements and average
 */
async function runSearchMeasurements(
  page: Page,
  query: string,
  version: 'old' | 'new'
): Promise<PerformanceResult> {
  const times: number[] = [];

  // Run the search multiple times
  // First run is warm-up (browser caching, JIT compilation, etc.)
  for (let run = 0; run < CONFIG.RUNS_PER_QUERY; run++) {
    const runLabel = run === 0 ? 'warm-up' : `run ${run}`;
    console.log(`    ${version.toUpperCase()} - ${runLabel}: Running search...`);

    const timeMs = await measureSearchTime(page, query);
    times.push(timeMs);

    console.log(`    ${version.toUpperCase()} - ${runLabel}: ${timeMs.toFixed(2)}ms`);

    // Small delay between runs to avoid overwhelming the server
    if (run < CONFIG.RUNS_PER_QUERY - 1) {
      await page.waitForTimeout(500);
    }
  }

  // Calculate average excluding warm-up run
  const avgTimeMs = calculateAverageExcludingWarmup(times);

  return {
    query,
    version,
    times,
    avgTimeMs,
  };
}

/**
 * Main test suite for UI search performance comparison
 */
test.describe('Search Performance Comparison', () => {
  // Load queries once for generating tests
  const queries = parseSearchQueriesCSV(CONFIG.CSV_FILE_PATH);

  // Store results in a shared file (thread-safe via append)
  const resultsFile = path.resolve(process.cwd(), CONFIG.RESULTS_CSV_PATH);

  // Clear results file before running tests
  test.beforeAll(() => {
    fs.writeFileSync(resultsFile, 'Query,OldAvgMs,NewAvgMs,DifferenceMs,PercentageDiff,Status\n', 'utf-8');
  });

  // Generate a separate test for each query - these run in parallel
  for (const { id, query } of queries) {
    test(`Query ${id}: "${query}"`, async ({ browser }) => {
      // Set timeout per individual test (2 minutes)
      test.setTimeout(120000);

      let oldContext;
      let newContext;

      try {
        oldContext = await browser.newContext();
        newContext = await browser.newContext();

        const oldPage = await oldContext.newPage();
        const newPage = await newContext.newPage();

        // Navigate to respective search pages
        await oldPage.goto(CONFIG.OLD_SEARCH_URL);
        await newPage.goto(CONFIG.NEW_SEARCH_URL);

        // Measure search time on OLD version
        console.log(`\n📊 OLD search performance for "${query}":`);
        const oldResult = await runSearchMeasurements(oldPage, query, 'old');

        // Measure search time on NEW version
        console.log(`\n📊 NEW search performance for "${query}":`);
        const newResult = await runSearchMeasurements(newPage, query, 'new');

        // Compare results
        const comparison = compareResults(oldResult, newResult);

        // Log results
        console.log(`\n📈 Results for "${query}":`);
        console.log(`    ${formatResultForConsole(oldResult)}`);
        console.log(`    ${formatResultForConsole(newResult)}`);
        console.log(formatComparisonForConsole(comparison));

        // Append result to CSV file (thread-safe append)
        const escapedQuery = query.includes(',') ? `"${query}"` : query;
        const status = comparison.passed ? 'PASS' : 'FAIL';
        const diffSign = comparison.differenceMs >= 0 ? '+' : '';
        const csvLine = [
          escapedQuery,
          comparison.oldAvgMs.toFixed(2),
          comparison.newAvgMs.toFixed(2),
          `${diffSign}${comparison.differenceMs.toFixed(2)}`,
          `${diffSign}${comparison.percentageDiff.toFixed(1)}%`,
          status,
        ].join(',') + '\n';
        fs.appendFileSync(resultsFile, csvLine, 'utf-8');

      } finally {
        try { if (oldContext) await oldContext.close(); } catch { /* ignore */ }
        try { if (newContext) await newContext.close(); } catch { /* ignore */ }
      }
    });
  }
});
