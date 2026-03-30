/**
 * Look up a business in the Polish CEIDG registry by NIP (tax ID).
 *
 * NIP is the primary identifier for sole proprietors in Poland.
 * Format: 10 digits, no dashes (e.g. "1234567890").
 *
 * Usage:
 *   npx tsx poland-ceidg/search-by-nip.ts "1234567890"
 *
 * Environment:
 *   CEIDG_API_TOKEN — Bearer token (JWT). Register at https://dane.biznes.gov.pl
 */

import { fetchWithRetry } from '../_shared/http.js';
import type { CeidgSearchResponse } from './types.js';
import { parseCeidgEntry } from './types.js';

const API_BASE = 'https://dane.biznes.gov.pl/api/ceidg/v2/firma';
const NIP_REGEX = /^\d{10}$/;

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

function validateNip(nip: string): void {
  if (!NIP_REGEX.test(nip)) {
    console.error(
      `Invalid NIP format: "${nip}". NIP must be exactly 10 digits, no dashes.`
    );
    process.exit(1);
  }
}

async function searchByNip(nip: string): Promise<void> {
  const token = getToken();

  const url = new URL(API_BASE);
  url.searchParams.set('nip', nip);

  console.log(`Looking up NIP: ${nip}`);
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
    console.log(`No business found for NIP ${nip}.`);
    return;
  }

  // NIP is unique — expect exactly one result
  const entry = data.firma[0];
  const company = parseCeidgEntry(entry);

  console.log('Business found:\n');
  console.log(`  Name:           ${company.name}`);
  console.log(`  NIP:            ${company.nip}`);
  console.log(`  REGON:          ${company.regon}`);
  console.log(`  Owner:          ${company.ownerName}`);
  console.log(`  Status:         ${company.status}`);
  console.log(`  Address:        ${company.address}`);
  console.log(`  Start Date:     ${company.startDate}`);
  console.log(`  Main PKD Code:  ${company.mainActivityCode}`);
  console.log(`  Link:           ${company.link}`);
}

// --- Entry point ---

const nip = process.argv[2];
if (!nip) {
  console.error('Usage: npx tsx poland-ceidg/search-by-nip.ts "1234567890"');
  process.exit(1);
}

validateNip(nip);

searchByNip(nip).catch((error: unknown) => {
  if (error instanceof Error) {
    console.error(`Error: ${error.message}`);
  } else {
    console.error('An unexpected error occurred:', error);
  }
  process.exit(1);
});
