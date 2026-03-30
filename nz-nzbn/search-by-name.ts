/**
 * New Zealand NZBN — Search by entity name
 *
 * Searches the New Zealand Business Number (NZBN) registry for entities
 * matching a name query.
 *
 * Auth: API key via `Ocp-Apim-Subscription-Key` header
 *       Register at https://api.business.govt.nz to get a key
 * Rate limits: Check the API portal for current limits
 *
 * Usage:
 *   npx tsx nz-nzbn/search-by-name.ts "Air New Zealand"
 *   npx tsx nz-nzbn/search-by-name.ts "Fonterra"
 */

import { fetchWithRetry, HttpError, RateLimitError, TimeoutError } from '../_shared/http.js';
import type { NzbnSearchResponse, NzbnEntitySummary } from './types.js';
import { parseNzbnSummary } from './types.js';

const NZBN_API_BASE = 'https://api.business.govt.nz/gateway/nzbn/v5/entities';

function getApiKey(): string {
  const key = process.env['NZBN_API_KEY'];
  if (!key) {
    console.error('Missing NZBN_API_KEY environment variable.');
    console.error('');
    console.error('To get an API key:');
    console.error('  1. Go to https://api.business.govt.nz');
    console.error('  2. Create an account and subscribe to the NZBN API');
    console.error('  3. Copy your subscription key');
    console.error('  4. Set it: export NZBN_API_KEY="your-key-here"');
    process.exit(1);
  }
  return key;
}

async function searchByName(query: string, apiKey: string): Promise<NzbnEntitySummary[]> {
  const url = new URL(NZBN_API_BASE);
  url.searchParams.set('search-term', query);
  url.searchParams.set('page-size', '10');

  console.log(`Searching NZBN for: "${query}"`);
  console.log(`URL: ${url.toString()}\n`);

  const response = await fetchWithRetry(url.toString(), {
    headers: {
      'Accept': 'application/json',
      'Ocp-Apim-Subscription-Key': apiKey,
    },
  });

  const data: NzbnSearchResponse = await response.json() as NzbnSearchResponse;

  if (!data.items || data.items.length === 0) {
    return [];
  }

  console.log(`Total matches: ${data.totalItems} (showing first ${data.items.length})\n`);

  return data.items;
}

function printResults(results: NzbnEntitySummary[]): void {
  if (results.length === 0) {
    console.log('No results found.');
    return;
  }

  console.log(`Displaying ${results.length} result(s):\n`);
  console.log('─'.repeat(80));

  for (const raw of results) {
    const entity = parseNzbnSummary(raw);

    console.log(`  NZBN:          ${entity.nzbn}`);
    console.log(`  Name:          ${entity.name}`);
    console.log(`  Entity type:   ${entity.entityType ?? '—'}`);
    console.log(`  Status:        ${entity.status ?? '—'}`);
    console.log('─'.repeat(80));
  }
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

const query = process.argv[2];

if (!query) {
  console.error('Usage: npx tsx nz-nzbn/search-by-name.ts <entity-name>');
  console.error('Example: npx tsx nz-nzbn/search-by-name.ts "Air New Zealand"');
  process.exit(1);
}

const apiKey = getApiKey();

try {
  const results = await searchByName(query, apiKey);
  printResults(results);
} catch (error) {
  if (error instanceof TimeoutError) {
    console.error(`Request timed out after ${error.timeoutMs}ms. Try again.`);
    process.exit(1);
  }
  if (error instanceof RateLimitError) {
    console.error('Rate limit exceeded. Wait a moment and try again.');
    process.exit(1);
  }
  if (error instanceof HttpError) {
    if (error.status === 401) {
      console.error('Authentication failed. Check your NZBN_API_KEY.');
    } else {
      console.error(`HTTP error ${error.status}: ${error.statusText}`);
    }
    process.exit(1);
  }
  if (error instanceof Error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
  throw error;
}
