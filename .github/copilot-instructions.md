# Playwright UI Performance Comparison Test

## Project Overview
This project contains Playwright + TypeScript tests for comparing UI search performance between "old" and "new" search implementations.

## Project Structure
- `tests/` - Playwright test files
- `test-data/` - CSV files with search queries
- `utils/` - Helper utilities for CSV parsing and performance measurement

## Key Features
- Measures UI search time (not API)
- Loads queries from CSV files
- Runs each query 3 times (ignores warm-up run)
- Compares old vs new search performance
- Fails if new search is slower

## Selectors
- Use `data-testid` attributes for stable element selection
- Search input: `[data-testid="search-input"]`
- Search button: `[data-testid="search-button"]`
- Results container: `[data-testid="search-results"]`
- Result item: `[data-testid="result-item"]`

## Running Tests
```bash
npx playwright test
```

## Test Data Format
CSV files should have the format:
```
id,query
1,search term one
2,search term two
```
