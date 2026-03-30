/**
 * UK Companies House — List officers for a company.
 *
 * Usage:
 *   COMPANIES_HOUSE_API_KEY=your_key npx tsx uk-companies-house/get-officers.ts 00445790
 *
 * API: https://developer.company-information.service.gov.uk/api/docs/company/company_number/officers/officerList.html
 */

import { fetchWithRetry, HttpError, RateLimitError, TimeoutError } from '../_shared/http.js';
import type { OfficersResponse, Officer } from './types.js';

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
 * Fetch the list of officers for a company.
 *
 * @param companyNumber - 8-character company number (may include letter prefix)
 * @param apiKey - Companies House API key
 * @param itemsPerPage - Results per page (max 100, default 35)
 * @param startIndex - 0-based start index for pagination
 */
export async function getOfficers(
  companyNumber: string,
  apiKey: string,
  itemsPerPage = 35,
  startIndex = 0
): Promise<OfficersResponse> {
  const clampedPerPage = Math.min(Math.max(1, itemsPerPage), 100);

  const url = new URL(`/company/${encodeURIComponent(companyNumber)}/officers`, BASE_URL);
  url.searchParams.set('items_per_page', String(clampedPerPage));
  url.searchParams.set('start_index', String(startIndex));

  const response = await fetchWithRetry(url.toString(), {
    method: 'GET',
    headers: {
      Authorization: buildAuthHeader(apiKey),
      Accept: 'application/json',
    },
  });

  return (await response.json()) as OfficersResponse;
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

function formatOfficer(officer: Officer): string {
  const status = officer.resigned_on ? `resigned ${officer.resigned_on}` : 'active';
  const role = officer.officer_role.replace(/-/g, ' ');
  const lines = [`  ${officer.name}  (${role}, ${status})`];
  lines.push(`    Appointed: ${officer.appointed_on}`);

  if (officer.nationality) {
    lines.push(`    Nationality: ${officer.nationality}`);
  }
  if (officer.occupation) {
    lines.push(`    Occupation: ${officer.occupation}`);
  }
  if (officer.date_of_birth) {
    lines.push(`    Born: ${officer.date_of_birth.month}/${officer.date_of_birth.year}`);
  }

  const addrParts = [
    officer.address.premises,
    officer.address.address_line_1,
    officer.address.address_line_2,
    officer.address.locality,
    officer.address.region,
    officer.address.postal_code,
    officer.address.country,
  ].filter(Boolean);

  if (addrParts.length > 0) {
    lines.push(`    Address: ${addrParts.join(', ')}`);
  }

  return lines.join('\n');
}

async function main(): Promise<void> {
  const companyNumber = process.argv[2];
  if (!companyNumber) {
    console.error('Usage: npx tsx uk-companies-house/get-officers.ts <companyNumber>');
    console.error('Example: npx tsx uk-companies-house/get-officers.ts 00445790');
    process.exit(1);
  }

  const apiKey = process.env.COMPANIES_HOUSE_API_KEY;
  if (!apiKey) {
    console.error(
      'Error: COMPANIES_HOUSE_API_KEY environment variable is not set.\n\n' +
        'Register for a free API key at:\n' +
        '  https://developer.company-information.service.gov.uk/\n\n' +
        'Then run:\n' +
        '  COMPANIES_HOUSE_API_KEY=your_key npx tsx uk-companies-house/get-officers.ts 00445790'
    );
    process.exit(1);
  }

  try {
    const result = await getOfficers(companyNumber, apiKey);

    console.log(`Officers for company ${companyNumber}:`);
    console.log(`  Total: ${result.total_results}  |  Active: ${result.active_count}  |  Resigned: ${result.resigned_count}\n`);

    for (const officer of result.items) {
      console.log(formatOfficer(officer));
      console.log();
    }

    if (result.total_results > result.start_index + result.items.length) {
      console.log(
        `Showing ${result.items.length} of ${result.total_results} officers. ` +
          'Use start_index to paginate.'
      );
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
