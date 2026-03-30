/**
 * New Zealand NZBN — Get entity by NZBN
 *
 * Fetches a single entity profile from the New Zealand Business Number (NZBN)
 * registry by its 13-digit NZBN.
 *
 * Auth: API key via `Ocp-Apim-Subscription-Key` header
 *       Register at https://api.business.govt.nz to get a key
 * Rate limits: Check the API portal for current limits
 *
 * Usage:
 *   npx tsx nz-nzbn/get-entity.ts 9429041910573
 *   npx tsx nz-nzbn/get-entity.ts 9429039528776
 */

import { fetchWithRetry, HttpError, RateLimitError, TimeoutError } from '../_shared/http.js';
import type { NzbnEntityDetail } from './types.js';
import { parseNzbnEntity } from './types.js';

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

/** Validate that the input looks like a New Zealand Business Number. */
function validateNzbn(input: string): boolean {
  return /^\d{13}$/.test(input);
}

async function getEntity(nzbn: string, apiKey: string): Promise<NzbnEntityDetail> {
  const url = `${NZBN_API_BASE}/${nzbn}`;

  console.log(`Fetching NZBN entity: ${nzbn}`);
  console.log(`URL: ${url}\n`);

  const response = await fetchWithRetry(url, {
    headers: {
      'Accept': 'application/json',
      'Ocp-Apim-Subscription-Key': apiKey,
    },
  });

  const data: NzbnEntityDetail = await response.json() as NzbnEntityDetail;

  if (!data.nzbn || !data.entityName) {
    throw new Error('Malformed response: missing nzbn or entityName');
  }

  return data;
}

function printEntity(raw: NzbnEntityDetail): void {
  const entity = parseNzbnEntity(raw);

  console.log('─'.repeat(80));
  console.log(`  NZBN:             ${entity.nzbn}`);
  console.log(`  Name:             ${entity.name}`);
  console.log(`  Entity type:      ${entity.entityType ?? '—'}`);
  console.log(`  Status:           ${entity.status ?? '—'}`);
  console.log(`  Registered:       ${entity.registrationDate ?? '—'}`);
  console.log(`  Address:          ${entity.address ?? '—'}`);
  console.log(`  City:             ${entity.city ?? '—'}`);
  console.log(`  Source register:  ${entity.sourceRegister ?? '—'}`);

  // Trading names
  if (entity.tradingNames.length > 0) {
    console.log(`  Trading names:    ${entity.tradingNames[0]}`);
    for (let i = 1; i < entity.tradingNames.length; i++) {
      console.log(`                    ${entity.tradingNames[i]}`);
    }
  } else {
    console.log(`  Trading names:    —`);
  }

  // Industry codes
  console.log(`  Industry:         ${entity.industryCode ?? '—'} — ${entity.industryDescription ?? '—'}`);

  // Additional industry codes from raw data
  if (raw.industryCodes && raw.industryCodes.length > 1) {
    for (let i = 1; i < raw.industryCodes.length; i++) {
      const ic = raw.industryCodes[i];
      console.log(`  Industry ${i + 1}:       ${ic.code} — ${ic.description}`);
    }
  }

  // Additional addresses from raw data
  if (raw.addresses && raw.addresses.length > 1) {
    for (const addr of raw.addresses) {
      if (addr.addressType && addr.addressType !== 'REGISTERED' && !addr.endDate) {
        const parts: string[] = [];
        if (addr.address1) parts.push(addr.address1);
        if (addr.city) parts.push(addr.city);
        if (addr.postCode) parts.push(addr.postCode);
        const formatted = parts.length > 0 ? parts.join(', ') : '—';
        console.log(`  ${addr.addressType.toLowerCase().padEnd(16, ' ')} ${formatted}`);
      }
    }
  }

  console.log('─'.repeat(80));
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

const nzbn = process.argv[2];

if (!nzbn) {
  console.error('Usage: npx tsx nz-nzbn/get-entity.ts <nzbn>');
  console.error('Example: npx tsx nz-nzbn/get-entity.ts 9429041910573');
  process.exit(1);
}

if (!validateNzbn(nzbn)) {
  console.error(`Invalid NZBN: "${nzbn}"`);
  console.error('New Zealand Business Numbers are exactly 13 digits.');
  process.exit(1);
}

const apiKey = getApiKey();

try {
  const raw = await getEntity(nzbn, apiKey);
  printEntity(raw);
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
    if (error.status === 404) {
      console.error(`NZBN ${nzbn} not found in the registry.`);
    } else if (error.status === 401) {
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
