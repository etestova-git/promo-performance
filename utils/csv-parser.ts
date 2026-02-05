import * as fs from 'fs';
import * as path from 'path';

/**
 * Interface representing a single search query from CSV
 */
export interface SearchQuery {
  id: string;
  query: string;
}

/**
 * Parses a CSV file containing search queries.
 * Expected CSV format:
 *   id,query
 *   1,search term one
 *   2,search term two
 *
 * @param filePath - Absolute or relative path to the CSV file
 * @returns Array of SearchQuery objects
 */
export function parseSearchQueriesCSV(filePath: string): SearchQuery[] {
  const absolutePath = path.isAbsolute(filePath)
    ? filePath
    : path.resolve(process.cwd(), filePath);

  if (!fs.existsSync(absolutePath)) {
    throw new Error(`CSV file not found: ${absolutePath}`);
  }

  const content = fs.readFileSync(absolutePath, 'utf-8');
  const lines = content.trim().split('\n');

  // First line is header, skip it
  if (lines.length < 2) {
    throw new Error('CSV file must contain at least a header row and one data row');
  }

  const queries: SearchQuery[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Handle CSV parsing (simple approach - works for basic CSV without quoted commas)
    const firstCommaIndex = line.indexOf(',');
    if (firstCommaIndex === -1) {
      console.warn(`Skipping invalid line ${i + 1}: ${line}`);
      continue;
    }

    const id = line.substring(0, firstCommaIndex).trim();
    const query = line.substring(firstCommaIndex + 1).trim();

    if (id && query) {
      queries.push({ id, query });
    }
  }

  return queries;
}
