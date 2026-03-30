/**
 * Look up a French company by SIREN number.
 *
 * API: INSEE SIRENE v3.11
 * Endpoint: GET /siren/{siren}
 *
 * SIREN is the 9-digit company-level identifier in the French SIRENE registry.
 * Every legal entity (unite legale) registered in France has exactly one SIREN.
 *
 * Auth: Public access (no API key required since 2024).
 *
 * Usage:
 *   npx tsx france-sirene/search-by-siren.ts 542107651
 */

import { fetchWithRetry, HttpError } from '../_shared/http.js';
import type { SireneUnitesLegalesResponse } from './types.js';
import { parseSireneUniteLegale } from './types.js';

const API_BASE = 'https://api.insee.fr/api-sirene/3.11';

/** SIREN must be exactly 9 digits. */
const SIREN_REGEX = /^\d{9}$/;

/**
 * Fetch a single legal entity by SIREN number.
 *
 * Returns the raw API response. The response contains a single-element
 * `unitesLegales` array when the SIREN is found.
 *
 * @throws HttpError with status 404 if the SIREN does not exist.
 * @throws HttpError with status 400 if the SIREN format is invalid.
 */
async function getBySiren(siren: string): Promise<SireneUnitesLegalesResponse> {
  if (!SIREN_REGEX.test(siren)) {
    throw new Error(
      `Invalid SIREN format: "${siren}". Must be exactly 9 digits.`
    );
  }

  const url = `${API_BASE}/siren/${siren}`;
  console.log(`Fetching: ${url}`);

  const response = await fetchWithRetry(url);
  const data = (await response.json()) as SireneUnitesLegalesResponse;

  return data;
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

async function main() {
  const siren = process.argv[2];
  if (!siren) {
    console.error('Usage: npx tsx france-sirene/search-by-siren.ts <9-digit SIREN>');
    console.error('Example: npx tsx france-sirene/search-by-siren.ts 542107651');
    process.exit(1);
  }

  console.log(`\nLooking up SIREN: ${siren}\n`);

  try {
    const data = await getBySiren(siren);
    const raw = data.unitesLegales[0];

    if (!raw) {
      console.log('No data returned for this SIREN.');
      return;
    }

    const company = parseSireneUniteLegale(raw);

    console.log('Company found:');
    console.log(`  SIREN:       ${company.siren}`);
    console.log(`  Name:        ${company.name}`);
    console.log(`  Status:      ${company.status}`);
    console.log(`  Activity:    ${company.activityCode ?? 'N/A'}`);
    console.log(`  Legal cat.:  ${company.legalCategoryCode}`);
    console.log(`  Created:     ${company.creationDate}`);
    console.log(`  Employees:   ${company.employeeBracket ?? 'N/A'}`);
    console.log(`  Category:    ${company.enterpriseCategory ?? 'N/A'}`);

    // Show historical periods
    if (raw.periodesUniteLegale?.length > 1) {
      console.log(`\n  Historical periods (${raw.periodesUniteLegale.length}):`);
      for (const period of raw.periodesUniteLegale.slice(0, 5)) {
        const range = period.dateFin
          ? `${period.dateDebut} to ${period.dateFin}`
          : `${period.dateDebut} to present`;
        console.log(`    ${range} — ${period.denominationUniteLegale ?? '(no name)'} [${period.etatAdministratifUniteLegale}]`);
      }
      if (raw.periodesUniteLegale.length > 5) {
        console.log(`    ... and ${raw.periodesUniteLegale.length - 5} more periods`);
      }
    }
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) {
      console.log(`SIREN ${siren} not found in SIRENE registry.`);
      return;
    }
    throw error;
  }
}

main().catch((error: unknown) => {
  console.error('Error:', error instanceof Error ? error.message : error);
  process.exit(1);
});
