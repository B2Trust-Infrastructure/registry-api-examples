/**
 * USA SEC EDGAR — Search for companies / filings by keyword.
 *
 * Usage:
 *   SEC_CONTACT_EMAIL=you@company.com npx tsx usa-sec-edgar/search-companies.ts "Apple"
 *
 * API: https://efts.sec.gov/LATEST/search-index
 *
 * IMPORTANT:
 * - No API key required, but a User-Agent header with your contact email is MANDATORY.
 *   SEC will block requests without a valid User-Agent. Format: "CompanyName contact@email.com"
 * - Hard rate limit: 10 requests per second. Exceeding this will get your IP blocked.
 * - EDGAR covers SEC-registered entities (public companies, investment funds, etc.) only —
 *   it is NOT a general US business registry. There is no federal US business registry;
 *   business registration is handled state-by-state.
 */

import { fetchWithRetry, HttpError, RateLimitError, TimeoutError } from '../_shared/http.js';
import type { EftsSearchResponse } from './types.js';

const EFTS_BASE_URL = 'https://efts.sec.gov/LATEST/search-index';

/**
 * Build the mandatory User-Agent header for SEC EDGAR requests.
 *
 * SEC requires a User-Agent header containing a company name and contact email.
 * Requests without this header will be blocked (HTTP 403).
 * See: https://www.sec.gov/os/accessing-edgar-data
 *
 * @param contactEmail - Contact email address (e.g. "admin@company.com")
 * @returns User-Agent string in the format SEC expects
 */
function buildUserAgent(contactEmail: string): string {
  return `RegistryApiExamples ${contactEmail}`;
}

/**
 * Search SEC EDGAR filings by keyword.
 *
 * This searches the full text of filing documents. To find a specific company,
 * use quoted search terms (e.g. `"Apple Inc"`) for exact matching.
 *
 * @param query - Search query (supports quotes for exact match)
 * @param contactEmail - Contact email for User-Agent header (mandatory)
 * @param forms - Optional form type filter (e.g. "10-K", "10-Q", "8-K")
 * @param startDate - Optional start date (YYYY-MM-DD)
 * @param endDate - Optional end date (YYYY-MM-DD)
 */
export async function searchCompanies(
  query: string,
  contactEmail: string,
  forms?: string,
  startDate?: string,
  endDate?: string
): Promise<EftsSearchResponse> {
  const url = new URL(EFTS_BASE_URL);
  url.searchParams.set('q', `"${query}"`);

  if (forms) {
    url.searchParams.set('forms', forms);
  }

  if (startDate && endDate) {
    url.searchParams.set('dateRange', 'custom');
    url.searchParams.set('startdt', startDate);
    url.searchParams.set('enddt', endDate);
  }

  const response = await fetchWithRetry(url.toString(), {
    method: 'GET',
    headers: {
      'User-Agent': buildUserAgent(contactEmail),
      Accept: 'application/json',
    },
  });

  return (await response.json()) as EftsSearchResponse;
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const query = process.argv[2];
  if (!query) {
    console.error('Usage: SEC_CONTACT_EMAIL=you@company.com npx tsx usa-sec-edgar/search-companies.ts "<query>"');
    process.exit(1);
  }

  const contactEmail = process.env.SEC_CONTACT_EMAIL;
  if (!contactEmail) {
    console.error(
      'Error: SEC_CONTACT_EMAIL environment variable is not set.\n\n' +
        'SEC EDGAR requires a User-Agent header with your contact email.\n' +
        'Requests without it will be blocked (HTTP 403).\n\n' +
        'Run:\n' +
        '  SEC_CONTACT_EMAIL=you@company.com npx tsx usa-sec-edgar/search-companies.ts "Apple"'
    );
    process.exit(1);
  }

  try {
    // Search for 10-K annual reports mentioning the query
    const result = await searchCompanies(query, contactEmail, '10-K');

    const totalHits = result.hits.total.value;
    const relation = result.hits.total.relation === 'gte' ? '(or more)' : '';
    console.log(`Found ${totalHits} ${relation} filings matching "${query}" (10-K only):\n`);

    for (const hit of result.hits.hits.slice(0, 10)) {
      const source = hit._source;
      const names = source.display_names.join(', ');
      const ciks = source.entity_id.join(', ');

      console.log(`  ${source.form_type}  ${source.file_date}  ${names}`);
      console.log(`    CIK: ${ciks}`);
      if (source.file_description) {
        console.log(`    Description: ${source.file_description}`);
      }
      console.log();
    }

    if (totalHits > 10) {
      console.log(`Showing 10 of ${totalHits} results.`);
    }
  } catch (error) {
    if (error instanceof RateLimitError) {
      console.error(
        'Rate limited — SEC EDGAR enforces a hard 10 req/s limit.\n' +
          'Exceeding this will get your IP blocked. Wait and retry.'
      );
    } else if (error instanceof HttpError) {
      console.error(`API error: HTTP ${error.status} ${error.statusText}`);
      if (error.status === 403) {
        console.error(
          'HTTP 403 — likely missing or invalid User-Agent header.\n' +
            'SEC requires User-Agent with contact email. Check SEC_CONTACT_EMAIL.'
        );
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
