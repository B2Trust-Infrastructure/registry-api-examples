/**
 * UK Companies House — Search companies by name.
 *
 * Usage:
 *   COMPANIES_HOUSE_API_KEY=your_key npx tsx uk-companies-house/search-by-name.ts "Tesco"
 *
 * API: https://developer.company-information.service.gov.uk/api/docs/search/search.html
 */

import { fetchWithRetry, HttpError, RateLimitError, TimeoutError } from '../_shared/http.js';
import type { CompanySearchResponse } from './types.js';

const BASE_URL = 'https://api.company-information.service.gov.uk';

/**
 * Build the Basic auth header for Companies House.
 *
 * IMPORTANT: Companies House uses an unusual Basic auth scheme.
 * The API key is the username and the password is EMPTY.
 * You must base64-encode "apiKey:" (note the trailing colon).
 *
 * This is the #1 mistake developers make when integrating this API.
 */
function buildAuthHeader(apiKey: string): string {
  const encoded = Buffer.from(`${apiKey}:`).toString('base64');
  return `Basic ${encoded}`;
}

/**
 * Search for companies by name.
 *
 * @param query - Company name to search for
 * @param apiKey - Companies House API key
 * @param itemsPerPage - Results per page (max 100, default 20)
 * @param startIndex - 0-based start index for pagination
 */
export async function searchByName(
  query: string,
  apiKey: string,
  itemsPerPage = 20,
  startIndex = 0
): Promise<CompanySearchResponse> {
  const clampedPerPage = Math.min(Math.max(1, itemsPerPage), 100);

  const url = new URL('/search/companies', BASE_URL);
  url.searchParams.set('q', query);
  url.searchParams.set('items_per_page', String(clampedPerPage));
  url.searchParams.set('start_index', String(startIndex));

  const response = await fetchWithRetry(url.toString(), {
    method: 'GET',
    headers: {
      Authorization: buildAuthHeader(apiKey),
      Accept: 'application/json',
    },
  });

  return (await response.json()) as CompanySearchResponse;
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const query = process.argv[2];
  if (!query) {
    console.error('Usage: npx tsx uk-companies-house/search-by-name.ts "<company name>"');
    process.exit(1);
  }

  const apiKey = process.env.COMPANIES_HOUSE_API_KEY;
  if (!apiKey) {
    console.error(
      'Error: COMPANIES_HOUSE_API_KEY environment variable is not set.\n\n' +
        'Register for a free API key at:\n' +
        '  https://developer.company-information.service.gov.uk/\n\n' +
        'Then run:\n' +
        '  COMPANIES_HOUSE_API_KEY=your_key npx tsx uk-companies-house/search-by-name.ts "Tesco"'
    );
    process.exit(1);
  }

  try {
    const result = await searchByName(query, apiKey);

    console.log(`Found ${result.total_results} results for "${query}":\n`);

    for (const item of result.items) {
      console.log(`  ${item.company_number}  ${item.title}`);
      console.log(`    Status: ${item.company_status}  |  Type: ${item.company_type}`);
      console.log(`    Created: ${item.date_of_creation}`);
      console.log(`    Address: ${item.address_snippet}`);
      console.log();
    }

    if (result.total_results > result.items.length) {
      console.log(
        `Showing ${result.items.length} of ${result.total_results} results. ` +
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
