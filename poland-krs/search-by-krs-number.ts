/**
 * Poland KRS — Fetch full company record by KRS number
 *
 * Retrieves a complete record (odpis pelny) from the Polish National Court
 * Register by KRS number. The KRS number is 10 digits, zero-padded
 * (e.g., "0000019411"). This script will zero-pad shorter inputs automatically.
 *
 * The response is deeply nested — the company name lives at
 * `dane.dzial1.danePodmiotu.nazwa`, for example. This script uses the
 * `parseKrsResponse()` helper to flatten it into something readable.
 *
 * Auth: None
 * Rate limits: Undocumented. Occasional HTTP 500 on valid queries.
 *
 * Usage:
 *   npx tsx poland-krs/search-by-krs-number.ts 0000019411
 *   npx tsx poland-krs/search-by-krs-number.ts 19411        # auto-pads to 0000019411
 */

import { fetchWithRetry, HttpError, TimeoutError } from '../_shared/http.js';
import type { KrsApiResponse } from './types.js';
import { parseKrsResponse } from './types.js';

const KRS_API_BASE = 'https://api-krs.ms.gov.pl/api/krs/OdpisPelny';
const KRS_NUMBER_REGEX = /^\d{1,10}$/;

/**
 * Zero-pad a KRS number to 10 digits.
 * Throws if the input is not a valid KRS number (1-10 digits).
 */
function padKrsNumber(input: string): string {
  const trimmed = input.trim();
  if (!KRS_NUMBER_REGEX.test(trimmed)) {
    throw new Error(
      `Invalid KRS number: "${input}". Must be 1-10 digits. Example: 0000019411`
    );
  }
  return trimmed.padStart(10, '0');
}

async function fetchByKrsNumber(krsNumber: string): Promise<KrsApiResponse> {
  const padded = padKrsNumber(krsNumber);
  const url = `${KRS_API_BASE}/${padded}?rejestr=P&format=json`;

  console.log(`Fetching KRS record: ${padded}`);
  console.log(`URL: ${url}\n`);

  const response = await fetchWithRetry(url, {
    headers: {
      'Accept': 'application/json',
    },
  });

  const data: KrsApiResponse = await response.json() as KrsApiResponse;
  return data;
}

function printParsedRecord(raw: KrsApiResponse): void {
  const parsed = parseKrsResponse(raw);

  if (!parsed) {
    console.log('Could not parse response. Raw response keys:', Object.keys(raw));
    console.log('\nRaw response (first 2000 chars):');
    console.log(JSON.stringify(raw, null, 2).slice(0, 2000));
    return;
  }

  console.log('Parsed company record:');
  console.log('─'.repeat(80));
  console.log(`  KRS:              ${parsed.krsNumber}`);
  console.log(`  Name:             ${parsed.name}`);
  if (parsed.nameShort) {
    console.log(`  Short name:       ${parsed.nameShort}`);
  }
  console.log(`  NIP:              ${parsed.nip ?? '—'}`);
  console.log(`  REGON:            ${parsed.regon ?? '—'}`);
  console.log(`  Legal form:       ${parsed.legalForm ?? '—'}`);
  console.log(`  Registered:       ${parsed.registrationDate ?? '—'}`);
  console.log(`  City:             ${parsed.city ?? '—'}`);
  console.log(`  Address:          ${parsed.address ?? '—'}`);
  console.log(`  Share capital:    ${parsed.shareCapital ?? '—'}`);
  console.log(`  Primary activity: ${parsed.primaryActivity ?? '—'}`);

  if (parsed.boardMembers.length > 0) {
    console.log(`  Board members:`);
    for (const member of parsed.boardMembers) {
      console.log(`    - ${member.name}${member.role ? ` (${member.role})` : ''}`);
    }
  }

  console.log('─'.repeat(80));

  // Also show the raw structure for educational purposes
  console.log('\nRaw response structure (top-level keys):');
  const data = raw.dane ?? raw.odppisPelny;
  if (data) {
    console.log('  dane/odppisPelny:');
    for (const key of Object.keys(data)) {
      console.log(`    - ${key}`);
    }
    if (data.dzial1) {
      console.log('  dane.dzial1:');
      for (const key of Object.keys(data.dzial1)) {
        console.log(`    - ${key}`);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

const input = process.argv[2];

if (!input) {
  console.error('Usage: npx tsx poland-krs/search-by-krs-number.ts <krs-number>');
  console.error('Example: npx tsx poland-krs/search-by-krs-number.ts 0000019411');
  console.error('         npx tsx poland-krs/search-by-krs-number.ts 19411  (auto-pads)');
  process.exit(1);
}

try {
  const raw = await fetchByKrsNumber(input);
  printParsedRecord(raw);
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
    if (error.status === 404) {
      console.error('KRS number not found. Verify the number is correct.');
    }
    process.exit(1);
  }
  if (error instanceof Error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
  throw error;
}
