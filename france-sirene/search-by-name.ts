/**
 * Search French SIRENE registry by company name.
 *
 * API: INSEE SIRENE v3.11
 * Endpoint: GET /siren?q=denominationUniteLegale:"{query}"
 *
 * Auth: Public access (no API key required since 2024).
 *   Previously required a Bearer token obtained via OAuth2 from
 *   https://api.insee.fr. Many online tutorials still reference the
 *   old auth flow — it is no longer needed for basic queries.
 *
 * Pagination: `nombre` (per_page, max 25!) and `debut` (offset, 0-based).
 *   Requesting nombre > 25 returns HTTP 400. To get more results,
 *   paginate with increasing `debut` values.
 *
 * Usage:
 *   npx tsx france-sirene/search-by-name.ts "Renault"
 *   npx tsx france-sirene/search-by-name.ts "Total Energies" 50
 */

import { fetchWithRetry } from '../_shared/http.js';
import type { SireneUnitesLegalesResponse } from './types.js';
import { parseSireneUniteLegale } from './types.js';

const API_BASE = 'https://api.insee.fr/api-sirene/3.11';

/**
 * Maximum results per request. The INSEE API hard-caps this at 25.
 * Requesting more returns HTTP 400.
 */
const MAX_PER_PAGE = 25;

interface SearchOptions {
  /** Company name to search for. */
  query: string;
  /** Maximum total results to retrieve (will paginate automatically). */
  maxResults?: number;
}

/**
 * Search SIRENE by company name (denominationUniteLegale).
 *
 * Automatically paginates when more results are requested than the
 * API's per-page maximum of 25.
 *
 * Uses Lucene query syntax — the name is wrapped in double quotes
 * for an exact phrase match. Remove the quotes in the query string
 * for a fuzzy/tokenized match.
 */
async function searchByName({ query, maxResults = 25 }: SearchOptions) {
  // Lucene query: exact phrase match on denominationUniteLegale
  const luceneQuery = `denominationUniteLegale:"${query}"`;

  let allResults: SireneUnitesLegalesResponse['unitesLegales'] = [];
  let offset = 0;
  let total = Infinity;

  while (allResults.length < maxResults && offset < total) {
    const pageSize = Math.min(MAX_PER_PAGE, maxResults - allResults.length);

    const params = new URLSearchParams({
      q: luceneQuery,
      nombre: String(pageSize),
      debut: String(offset),
    });

    const url = `${API_BASE}/siren?${params}`;
    console.log(`Fetching: ${url}`);

    const response = await fetchWithRetry(url);
    const data = (await response.json()) as SireneUnitesLegalesResponse;

    total = data.header.total;
    console.log(`Page offset=${offset}: got ${data.unitesLegales.length} of ${total} total results`);

    allResults = allResults.concat(data.unitesLegales);
    offset += data.header.nombre;

    // Safety: stop if API returned fewer results than requested (last page)
    if (data.unitesLegales.length < pageSize) {
      break;
    }
  }

  return { total, results: allResults };
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

async function main() {
  const query = process.argv[2];
  if (!query) {
    console.error('Usage: npx tsx france-sirene/search-by-name.ts "<company name>" [maxResults]');
    console.error('Example: npx tsx france-sirene/search-by-name.ts "Renault"');
    process.exit(1);
  }

  const maxResults = process.argv[3] ? parseInt(process.argv[3], 10) : 25;
  if (isNaN(maxResults) || maxResults < 1) {
    console.error('maxResults must be a positive integer');
    process.exit(1);
  }

  console.log(`\nSearching SIRENE for: "${query}" (max ${maxResults} results)\n`);

  const { total, results } = await searchByName({ query, maxResults });

  console.log(`\nFound ${total} total matches. Retrieved ${results.length}:\n`);

  for (const raw of results) {
    const company = parseSireneUniteLegale(raw);
    console.log(`  SIREN: ${company.siren}`);
    console.log(`  Name:  ${company.name}`);
    console.log(`  Status: ${company.status}`);
    console.log(`  Activity: ${company.activityCode ?? 'N/A'}`);
    console.log(`  Legal category: ${company.legalCategoryCode}`);
    console.log(`  Created: ${company.creationDate}`);
    console.log('');
  }
}

main().catch((error: unknown) => {
  console.error('Error:', error instanceof Error ? error.message : error);
  process.exit(1);
});
