/**
 * Look up a French establishment by SIRET number.
 *
 * API: INSEE SIRENE v3.11
 * Endpoint: GET /siret/{siret}
 *
 * SIRET is the 14-digit establishment-level identifier:
 *   SIRET = SIREN (9 digits, company) + NIC (5 digits, establishment suffix)
 *
 * A single company (SIREN) can have many establishments (SIRETs) — e.g.
 * a head office, branch offices, factories, stores.
 *
 * Auth: Public access (no API key required since 2024).
 *
 * Usage:
 *   npx tsx france-sirene/search-by-siret.ts 54210765113030
 */

import { fetchWithRetry, HttpError } from '../_shared/http.js';
import type { SireneEtablissementsResponse } from './types.js';
import { parseSireneEtablissement } from './types.js';

const API_BASE = 'https://api.insee.fr/api-sirene/3.11';

/** SIRET must be exactly 14 digits. */
const SIRET_REGEX = /^\d{14}$/;

/**
 * Fetch a single establishment by SIRET number.
 *
 * Returns the raw API response. The response contains a single-element
 * `etablissements` array when the SIRET is found.
 *
 * @throws HttpError with status 404 if the SIRET does not exist.
 * @throws HttpError with status 400 if the SIRET format is invalid.
 */
async function getBySiret(siret: string): Promise<SireneEtablissementsResponse> {
  if (!SIRET_REGEX.test(siret)) {
    throw new Error(
      `Invalid SIRET format: "${siret}". Must be exactly 14 digits (SIREN 9 + NIC 5).`
    );
  }

  const url = `${API_BASE}/siret/${siret}`;
  console.log(`Fetching: ${url}`);

  const response = await fetchWithRetry(url);
  const data = (await response.json()) as SireneEtablissementsResponse;

  return data;
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

async function main() {
  const siret = process.argv[2];
  if (!siret) {
    console.error('Usage: npx tsx france-sirene/search-by-siret.ts <14-digit SIRET>');
    console.error('Example: npx tsx france-sirene/search-by-siret.ts 54210765113030');
    process.exit(1);
  }

  console.log(`\nLooking up SIRET: ${siret}\n`);

  try {
    const data = await getBySiret(siret);
    const raw = data.etablissements[0];

    if (!raw) {
      console.log('No data returned for this SIRET.');
      return;
    }

    const establishment = parseSireneEtablissement(raw);

    console.log('Establishment found:');
    console.log(`  SIRET:        ${establishment.siret}`);
    console.log(`  SIREN:        ${establishment.siren}`);
    console.log(`  NIC:          ${establishment.nic}`);
    console.log(`  Company:      ${establishment.companyName}`);
    console.log(`  Head office:  ${establishment.isHeadOffice ? 'Yes' : 'No'}`);
    console.log(`  Status:       ${establishment.status}`);
    console.log(`  Activity:     ${establishment.activityCode ?? 'N/A'}`);
    console.log(`  Address:      ${establishment.address || 'N/A'}`);
    console.log(`  Postal code:  ${establishment.postalCode ?? 'N/A'}`);
    console.log(`  City:         ${establishment.city ?? 'N/A'}`);
    console.log(`  Created:      ${establishment.creationDate}`);

    // Show raw address fields for reference
    const addr = raw.adresseEtablissement;
    if (addr.codePaysEtrangerEtablissement) {
      console.log(`  Foreign country: ${addr.libellePaysEtrangerEtablissement ?? addr.codePaysEtrangerEtablissement}`);
    }
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) {
      console.log(`SIRET ${siret} not found in SIRENE registry.`);
      return;
    }
    throw error;
  }
}

main().catch((error: unknown) => {
  console.error('Error:', error instanceof Error ? error.message : error);
  process.exit(1);
});
