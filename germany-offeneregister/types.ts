/**
 * TypeScript interfaces for OffeneRegister.de JSONL records.
 *
 * OffeneRegister.de (maintained by Open Knowledge Foundation Germany) provides
 * bulk data from the German Handelsregister as downloadable JSONL files. Each
 * line in the JSONL file is one company record.
 *
 * Data source: https://offeneregister.de
 * Format: JSONL (one JSON object per line), distributed as .bz2 compressed
 *
 * ## Register Types
 *
 * German companies are filed under two register types, indicated by the prefix
 * of their `company_number`:
 *
 * - **HRA** — Handelsregister Abteilung A (Section A):
 *   Sole proprietors (Einzelunternehmen), general partnerships (OHG),
 *   limited partnerships (KG), branches of foreign companies.
 *
 * - **HRB** — Handelsregister Abteilung B (Section B):
 *   Corporations — GmbH, AG, UG (haftungsbeschrankt), KGaA, SE.
 *   This is where most companies of interest are registered.
 *
 * ## Jurisdiction Codes
 *
 * The `jurisdiction_code` field uses the pattern `de_<state>` where `<state>`
 * is the German federal state abbreviation. Examples:
 *
 * - `de_be` — Berlin
 * - `de_by` — Bayern (Bavaria)
 * - `de_he` — Hessen
 * - `de_nw` — Nordrhein-Westfalen
 * - `de_bw` — Baden-Wurttemberg
 * - `de_ni` — Niedersachsen
 * - `de_sn` — Sachsen
 * - `de_hh` — Hamburg
 * - `de_hb` — Bremen
 * - `de_sh` — Schleswig-Holstein
 * - `de_rp` — Rheinland-Pfalz
 * - `de_sl` — Saarland
 * - `de_bb` — Brandenburg
 * - `de_mv` — Mecklenburg-Vorpommern
 * - `de_st` — Sachsen-Anhalt
 * - `de_th` — Thuringen
 */

// ---------------------------------------------------------------------------
// JSONL record — one line per company in the bulk data file
// ---------------------------------------------------------------------------

/** A single company record as it appears in the OffeneRegister JSONL file. */
export interface OffeneRegisterRecord {
  /**
   * Register number in normalized format, e.g. "K1234B" or "D34033HRB34770".
   *
   * This is the OpenCorporates-style identifier, not necessarily the
   * human-readable German register number. See `native_company_number` for
   * the original German format (e.g. "HRB 12345").
   */
  company_number: string;

  /** Company name as recorded in the Handelsregister. */
  name: string;

  /**
   * German state jurisdiction code, e.g. "de_be" (Berlin), "de_by" (Bavaria).
   * See the module-level JSDoc for the full list.
   */
  jurisdiction_code: string;

  /**
   * Registered address as a single string.
   * May be `null` or empty if no address is on file.
   */
  registered_address: string | null;

  /**
   * Current registration status.
   *
   * Common values:
   * - `"currently registered"` — active company
   * - `"liquidation"` — company is being wound down
   * - `"dissolved"` — company has been dissolved
   */
  current_status: string | null;

  /**
   * ISO 8601 timestamp of when this record was retrieved from
   * the Handelsregister, e.g. "2023-11-15T12:34:56".
   */
  retrieved_at: string;

  /**
   * Original German register number in human-readable format,
   * e.g. "HRB 12345" or "HRA 9876".
   *
   * The prefix indicates the register section:
   * - HRA = Abteilung A (partnerships, sole proprietors)
   * - HRB = Abteilung B (corporations: GmbH, AG, UG, etc.)
   */
  native_company_number: string | null;

  /** Array of officers (directors, managing directors, etc.). */
  officers: OffeneRegisterOfficer[];

  /**
   * Additional data fields that may appear in some records.
   * The JSONL schema is not strictly enforced, so extra fields
   * can be present depending on the data dump version.
   */
  [key: string]: unknown;
}

// ---------------------------------------------------------------------------
// Officer / person associated with the company
// ---------------------------------------------------------------------------

/** An officer (director, managing director, etc.) of a company. */
export interface OffeneRegisterOfficer {
  /** Full name of the officer. */
  name: string;

  /**
   * Position/role title, e.g.:
   * - "Geschaftsfuhrer" (Managing Director, for GmbH)
   * - "Vorstand" (Board Member, for AG)
   * - "Prokurist" (Authorized Signatory)
   * - "Liquidator"
   * - "Personlich haftender Gesellschafter" (General Partner)
   */
  position: string;

  /** Date the officer started in this role (ISO 8601 date string), or `null`. */
  start_date: string | null;

  /** Date the officer left this role (ISO 8601 date string), or `null` if still active. */
  end_date: string | null;

  /** Additional fields that may appear on some officer records. */
  [key: string]: unknown;
}

// ---------------------------------------------------------------------------
// Register type enumeration
// ---------------------------------------------------------------------------

/**
 * German Handelsregister section.
 *
 * - `HRA` — Section A: sole proprietors, partnerships, branches of foreign companies
 * - `HRB` — Section B: corporations (GmbH, AG, UG, KGaA, SE)
 */
export type RegisterType = 'HRA' | 'HRB';

/**
 * Extract the register type (HRA or HRB) from a native company number.
 *
 * @param nativeNumber - e.g. "HRB 12345" or "HRA 9876"
 * @returns The register type, or `null` if the format is unrecognized.
 */
export function extractRegisterType(nativeNumber: string | null): RegisterType | null {
  if (!nativeNumber) return null;
  const upper = nativeNumber.toUpperCase();
  if (upper.startsWith('HRB')) return 'HRB';
  if (upper.startsWith('HRA')) return 'HRA';
  return null;
}

// ---------------------------------------------------------------------------
// Simplified / parsed format — for downstream use
// ---------------------------------------------------------------------------

/** Simplified company record parsed from an OffeneRegister JSONL line. */
export interface OffeneRegisterCompany {
  /** Normalized company number. */
  companyNumber: string;
  /** Company name. */
  name: string;
  /** Jurisdiction code (e.g. "de_be"). */
  jurisdictionCode: string;
  /** Registered address, or `null`. */
  address: string | null;
  /** Current status (e.g. "currently registered"). */
  status: string | null;
  /** Native German register number (e.g. "HRB 12345"). */
  nativeNumber: string | null;
  /** Register type extracted from native number. */
  registerType: RegisterType | null;
  /** When the record was retrieved from the Handelsregister. */
  retrievedAt: string;
  /** Number of officers on record. */
  officerCount: number;
  /** Names of current officers (those without an end_date). */
  currentOfficers: string[];
}

/**
 * Parse a raw OffeneRegister JSONL record into a simplified format.
 */
export function parseRecord(raw: OffeneRegisterRecord): OffeneRegisterCompany {
  const officers = raw.officers ?? [];
  const currentOfficers = officers
    .filter((o) => !o.end_date)
    .map((o) => o.name);

  return {
    companyNumber: raw.company_number,
    name: raw.name,
    jurisdictionCode: raw.jurisdiction_code,
    address: raw.registered_address ?? null,
    status: raw.current_status ?? null,
    nativeNumber: raw.native_company_number ?? null,
    registerType: extractRegisterType(raw.native_company_number ?? null),
    retrievedAt: raw.retrieved_at,
    officerCount: officers.length,
    currentOfficers,
  };
}
