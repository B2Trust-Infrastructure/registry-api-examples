/**
 * Search the Polish CEIDG registry by business name.
 *
 * CEIDG (Centralna Ewidencja i Informacja o Dzialalnosci Gospodarczej) covers
 * sole proprietors only. For companies (sp. z o.o., S.A.), use KRS instead.
 *
 * Usage:
 *   npx tsx poland-ceidg/search-by-name.ts "Kowalski"
 *
 * Environment:
 *   CEIDG_API_TOKEN — Bearer token (JWT). Register at https://dane.biznes.gov.pl
 */

import { fetchWithRetry } from '../_shared/http.js';
import type { CeidgSearchResponse } from './types.js';
import { parseCeidgEntry } from './types.js';

const API_BASE = 'https://dane.biznes.gov.pl/api/ceidg/v2/firma';

function getToken(): string {
  const token = process.env.CEIDG_API_TOKEN;
  if (!token) {
    console.error(
      'Missing CEIDG_API_TOKEN. Register at https://dane.biznes.gov.pl to get a JWT token.'
    );
    process.exit(1);
  }
  return token;
}

async function searchByName(query: string): Promise<void> {
  const token = getToken();

  const url = new URL(API_BASE);
  url.searchParams.set('nazwa', query);

  console.log(`Searching CEIDG for: "${query}"`);
  console.log(`GET ${url.toString()}\n`);

  const response = await fetchWithRetry(
    url.toString(),
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    },
    2,    // retries
    10_000 // timeout
  );

  const data: CeidgSearchResponse = await response.json() as CeidgSearchResponse;

  if (!data.firma || data.firma.length === 0) {
    console.log('No results found.');
    return;
  }

  console.log(`Found ${data.firma.length} result(s):\n`);

  const parsed = data.firma.map(parseCeidgEntry);

  console.table(
    parsed.map((c) => ({
      Name: c.name,
      NIP: c.nip,
      Owner: c.ownerName,
      Status: c.status,
      Address: c.address,
      'Start Date': c.startDate,
      PKD: c.mainActivityCode,
    }))
  );

  // Show pagination info if there are more results
  if (data.links.next) {
    console.log(`\nMore results available: ${data.links.next}`);
  }
}

// --- Entry point ---

const query = process.argv[2];
if (!query) {
  console.error('Usage: npx tsx poland-ceidg/search-by-name.ts "business name"');
  process.exit(1);
}

searchByName(query).catch((error: unknown) => {
  if (error instanceof Error) {
    console.error(`Error: ${error.message}`);
  } else {
    console.error('An unexpected error occurred:', error);
  }
  process.exit(1);
});
