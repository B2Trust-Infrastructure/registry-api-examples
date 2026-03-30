/**
 * USA SEC EDGAR — Get company filings by CIK.
 *
 * Usage:
 *   SEC_CONTACT_EMAIL=you@company.com npx tsx usa-sec-edgar/get-filings.ts 320193
 *
 * API: https://data.sec.gov/submissions/CIK{cik}.json
 *
 * IMPORTANT:
 * - CIK must be zero-padded to 10 digits in the URL (e.g. 320193 -> CIK0000320193).
 * - No API key required, but User-Agent header with contact email is MANDATORY.
 * - Hard rate limit: 10 requests per second.
 * - CIK regex: /^\d{1,10}$/
 */

import { fetchWithRetry, HttpError, RateLimitError, TimeoutError } from '../_shared/http.js';
import type { CompanySubmissions } from './types.js';

const SUBMISSIONS_BASE_URL = 'https://data.sec.gov/submissions';

/**
 * Zero-pad a CIK to 10 digits for use in SEC EDGAR URLs.
 *
 * The SEC Submissions API requires CIK numbers to be zero-padded to exactly
 * 10 digits in the URL path (e.g. CIK "320193" becomes "CIK0000320193").
 *
 * @param cik - CIK number as string or number (1-10 digits)
 * @returns Zero-padded CIK string (10 digits, no "CIK" prefix)
 */
function zeroPadCik(cik: string): string {
  return cik.padStart(10, '0');
}

/**
 * Validate that a string is a valid CIK (1-10 digits).
 */
function isValidCik(cik: string): boolean {
  return /^\d{1,10}$/.test(cik);
}

/**
 * Build the mandatory User-Agent header for SEC EDGAR requests.
 */
function buildUserAgent(contactEmail: string): string {
  return `RegistryApiExamples ${contactEmail}`;
}

/**
 * Fetch company submissions (profile + recent filings) by CIK.
 *
 * Returns company metadata (name, tickers, exchanges, addresses) and
 * the most recent ~1000 filings with form type, date, and document links.
 *
 * @param cik - CIK number (1-10 digits, will be zero-padded automatically)
 * @param contactEmail - Contact email for User-Agent header (mandatory)
 */
export async function getFilings(
  cik: string,
  contactEmail: string
): Promise<CompanySubmissions> {
  const paddedCik = zeroPadCik(cik);
  const url = `${SUBMISSIONS_BASE_URL}/CIK${paddedCik}.json`;

  const response = await fetchWithRetry(url, {
    method: 'GET',
    headers: {
      'User-Agent': buildUserAgent(contactEmail),
      Accept: 'application/json',
    },
  });

  return (await response.json()) as CompanySubmissions;
}

/**
 * Build the full URL to a filing document on SEC.gov.
 *
 * @param cik - CIK number (not zero-padded)
 * @param accessionNumber - Accession number (e.g. "0000320193-24-000081")
 * @param primaryDocument - Primary document filename (e.g. "aapl-20240928.htm")
 * @returns Full URL to the document
 */
function buildDocumentUrl(
  cik: string,
  accessionNumber: string,
  primaryDocument: string
): string {
  // Accession number in the URL path has dashes removed
  const accessionNoDashes = accessionNumber.replace(/-/g, '');
  return `https://www.sec.gov/Archives/edgar/data/${cik}/${accessionNoDashes}/${primaryDocument}`;
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const rawCik = process.argv[2];
  if (!rawCik) {
    console.error(
      'Usage: SEC_CONTACT_EMAIL=you@company.com npx tsx usa-sec-edgar/get-filings.ts <CIK>\n\n' +
        'Examples:\n' +
        '  npx tsx usa-sec-edgar/get-filings.ts 320193      # Apple Inc.\n' +
        '  npx tsx usa-sec-edgar/get-filings.ts 789019      # Microsoft Corp.\n' +
        '  npx tsx usa-sec-edgar/get-filings.ts 1318605     # Tesla Inc.'
    );
    process.exit(1);
  }

  if (!isValidCik(rawCik)) {
    console.error(
      `Error: "${rawCik}" is not a valid CIK.\n` +
        'CIK must be 1-10 digits (e.g. 320193 for Apple Inc.).'
    );
    process.exit(1);
  }

  const contactEmail = process.env.SEC_CONTACT_EMAIL;
  if (!contactEmail) {
    console.error(
      'Error: SEC_CONTACT_EMAIL environment variable is not set.\n\n' +
        'SEC EDGAR requires a User-Agent header with your contact email.\n' +
        'Requests without it will be blocked (HTTP 403).\n\n' +
        'Run:\n' +
        '  SEC_CONTACT_EMAIL=you@company.com npx tsx usa-sec-edgar/get-filings.ts 320193'
    );
    process.exit(1);
  }

  try {
    const company = await getFilings(rawCik, contactEmail);

    // Company info
    console.log(`Company: ${company.name}`);
    console.log(`CIK:     ${company.cik}`);
    if (company.tickers.length > 0) {
      console.log(`Tickers: ${company.tickers.join(', ')} (${company.exchanges.join(', ')})`);
    }
    console.log(`SIC:     ${company.sic} — ${company.sicDescription}`);
    console.log(`Type:    ${company.entityType}`);
    if (company.website) {
      console.log(`Website: ${company.website}`);
    }
    console.log();

    // Recent filings
    const recent = company.filings.recent;
    const filingCount = recent.accessionNumber.length;
    const displayCount = Math.min(filingCount, 15);

    console.log(`Recent filings (${displayCount} of ${filingCount}):\n`);

    for (let i = 0; i < displayCount; i++) {
      const form = recent.form[i];
      const date = recent.filingDate[i];
      const accession = recent.accessionNumber[i];
      const doc = recent.primaryDocument[i];
      const desc = recent.primaryDocDescription[i];

      console.log(`  ${form.padEnd(12)} ${date}  ${desc || doc}`);
      console.log(`    Accession: ${accession}`);
      if (doc) {
        console.log(`    Document:  ${buildDocumentUrl(company.cik, accession, doc)}`);
      }
      console.log();
    }

    if (filingCount > displayCount) {
      console.log(`Showing ${displayCount} of ${filingCount} recent filings.`);
    }

    // Additional filing history files
    if (company.filings.files.length > 0) {
      console.log(
        `\n${company.filings.files.length} additional filing history file(s) available ` +
          'for older filings.'
      );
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
      if (error.status === 404) {
        console.error(`CIK ${rawCik} not found. Verify the CIK number is correct.`);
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
