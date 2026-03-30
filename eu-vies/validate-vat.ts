/**
 * EU VIES -- Validate a VAT number
 *
 * Validates a European VAT number against the VIES (VAT Information Exchange
 * System) REST API. Returns validity status and, for most EU countries,
 * the registered company name and address.
 *
 * Auth: None
 * Rate limits: Undocumented. Throttling observed on high-volume usage.
 *   The API may return MS_MAX_CONCURRENT_REQ or GLOBAL_MAX_CONCURRENT_REQ
 *   errors when overloaded.
 *
 * Usage:
 *   npx tsx eu-vies/validate-vat.ts "PL5213003700"
 *   npx tsx eu-vies/validate-vat.ts PL 5213003700
 */

import { fetchWithRetry, HttpError, TimeoutError } from '../_shared/http.js';
import type { ViesCheckVatResponse } from './types.js';
import { EU_MEMBER_STATE_CODES, type EuMemberStateCode } from './types.js';

const VIES_API_URL =
  'https://ec.europa.eu/taxation_customs/vies/rest-api/check-vat-number';

/** Countries known to not return name/address in VIES responses. */
const NO_DETAIL_COUNTRIES: ReadonlySet<string> = new Set(['DE', 'ES']);

/**
 * Parse a VAT input into country code and number.
 *
 * Accepts either:
 * - A single combined string: "PL5213003700" or "EL123456789"
 * - Two separate arguments: ("PL", "5213003700")
 */
function parseVatInput(
  arg1: string,
  arg2?: string
): { countryCode: string; vatNumber: string } {
  if (arg2) {
    return { countryCode: arg1.toUpperCase(), vatNumber: arg2 };
  }

  // Combined format: first 2 chars = country code, rest = number
  if (arg1.length < 3) {
    throw new Error(
      `Invalid VAT number "${arg1}". Expected format: CC123456789 (e.g., PL5213003700)`
    );
  }

  const countryCode = arg1.slice(0, 2).toUpperCase();
  const vatNumber = arg1.slice(2);

  return { countryCode, vatNumber };
}

/**
 * Validate that a country code is a recognized EU member state for VIES.
 */
function validateCountryCode(code: string): asserts code is EuMemberStateCode {
  if (
    !(EU_MEMBER_STATE_CODES as readonly string[]).includes(code)
  ) {
    throw new Error(
      `Invalid country code "${code}". Must be one of: ${EU_MEMBER_STATE_CODES.join(', ')}.\n` +
        `Note: Greece uses "EL" (not "GR") for VIES purposes.`
    );
  }
}

/**
 * Check a VAT number against the VIES API.
 */
async function checkVatNumber(
  countryCode: string,
  vatNumber: string
): Promise<ViesCheckVatResponse> {
  validateCountryCode(countryCode);

  console.log(`Validating VAT number: ${countryCode}${vatNumber}`);
  console.log(`API: POST ${VIES_API_URL}\n`);

  const response = await fetchWithRetry(
    VIES_API_URL,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ countryCode, vatNumber }),
    },
    2, // retries
    10_000 // timeout
  );

  const data: unknown = await response.json();

  // Validate response shape
  if (
    typeof data !== 'object' ||
    data === null ||
    !('isValid' in data) ||
    !('vatNumber' in data)
  ) {
    throw new Error(
      'Unexpected API response format. The VIES API may have changed.'
    );
  }

  return data as ViesCheckVatResponse;
}

/**
 * Print the validation result in a clean, readable format.
 */
function printResult(result: ViesCheckVatResponse): void {
  const fullVat = `${result.countryCode}${result.vatNumber}`;
  const status = result.isValid ? 'VALID' : 'INVALID';

  console.log('─'.repeat(70));
  console.log(`  VAT Number:     ${fullVat}`);
  console.log(`  Status:         ${status}`);
  console.log(`  Request Date:   ${result.requestDate}`);
  console.log(`  Request ID:     ${result.requestIdentifier}`);

  if (result.userError && result.userError !== 'VALID') {
    console.log(`  Error Code:     ${result.userError}`);
  }

  // Name and address handling
  const hasName =
    result.name && result.name !== '---' && result.name.trim() !== '';
  const hasAddress =
    result.address && result.address !== '---' && result.address.trim() !== '';

  if (hasName) {
    console.log(`  Company Name:   ${result.name}`);
  }
  if (hasAddress) {
    console.log(`  Address:        ${result.address}`);
  }

  if (!hasName && !hasAddress && result.isValid) {
    const isNoDetailCountry = NO_DETAIL_COUNTRIES.has(result.countryCode);
    if (isNoDetailCountry) {
      console.log(
        `  Company Name:   (not disclosed -- ${result.countryCode} does not return name/address via VIES)`
      );
      console.log(
        `  Address:        (not disclosed -- ${result.countryCode} does not return name/address via VIES)`
      );
    } else {
      console.log(`  Company Name:   (not available)`);
      console.log(`  Address:        (not available)`);
    }
  }

  console.log('─'.repeat(70));
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

const arg1 = process.argv[2];
const arg2 = process.argv[3];

if (!arg1) {
  console.error('Usage: npx tsx eu-vies/validate-vat.ts <VAT-number>');
  console.error('       npx tsx eu-vies/validate-vat.ts <country-code> <number>');
  console.error('');
  console.error('Examples:');
  console.error('  npx tsx eu-vies/validate-vat.ts "PL5213003700"');
  console.error('  npx tsx eu-vies/validate-vat.ts PL 5213003700');
  console.error('  npx tsx eu-vies/validate-vat.ts "DE812526315"');
  console.error('  npx tsx eu-vies/validate-vat.ts "EL123456789"     # Greece uses EL, not GR');
  process.exit(1);
}

try {
  const { countryCode, vatNumber } = parseVatInput(arg1, arg2);
  const result = await checkVatNumber(countryCode, vatNumber);
  printResult(result);
} catch (error) {
  if (error instanceof TimeoutError) {
    console.error(
      `Request timed out after ${error.timeoutMs}ms. The VIES API or the member state service may be slow -- try again.`
    );
    process.exit(1);
  }
  if (error instanceof HttpError) {
    console.error(`HTTP error ${error.status}: ${error.statusText}`);
    if (error.body) {
      console.error(`Response: ${error.body.slice(0, 500)}`);
    }
    process.exit(1);
  }
  if (error instanceof Error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
  throw error;
}
