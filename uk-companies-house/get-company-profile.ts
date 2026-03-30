/**
 * UK Companies House — Get full company profile by company number.
 *
 * Usage:
 *   COMPANIES_HOUSE_API_KEY=your_key npx tsx uk-companies-house/get-company-profile.ts 00445790
 *
 * API: https://developer.company-information.service.gov.uk/api/docs/company/company.html
 */

import { fetchWithRetry, HttpError, RateLimitError, TimeoutError } from '../_shared/http.js';
import type { CompanyProfile } from './types.js';

const BASE_URL = 'https://api.company-information.service.gov.uk';

/**
 * Build the Basic auth header for Companies House.
 *
 * The API key is the username and the password is EMPTY.
 * You must base64-encode "apiKey:" (note the trailing colon).
 */
function buildAuthHeader(apiKey: string): string {
  const encoded = Buffer.from(`${apiKey}:`).toString('base64');
  return `Basic ${encoded}`;
}

/**
 * Fetch the full company profile.
 *
 * @param companyNumber - 8-character company number (may include letter prefix, e.g. "SC123456")
 * @param apiKey - Companies House API key
 */
export async function getCompanyProfile(
  companyNumber: string,
  apiKey: string
): Promise<CompanyProfile> {
  const url = `${BASE_URL}/company/${encodeURIComponent(companyNumber)}`;

  const response = await fetchWithRetry(url, {
    method: 'GET',
    headers: {
      Authorization: buildAuthHeader(apiKey),
      Accept: 'application/json',
    },
  });

  return (await response.json()) as CompanyProfile;
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

function formatAddress(addr: CompanyProfile['registered_office_address']): string {
  return [addr.premises, addr.address_line_1, addr.address_line_2, addr.locality, addr.region, addr.postal_code, addr.country]
    .filter(Boolean)
    .join(', ');
}

async function main(): Promise<void> {
  const companyNumber = process.argv[2];
  if (!companyNumber) {
    console.error('Usage: npx tsx uk-companies-house/get-company-profile.ts <companyNumber>');
    console.error('Example: npx tsx uk-companies-house/get-company-profile.ts 00445790');
    process.exit(1);
  }

  const apiKey = process.env.COMPANIES_HOUSE_API_KEY;
  if (!apiKey) {
    console.error(
      'Error: COMPANIES_HOUSE_API_KEY environment variable is not set.\n\n' +
        'Register for a free API key at:\n' +
        '  https://developer.company-information.service.gov.uk/\n\n' +
        'Then run:\n' +
        '  COMPANIES_HOUSE_API_KEY=your_key npx tsx uk-companies-house/get-company-profile.ts 00445790'
    );
    process.exit(1);
  }

  try {
    const profile = await getCompanyProfile(companyNumber, apiKey);

    console.log(`Company: ${profile.company_name}`);
    console.log(`Number:  ${profile.company_number}`);
    console.log(`Status:  ${profile.company_status}`);
    console.log(`Type:    ${profile.type}`);
    console.log(`Created: ${profile.date_of_creation}`);
    if (profile.date_of_cessation) {
      console.log(`Ceased:  ${profile.date_of_cessation}`);
    }
    console.log(`Jurisdiction: ${profile.jurisdiction}`);
    console.log(`Address: ${formatAddress(profile.registered_office_address)}`);

    if (profile.sic_codes && profile.sic_codes.length > 0) {
      console.log(`SIC codes: ${profile.sic_codes.join(', ')}`);
    }

    if (profile.accounts?.last_accounts) {
      console.log(`Last accounts: ${profile.accounts.last_accounts.made_up_to} (${profile.accounts.last_accounts.type})`);
    }

    if (profile.confirmation_statement) {
      console.log(`Confirmation statement due: ${profile.confirmation_statement.next_due}`);
      if (profile.confirmation_statement.overdue) {
        console.log('  WARNING: Confirmation statement is overdue');
      }
    }

    console.log(`\nFlags:`);
    console.log(`  Liquidated: ${profile.has_been_liquidated}`);
    console.log(`  Insolvency history: ${profile.has_insolvency_history}`);
    console.log(`  Charges: ${profile.has_charges}`);

    if (profile.previous_company_names && profile.previous_company_names.length > 0) {
      console.log(`\nPrevious names:`);
      for (const prev of profile.previous_company_names) {
        console.log(`  ${prev.name} (${prev.effective_from} to ${prev.ceased_on})`);
      }
    }
  } catch (error) {
    if (error instanceof RateLimitError) {
      console.error('Rate limited — Companies House allows 600 requests per 5 minutes.');
    } else if (error instanceof HttpError) {
      console.error(`API error: HTTP ${error.status} ${error.statusText}`);
      if (error.status === 401) {
        console.error('Invalid API key. Check your COMPANIES_HOUSE_API_KEY.');
      } else if (error.status === 404) {
        console.error(`Company "${companyNumber}" not found. Check the company number format.`);
        console.error('Company numbers are 8 characters and may include letter prefixes (SC, NI, etc.).');
      }
    } else if (error instanceof TimeoutError) {
      console.error(`Request timed out after ${error.timeoutMs}ms.`);
    } else {
      console.error('Unexpected error:', error);
    }
    process.exit(1);
  }
}

main();
