/**
 * TypeScript interfaces for the EU VIES VAT validation REST API.
 *
 * API endpoint: https://ec.europa.eu/taxation_customs/vies/rest-api/check-vat-number
 *
 * The VIES API validates EU VAT numbers and optionally returns company name
 * and address. However, data availability varies by member state:
 *
 * **Countries that return name and address:**
 *   AT, BE, BG, CY, CZ, DK, EE, EL (Greece), FI, FR, HR, HU, IE, IT, LT,
 *   LU, LV, MT, NL, PL, PT, RO, SE, SI, SK
 *
 * **Countries that return valid/invalid only (no name or address):**
 *   DE, ES
 *
 * Note: Greece uses country code "EL" in VIES, not "GR".
 */

// ---------------------------------------------------------------------------
// Valid EU member state codes for VIES
// ---------------------------------------------------------------------------

/** All EU member state codes accepted by the VIES API. */
export const EU_MEMBER_STATE_CODES = [
  'AT', 'BE', 'BG', 'CY', 'CZ', 'DE', 'DK', 'EE', 'EL', 'ES',
  'FI', 'FR', 'HR', 'HU', 'IE', 'IT', 'LT', 'LU', 'LV', 'MT',
  'NL', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK',
] as const;

/** Union type of valid EU member state codes for VIES. */
export type EuMemberStateCode = typeof EU_MEMBER_STATE_CODES[number];

// ---------------------------------------------------------------------------
// VIES API response
// ---------------------------------------------------------------------------

/**
 * Response from the VIES REST API `check-vat-number` endpoint.
 *
 * All fields are always present in the response, but `name` and `address`
 * may be empty strings ("---" or "") for countries that do not disclose
 * this information (notably DE and ES).
 */
export interface ViesCheckVatResponse {
  /** Whether the VAT number is currently valid and active. */
  isValid: boolean;

  /** ISO date string of when the request was processed (e.g., "2026-03-30T12:00:00.000+02:00"). */
  requestDate: string;

  /**
   * Error/status code for the request.
   *
   * Common values:
   * - `"VALID"` — successful validation
   * - `"INVALID_INPUT"` — malformed VAT number or country code
   * - `"SERVICE_UNAVAILABLE"` — member state service is down
   * - `"MS_UNAVAILABLE"` — member state service temporarily unavailable
   * - `"TIMEOUT"` — member state service timed out
   * - `"MS_MAX_CONCURRENT_REQ"` — too many concurrent requests to member state
   * - `"GLOBAL_MAX_CONCURRENT_REQ"` — too many concurrent requests globally
   */
  userError: string;

  /**
   * Company name registered with the VAT number.
   *
   * Returns the registered business name for most EU countries.
   * Returns "---" or an empty string for DE and ES.
   */
  name: string;

  /**
   * Company address registered with the VAT number.
   *
   * Returns the registered business address for most EU countries.
   * Returns "---" or an empty string for DE and ES.
   */
  address: string;

  /** Unique identifier for this specific request (useful for audit trails). */
  requestIdentifier: string;

  /** The VAT number that was queried (without the country code prefix). */
  vatNumber: string;

  /** The 2-letter EU member state code that was queried. */
  countryCode: string;
}

// ---------------------------------------------------------------------------
// Request body
// ---------------------------------------------------------------------------

/** Request body for the VIES `check-vat-number` endpoint. */
export interface ViesCheckVatRequest {
  /** 2-letter EU member state code (e.g., "PL", "DE", "EL" for Greece). */
  countryCode: string;

  /** VAT number without the country code prefix (e.g., "5213003700"). */
  vatNumber: string;
}
