/**
 * Czech ARES — Fetch company detail by ICO number
 *
 * Retrieves a single business entity from the Czech Administrative Register
 * of Economic Subjects (ARES) by its ICO (Identifikacni cislo osoby).
 * The ICO is always 8 digits.
 *
 * Auth: None
 * Rate limits: Not officially documented; the API is generally fast.
 *
 * Usage:
 *   npx tsx czech-ares/search-by-ico.ts 00027006    # Skoda Auto
 *   npx tsx czech-ares/search-by-ico.ts 45274649    # Ceska posta
 */

import { fetchWithRetry, HttpError, TimeoutError } from '../_shared/http.js';
import type { AresEkonomickySubjekt } from './types.js';
import { parseAresEntity } from './types.js';

const ARES_ENTITY_URL =
  'https://ares.gov.cz/ekonomicke-subjekty-v-be/rest/ekonomicke-subjekty';
const ICO_REGEX = /^\d{8}$/;

/**
 * Validate an ICO number.
 * Throws if the input is not exactly 8 digits.
 */
function validateIco(input: string): string {
  const trimmed = input.trim();
  if (!ICO_REGEX.test(trimmed)) {
    throw new Error(
      `Invalid ICO: "${input}". Must be exactly 8 digits. Example: 00027006`
    );
  }
  return trimmed;
}

async function fetchByIco(ico: string): Promise<AresEkonomickySubjekt> {
  const validIco = validateIco(ico);
  const url = `${ARES_ENTITY_URL}/${validIco}`;

  console.log(`Fetching ARES record for ICO: ${validIco}`);
  console.log(`URL: ${url}\n`);

  const response = await fetchWithRetry(url, {
    headers: {
      'Accept': 'application/json',
    },
  });

  const data: AresEkonomickySubjekt =
    (await response.json()) as AresEkonomickySubjekt;
  return data;
}

function printRecord(raw: AresEkonomickySubjekt): void {
  const parsed = parseAresEntity(raw);

  console.log('Company record:');
  console.log('\u2500'.repeat(80));
  console.log(`  ICO:              ${parsed.ico}`);
  console.log(`  Name:             ${parsed.name}`);
  console.log(`  DIC:              ${parsed.dic ?? '\u2014'}`);
  console.log(`  Legal form:       ${parsed.legalForm ?? '\u2014'}`);
  console.log(`  Created:          ${parsed.creationDate ?? '\u2014'}`);
  console.log(`  Dissolved:        ${parsed.dissolutionDate ?? '\u2014'}`);
  console.log(`  Active:           ${parsed.isActive ? 'Yes' : 'No'}`);
  console.log(`  City:             ${parsed.city ?? '\u2014'}`);
  console.log(`  Postal code:      ${parsed.postalCode ?? '\u2014'}`);
  console.log(`  Address:          ${parsed.address ?? '\u2014'}`);
  console.log(`  Primary source:   ${parsed.primarySource ?? '\u2014'}`);

  if (parsed.naceCodes.length > 0) {
    console.log(`  NACE codes:       ${parsed.naceCodes.join(', ')}`);
  }

  console.log('\u2500'.repeat(80));

  // Show registrations if present
  if (raw.seznamRegistraci) {
    console.log('\nRegistry registrations:');
    const regs = raw.seznamRegistraci;
    const entries = Object.entries(regs).filter(
      ([, value]) => value !== undefined && value !== null
    );
    for (const [key, value] of entries) {
      // Strip the "stavZdroje" prefix for readability
      const label = key.replace('stavZdroje', '');
      console.log(`  ${label}: ${value}`);
    }
  }

  // Show raw response keys for educational purposes
  console.log('\nRaw response keys:');
  for (const key of Object.keys(raw)) {
    console.log(`  - ${key}`);
  }
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

const input = process.argv[2];

if (!input) {
  console.error('Usage: npx tsx czech-ares/search-by-ico.ts <ico>');
  console.error('Example: npx tsx czech-ares/search-by-ico.ts 00027006');
  process.exit(1);
}

try {
  const raw = await fetchByIco(input);
  printRecord(raw);
} catch (error) {
  if (error instanceof TimeoutError) {
    console.error(`Request timed out after ${error.timeoutMs}ms. Try again.`);
    process.exit(1);
  }
  if (error instanceof HttpError) {
    console.error(`HTTP error ${error.status}: ${error.statusText}`);
    if (error.status === 404) {
      console.error('ICO not found. Verify the number is correct (must be 8 digits).');
    }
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
