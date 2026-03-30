/**
 * Norway Brreg — Get company by organisation number
 *
 * Fetches a single company profile from the Norwegian Bronnoysundregistrene
 * (Entity Register) by its 9-digit organisation number.
 *
 * Unlike the search endpoint, the single-entity endpoint returns the entity
 * directly (no `_embedded` wrapper).
 *
 * Auth: None — fully open, no registration needed
 * Rate limits: Not documented, very generous
 *
 * Usage:
 *   npx tsx norway-brreg/get-company.ts 923609016
 *   npx tsx norway-brreg/get-company.ts 985985985
 */

import { fetchWithRetry, HttpError, TimeoutError } from '../_shared/http.js';
import type { BrregEnhetRaw } from './types.js';
import { parseBrregEnhet } from './types.js';

const BRREG_API_BASE = 'https://data.brreg.no/enhetsregisteret/api/enheter';

/** Validate that the input looks like a Norwegian organisation number. */
function validateOrgNumber(input: string): boolean {
  return /^\d{9}$/.test(input);
}

async function getCompany(orgNumber: string): Promise<BrregEnhetRaw> {
  const url = `${BRREG_API_BASE}/${orgNumber}`;

  console.log(`Fetching Brreg entity: ${orgNumber}`);
  console.log(`URL: ${url}\n`);

  const response = await fetchWithRetry(url, {
    headers: {
      'Accept': 'application/json',
    },
  });

  const data: BrregEnhetRaw = await response.json() as BrregEnhetRaw;

  // Validate that we received a meaningful response
  if (!data.organisasjonsnummer || !data.navn) {
    throw new Error('Malformed response: missing organisasjonsnummer or navn');
  }

  return data;
}

function printCompany(raw: BrregEnhetRaw): void {
  const company = parseBrregEnhet(raw);

  console.log('─'.repeat(80));
  console.log(`  Org. number:    ${company.organisationNumber}`);
  console.log(`  Name:           ${company.name}`);
  console.log(`  Legal form:     ${company.legalFormCode ?? '—'} (${company.legalFormDescription ?? '—'})`);
  console.log(`  Registered:     ${company.registrationDate ?? '—'}`);
  console.log(`  Address:        ${company.address ?? '—'}`);
  console.log(`  Postal code:    ${company.postalCode ?? '—'}`);
  console.log(`  City:           ${company.city ?? '—'}`);
  console.log(`  Municipality:   ${company.municipality ?? '—'}`);
  console.log(`  Industry:       ${company.industryCode ?? '—'} — ${company.industryDescription ?? '—'}`);
  console.log(`  Employees:      ${company.employeeCount ?? '—'}`);
  console.log(`  Website:        ${company.website ?? '—'}`);

  // Registration flags
  const flags: string[] = [];
  if (raw.registrertIForetaksregisteret) flags.push('Business Register');
  if (raw.registrertIMvaregisteret) flags.push('VAT Register');
  if (raw.registrertIStiftelsesregisteret) flags.push('Foundation Register');
  if (raw.registrertIFrivillighetsregisteret) flags.push('Volunteer Register');
  console.log(`  Registered in:  ${flags.length > 0 ? flags.join(', ') : '—'}`);

  // Status flags
  if (company.isBankrupt) {
    console.log(`  Status:         BANKRUPT`);
  } else if (company.isUnderLiquidation) {
    console.log(`  Status:         UNDER LIQUIDATION`);
  } else {
    console.log(`  Status:         Active`);
  }

  // Secondary industry codes
  if (raw.naeringskode2) {
    console.log(`  Industry 2:     ${raw.naeringskode2.kode} — ${raw.naeringskode2.beskrivelse}`);
  }
  if (raw.naeringskode3) {
    console.log(`  Industry 3:     ${raw.naeringskode3.kode} — ${raw.naeringskode3.beskrivelse}`);
  }

  // Sector
  if (raw.institusjonellSektorkode) {
    console.log(`  Sector:         ${raw.institusjonellSektorkode.kode} — ${raw.institusjonellSektorkode.beskrivelse}`);
  }

  console.log('─'.repeat(80));
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

const orgNumber = process.argv[2];

if (!orgNumber) {
  console.error('Usage: npx tsx norway-brreg/get-company.ts <organisation-number>');
  console.error('Example: npx tsx norway-brreg/get-company.ts 923609016');
  process.exit(1);
}

if (!validateOrgNumber(orgNumber)) {
  console.error(`Invalid organisation number: "${orgNumber}"`);
  console.error('Norwegian organisation numbers are exactly 9 digits.');
  process.exit(1);
}

try {
  const raw = await getCompany(orgNumber);
  printCompany(raw);
} catch (error) {
  if (error instanceof TimeoutError) {
    console.error(`Request timed out after ${error.timeoutMs}ms. Try again.`);
    process.exit(1);
  }
  if (error instanceof HttpError) {
    if (error.status === 404) {
      console.error(`Organisation number ${orgNumber} not found in Brreg.`);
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
