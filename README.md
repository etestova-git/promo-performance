# Playwright UI Performance Comparison Test

A Playwright + TypeScript testing framework for comparing UI search performance between "old" and "new" search implementations.

## Project Overview

This project measures and compares the UI search response time between two versions of a search feature:
- **Old Search**: `https://old.example.com`
- **New Search**: `https://new.example.com`

The test **fails** if the new search is slower than the old search.

## Project Structure

```
.
├── tests/                          # Playwright test files
│   └── search-performance.spec.ts  # Main performance comparison test
├── test-data/                      # Test data files
│   └── search-queries.csv          # Search queries to test
├── utils/                          # Helper utilities
│   ├── csv-parser.ts               # CSV file parsing
│   ├── performance.ts              # Performance measurement utilities
│   └── index.ts                    # Utils barrel export
├── playwright.config.ts            # Playwright configuration
├── tsconfig.json                   # TypeScript configuration
└── package.json                    # Project dependencies
```

## Features

- ✅ Measures UI search time (not API directly)
- ✅ Loads search queries from CSV files
- ✅ Runs each query 3 times, ignores first run (warm-up)
- ✅ Compares old vs new search performance
- ✅ Uses stable `data-testid` selectors
- ✅ Detailed console output with comparison results

## Performance Measurement Logic

The test measures time from:
1. User typing a search query into the search input
2. Triggering search (pressing Enter)
3. Until search results are rendered on the page

### Timing Details

- Uses `performance.now()` for precise timing
- First run is considered a **warm-up** (browser caching, JIT compilation)
- Average is calculated from runs 2 and 3 only
- Results are compared: new search must not be slower than old

## Selectors Used

| Element | Selector |
|---------|----------|
| Search Input | `[data-testid="search-input"]` |
| Search Button | `[data-testid="search-button"]` |
| Results Container | `[data-testid="search-results"]` |
| Result Item | `[data-testid="result-item"]` |

## Test Data Format

CSV files should have the format:
```csv
id,query
1,laptop
2,smartphone case
3,wireless headphones
```

## Installation

```bash
npm install
npx playwright install chromium
```

## Running Tests

### Run all tests
```bash
npm test
```

### Run tests with visible browser
```bash
npm run test:headed
```

### Run tests in debug mode
```bash
npm run test:debug
```

### View test report
```bash
npm run report
```

## Configuration

Edit the `CONFIG` object in `tests/search-performance.spec.ts` to customize:

```typescript
const CONFIG = {
  OLD_SEARCH_URL: 'https://old.example.com',
  NEW_SEARCH_URL: 'https://new.example.com',
  RUNS_PER_QUERY: 3,
  CSV_FILE_PATH: './test-data/search-queries.csv',
  RESULTS_TIMEOUT: 30000,
};
```

## Output Format

The test outputs results in the format:
```
Query | Version | AvgTimeMs

laptop | old | 245.32ms
laptop | new | 198.45ms
smartphone case | old | 312.18ms
smartphone case | new | 287.63ms
```

## Test Failure Criteria

The test **fails** if:
- Any query's new search average time is slower than the old search average time

## License

MIT
