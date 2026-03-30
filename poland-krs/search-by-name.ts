/**
 * Poland KRS — Search by company name
 *
 * Searches the Polish National Court Register (Krajowy Rejestr Sadowy) for
 * companies matching a name query. The KRS API does not have a dedicated
 * name-search endpoint; instead, the OdpisPelny endpoint accepts a `nazwa`
 * query parameter that filters by company name.
 *
 * Auth: None
 * Rate limits: Undocumented. The API occasionally returns HTTP 500 on valid
 *   queries — retry logic is essential.
 *
 * Usage:
 *   npx tsx poland-krs/search-by-name.ts "Microsoft"
 *   npx tsx poland-krs/search-by-name.ts "Allegro"
 */

import { fetchWithRetry, HttpError, TimeoutError } from '../_shared/http.js';
import type { KrsSearchItem } from './types.js';

const KRS_API_BASE = 'https://api-krs.ms.gov.pl/api/krs/OdpisPelny';

interface KrsSearchApiResponse {
  items?: KrsSearchItem[];
  count?: number;
}

async function searchByName(query: string): Promise<KrsSearchItem[]> {
  const url = new URL(KRS_API_BASE);
  url.searchParams.set('rejestr', 'P');
  url.searchParams.set('nazwa', query);
  url.searchParams.set('format', 'json');

  console.log(`Searching KRS for: "${query}"`);
  console.log(`URL: ${url.toString()}\n`);

  const response = await fetchWithRetry(url.toString(), {
    headers: {
      'Accept': 'application/json',
    },
  });

  const data: KrsSearchApiResponse = await response.json() as KrsSearchApiResponse;

  if (!data.items || data.items.length === 0) {
    return [];
  }

  return data.items;
}

function printResults(results: KrsSearchItem[]): void {
  if (results.length === 0) {
    console.log('No results found.');
    return;
  }

  console.log(`Found ${results.length} result(s):\n`);
  console.log('─'.repeat(80));

  for (const item of results) {
    console.log(`  KRS:          ${item.krs ?? '—'}`);
    console.log(`  Name:         ${item.nazwa ?? '—'}`);
    console.log(`  NIP:          ${item.nip ?? '—'}`);
    console.log(`  REGON:        ${item.regon ?? '—'}`);
    console.log(`  City:         ${item.miejscowosc ?? '—'}`);
    console.log(`  Registered:   ${item.dataRejestracji ?? '—'}`);
    console.log('─'.repeat(80));
  }
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

const query = process.argv[2];

if (!query) {
  console.error('Usage: npx tsx poland-krs/search-by-name.ts <company-name>');
  console.error('Example: npx tsx poland-krs/search-by-name.ts "Allegro"');
  process.exit(1);
}

try {
  const results = await searchByName(query);
  printResults(results);
} catch (error) {
  if (error instanceof TimeoutError) {
    console.error(`Request timed out after ${error.timeoutMs}ms. The KRS API can be slow — try again.`);
    process.exit(1);
  }
  if (error instanceof HttpError) {
    console.error(`HTTP error ${error.status}: ${error.statusText}`);
    if (error.status === 500) {
      console.error('The KRS API occasionally returns 500 for valid queries. Try again in a few seconds.');
    }
    process.exit(1);
  }
  if (error instanceof Error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
  throw error;
}
