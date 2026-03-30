/**
 * Norway Brreg — Search by company name
 *
 * Searches the Norwegian Bronnoysundregistrene (Entity Register) for
 * companies matching a name query. The API uses HAL+JSON format, so
 * results are nested inside `_embedded.enheter`.
 *
 * Auth: None — fully open, no registration needed
 * Rate limits: Not documented, very generous
 *
 * Usage:
 *   npx tsx norway-brreg/search-by-name.ts "Equinor"
 *   npx tsx norway-brreg/search-by-name.ts "Telenor"
 */

import { fetchWithRetry, HttpError, TimeoutError } from '../_shared/http.js';
import type { BrregSearchResponse, BrregEnhetRaw } from './types.js';
import { parseBrregEnhet } from './types.js';

const BRREG_API_BASE = 'https://data.brreg.no/enhetsregisteret/api/enheter';

async function searchByName(query: string): Promise<BrregEnhetRaw[]> {
  const url = new URL(BRREG_API_BASE);
  url.searchParams.set('navn', query);
  url.searchParams.set('size', '10');

  console.log(`Searching Brreg for: "${query}"`);
  console.log(`URL: ${url.toString()}\n`);

  const response = await fetchWithRetry(url.toString(), {
    headers: {
      'Accept': 'application/json',
    },
  });

  const data: BrregSearchResponse = await response.json() as BrregSearchResponse;

  // HAL+JSON: data lives inside _embedded.enheter
  // When there are no results, _embedded is absent entirely
  if (!data._embedded?.enheter || data._embedded.enheter.length === 0) {
    return [];
  }

  const total = data.page?.totalElements ?? data._embedded.enheter.length;
  console.log(`Total matches: ${total} (showing first ${data._embedded.enheter.length})\n`);

  return data._embedded.enheter;
}

function printResults(results: BrregEnhetRaw[]): void {
  if (results.length === 0) {
    console.log('No results found.');
    return;
  }

  console.log(`Displaying ${results.length} result(s):\n`);
  console.log('─'.repeat(80));

  for (const raw of results) {
    const company = parseBrregEnhet(raw);

    console.log(`  Org. number:  ${company.organisationNumber}`);
    console.log(`  Name:         ${company.name}`);
    console.log(`  Legal form:   ${company.legalFormCode ?? '—'} (${company.legalFormDescription ?? '—'})`);
    console.log(`  Registered:   ${company.registrationDate ?? '—'}`);
    console.log(`  Address:      ${company.address ?? '—'}`);
    console.log(`  Municipality: ${company.municipality ?? '—'}`);
    console.log(`  Industry:     ${company.industryCode ?? '—'} — ${company.industryDescription ?? '—'}`);
    console.log(`  Employees:    ${company.employeeCount ?? '—'}`);
    console.log(`  Website:      ${company.website ?? '—'}`);

    if (company.isBankrupt) {
      console.log(`  Status:       BANKRUPT`);
    } else if (company.isUnderLiquidation) {
      console.log(`  Status:       UNDER LIQUIDATION`);
    }

    console.log('─'.repeat(80));
  }
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

const query = process.argv[2];

if (!query) {
  console.error('Usage: npx tsx norway-brreg/search-by-name.ts <company-name>');
  console.error('Example: npx tsx norway-brreg/search-by-name.ts "Equinor"');
  process.exit(1);
}

try {
  const results = await searchByName(query);
  printResults(results);
} catch (error) {
  if (error instanceof TimeoutError) {
    console.error(`Request timed out after ${error.timeoutMs}ms. Try again.`);
    process.exit(1);
  }
  if (error instanceof HttpError) {
    console.error(`HTTP error ${error.status}: ${error.statusText}`);
    process.exit(1);
  }
  if (error instanceof Error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
  throw error;
}
