/**
 * TypeScript interfaces for the Australian Business Register (ABR) API responses.
 *
 * API docs: https://abr.business.gov.au/Documentation/WebServiceResponse
 *
 * The ABR API is a SOAP/XML web service. These types represent the parsed
 * data extracted from the XML response, not raw XML structures.
 *
 * ABN (Australian Business Number) format:
 *   - 11 digits, e.g. "51824753556"
 *   - First two digits are a checksum
 *   - Regex: /^\d{11}$/
 *   - Spaces are sometimes used for readability: "51 824 753 556"
 *
 * Entity types returned by the API:
 *   - IND = Individual/Sole Trader
 *   - PRV = Australian Private Company
 *   - PUB = Australian Public Company
 *   - TRT = Trust (Discretionary, Fixed, Hybrid, etc.)
 *   - PTR = Partnership
 *   - SGE = State Government Entity
 *   - CGE = Commonwealth Government Entity
 *   - LGE = Local Government Entity
 *   - COP = Co-operative
 *   - SAF = Super Fund
 *   - OIE = Other Incorporated Entity
 *   - UIE = Other Unincorporated Entity
 */

// ---------------------------------------------------------------------------
// ABN Lookup (single entity by ABN)
// ---------------------------------------------------------------------------

/** Parsed result from SearchByABNv202001 SOAP response. */
export interface AbnLookupResult {
  /** The 11-digit Australian Business Number. */
  abn: string;
  /** Current ABN status: "Active" or "Cancelled". */
  abnStatus: string;
  /** Date from which the ABN status is effective (YYYY-MM-DD). */
  abnStatusEffectiveFrom: string;
  /** Current entity status description, e.g. "Active". */
  entityStatus: string;
  /** Entity status code, e.g. "Active". */
  entityStatusCode: string;
  /** Entity type classification. */
  entityType: AbnEntityType;
  /**
   * Primary business name.
   * For companies this is the organisation name.
   * For individuals this may be empty (use individual name fields instead).
   */
  mainName: AbnMainName;
  /** Main business physical address (state and postcode only -- street not provided). */
  mainBusinessPhysicalAddress: AbnAddress;
  /** GST registration status, if available. */
  goodsAndServicesTax?: AbnGstStatus;
}

export interface AbnEntityType {
  /**
   * Entity type code.
   * Common values: "IND", "PRV", "PUB", "TRT", "PTR", "SGE", "CGE",
   * "LGE", "COP", "SAF", "OIE", "UIE".
   */
  entityTypeCode: string;
  /** Human-readable description, e.g. "Australian Private Company". */
  entityDescription: string;
}

export interface AbnMainName {
  /** Organisation name (empty for individuals). */
  organisationName: string;
  /** Relevance score (0-100) returned by the search. */
  score: number;
}

export interface AbnAddress {
  /** State or territory code, e.g. "VIC", "NSW", "QLD". */
  stateCode: string;
  /** Postal code, e.g. "3000". */
  postcode: string;
}

export interface AbnGstStatus {
  /** GST registration status: "Active" or "Cancelled". */
  status: string;
  /** Date from which GST status is effective (YYYY-MM-DD). */
  effectiveFrom: string;
}

// ---------------------------------------------------------------------------
// Name Search (multiple results)
// ---------------------------------------------------------------------------

/** Parsed result from SearchByNamev202001 SOAP response. */
export interface AbnNameSearchResult {
  /** The 11-digit Australian Business Number. */
  abn: string;
  /** Business or entity name. */
  name: string;
  /**
   * Type of name matched.
   * Values: "Main" (trading name), "Business" (registered business name),
   *         "Other" (other name types).
   */
  nameType: string;
  /** Relevance score (0-100). Higher is better. */
  score: number;
}
