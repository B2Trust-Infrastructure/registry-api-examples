/**
 * Czech ARES — Search by company name
 *
 * Searches the Czech Administrative Register of Economic Subjects (ARES) for
 * business entities matching a name query. The new JSON API (launched 2023)
 * uses a POST endpoint for name search.
 *
 * Auth: None
 * Rate limits: Not officially documented; the API is generally fast.
 *
 * Usage:
 *   npx tsx czech-ares/search-by-name.ts "Skoda"
 *   npx tsx czech-ares/search-by-name.ts "Ceska posta"
 */

import { fetchWithRetry, HttpError, TimeoutError } from '../_shared/http.js';
import type { AresSearchResponse, AresSearchRequest } from './types.js';
import { parseAresEntity } from './types.js';

const ARES_SEARCH_URL =
  'https://ares.gov.cz/ekonomicke-subjekty-v-be/rest/ekonomicke-subjekty/vyhledat';

async function searchByName(
  query: string,
  start = 0,
  count = 10
): Promise<AresSearchResponse> {
  const body: AresSearchRequest = {
    obchodniJmeno: query,
    start,
    pocet: count,
  };

  console.log(`Searching ARES for: "${query}"`);
  console.log(`URL: ${ARES_SEARCH_URL}`);
  console.log(`Body: ${JSON.stringify(body)}\n`);

  const response = await fetchWithRetry(ARES_SEARCH_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const data: AresSearchResponse = (await response.json()) as AresSearchResponse;

  if (!data.ekonomickeSubjekty) {
    return { pocetCelkem: 0, ekonomickeSubjekty: [] };
  }

  return data;
}

function printResults(data: AresSearchResponse): void {
  const { pocetCelkem, ekonomickeSubjekty } = data;

  if (ekonomickeSubjekty.length === 0) {
    console.log('No results found.');
    return;
  }

  console.log(`Found ${pocetCelkem} total result(s), showing ${ekonomickeSubjekty.length}:\n`);
  console.log('\u2500'.repeat(80));

  for (const entity of ekonomickeSubjekty) {
    const parsed = parseAresEntity(entity);

    console.log(`  ICO:            ${parsed.ico}`);
    console.log(`  Name:           ${parsed.name}`);
    console.log(`  DIC:            ${parsed.dic ?? '\u2014'}`);
    console.log(`  Legal form:     ${parsed.legalForm ?? '\u2014'}`);
    console.log(`  Created:        ${parsed.creationDate ?? '\u2014'}`);
    console.log(`  Active:         ${parsed.isActive ? 'Yes' : 'No'}`);
    console.log(`  City:           ${parsed.city ?? '\u2014'}`);
    console.log(`  Address:        ${parsed.address ?? '\u2014'}`);
    if (parsed.naceCodes.length > 0) {
      console.log(`  NACE codes:     ${parsed.naceCodes.join(', ')}`);
    }
    console.log('\u2500'.repeat(80));
  }
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

const query = process.argv[2];

if (!query) {
  console.error('Usage: npx tsx czech-ares/search-by-name.ts <company-name>');
  console.error('Example: npx tsx czech-ares/search-by-name.ts "Skoda"');
  process.exit(1);
}

try {
  const data = await searchByName(query);
  printResults(data);
} catch (error) {
  if (error instanceof TimeoutError) {
    console.error(`Request timed out after ${error.timeoutMs}ms. Try again.`);
    process.exit(1);
  }
  if (error instanceof HttpError) {
    console.error(`HTTP error ${error.status}: ${error.statusText}`);
    if (error.body) {
      console.error(`Response body: ${error.body.slice(0, 500)}`);
    }
    process.exit(1);
  }
  if (error instanceof Error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
  throw error;
}
