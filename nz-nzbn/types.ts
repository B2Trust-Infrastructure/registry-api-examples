/**
 * TypeScript interfaces for the New Zealand Business Number (NZBN) API.
 *
 * API base: https://api.business.govt.nz/gateway/nzbn/v5/entities
 * Docs: https://api.business.govt.nz/api/explore-apis/by-category?category=nzbn
 *
 * Auth: API key via `Ocp-Apim-Subscription-Key` header (Azure API Management).
 * Register at https://api.business.govt.nz to get an API key.
 *
 * NZBN (New Zealand Business Number) format:
 *   - 13 digits, e.g. "9429041910573"
 *   - Regex: /^\d{13}$/
 *
 * Entity type codes include:
 *   - NZ Limited Company
 *   - NZ Unlimited Company
 *   - Overseas ASIC Company
 *   - Sole Trader
 *   - Partnership
 *   - Trust
 *   - Charitable Trust
 *   - Incorporated Society
 *   - Building Society
 *   - Co-operative Company
 *   - Industrial and Provident Society
 *   - Limited Partnership
 *
 * Entity status codes include:
 *   - "50" = Registered
 *   - "70" = Removed
 *   - "80" = Struck Off / Dissolved
 */

// ---------------------------------------------------------------------------
// Raw API response — search results
// ---------------------------------------------------------------------------

/** Top-level response from /entities name search. */
export interface NzbnSearchResponse {
  /** Array of matching entities. */
  items: NzbnEntitySummary[];
  /** Total number of matching results across all pages. */
  totalItems: number;
  /** Current page number (1-indexed). */
  page: number;
  /** Number of results per page. */
  pageSize: number;
}

/** Entity summary as returned in search results (lighter than full entity). */
export interface NzbnEntitySummary {
  /** 13-digit New Zealand Business Number. */
  nzbn: string;
  /** Primary registered name of the entity. */
  entityName: string;
  /** Entity type code, e.g. "NZ Limited Company". */
  entityTypeCode: string;
  /** Human-readable entity type description. */
  entityTypeDescription: string;
  /** Status code, e.g. "50" for Registered. */
  entityStatusCode: string;
  /** Human-readable status description, e.g. "Registered". */
  entityStatusDescription: string;
}

// ---------------------------------------------------------------------------
// Raw API response — full entity detail
// ---------------------------------------------------------------------------

/** Full entity detail from /entities/{nzbn}. */
export interface NzbnEntityDetail {
  /** 13-digit New Zealand Business Number. */
  nzbn: string;
  /** Primary registered name of the entity. */
  entityName: string;
  /** Entity type code. */
  entityTypeCode: string;
  /** Human-readable entity type description. */
  entityTypeDescription: string;
  /** Status code. */
  entityStatusCode: string;
  /** Human-readable status description. */
  entityStatusDescription: string;
  /** Date of registration (ISO 8601). */
  registrationDate: string;
  /**
   * Trading names (also known as "doing business as" names).
   * An entity may have zero or more trading names that differ from the
   * registered entity name.
   */
  tradingNames?: NzbnTradingName[];
  /** Registered addresses associated with the entity. */
  addresses?: NzbnAddress[];
  /**
   * Industry classification codes (ANZSIC).
   * New Zealand uses the Australian and New Zealand Standard Industrial
   * Classification (ANZSIC) system.
   */
  industryCodes?: NzbnIndustryCode[];
  /** Source register from which this entity originates. */
  sourceRegister?: string;
  /** Source register unique identifier. */
  sourceRegisterUniqueId?: string;
}

/** Trading name associated with an entity. */
export interface NzbnTradingName {
  /** The trading name. */
  name: string;
  /** Unique identifier for this trading name record. */
  uniqueIdentifier?: string;
  /** Status of the trading name. */
  status?: string;
  /** Start date of the trading name (ISO 8601). */
  startDate?: string;
  /** End date of the trading name, if no longer active (ISO 8601). */
  endDate?: string;
}

/** Address associated with an entity. */
export interface NzbnAddress {
  /** Address type, e.g. "REGISTERED", "SERVICE", "POSTAL". */
  addressType?: string;
  /** First line of the address. */
  address1?: string;
  /** Second line of the address. */
  address2?: string;
  /** Third line of the address. */
  address3?: string;
  /** Suburb or locality. */
  suburb?: string;
  /** City or town. */
  city?: string;
  /** Region or state. */
  region?: string;
  /** Country code, ISO 3166-1 alpha-2. */
  countryCode?: string;
  /** Postal code. */
  postCode?: string;
  /** Start date of this address record (ISO 8601). */
  startDate?: string;
  /** End date of this address record, if no longer current (ISO 8601). */
  endDate?: string;
}

/** Industry classification code (ANZSIC-based). */
export interface NzbnIndustryCode {
  /** ANZSIC classification code, e.g. "I510100". */
  code: string;
  /** Human-readable description of the industry activity. */
  description: string;
}

// ---------------------------------------------------------------------------
// Simplified / parsed format — for downstream use
// ---------------------------------------------------------------------------

/** Simplified entity record, parsed from the raw NZBN response. */
export interface NzbnEntity {
  /** 13-digit New Zealand Business Number. */
  nzbn: string;
  /** Primary registered name of the entity. */
  name: string;
  /** Entity type description, e.g. "NZ Limited Company". */
  entityType: string | null;
  /** Entity status description, e.g. "Registered". */
  status: string | null;
  /** Date of registration (ISO 8601). */
  registrationDate: string | null;
  /** Trading names (business names used publicly). */
  tradingNames: string[];
  /** Formatted registered address. */
  address: string | null;
  /** City or town. */
  city: string | null;
  /** Primary industry code (ANZSIC). */
  industryCode: string | null;
  /** Primary industry description. */
  industryDescription: string | null;
  /** Source register name. */
  sourceRegister: string | null;
}

/**
 * Parse a full NZBN entity detail into a simplified, flat format.
 */
export function parseNzbnEntity(raw: NzbnEntityDetail): NzbnEntity {
  const registeredAddr = raw.addresses?.find(
    (a) => a.addressType === 'REGISTERED' && !a.endDate
  ) ?? raw.addresses?.[0];

  const formatAddress = (): string | null => {
    if (!registeredAddr) return null;
    const parts: string[] = [];
    if (registeredAddr.address1) parts.push(registeredAddr.address1);
    if (registeredAddr.address2) parts.push(registeredAddr.address2);
    if (registeredAddr.suburb) parts.push(registeredAddr.suburb);
    if (registeredAddr.city && registeredAddr.postCode) {
      parts.push(`${registeredAddr.city} ${registeredAddr.postCode}`);
    } else if (registeredAddr.city) {
      parts.push(registeredAddr.city);
    }
    return parts.length > 0 ? parts.join(', ') : null;
  };

  const activeTradingNames = (raw.tradingNames ?? [])
    .filter((tn) => !tn.endDate)
    .map((tn) => tn.name);

  const primaryIndustry = raw.industryCodes?.[0] ?? null;

  return {
    nzbn: raw.nzbn,
    name: raw.entityName,
    entityType: raw.entityTypeDescription ?? raw.entityTypeCode ?? null,
    status: raw.entityStatusDescription ?? raw.entityStatusCode ?? null,
    registrationDate: raw.registrationDate ?? null,
    tradingNames: activeTradingNames,
    address: formatAddress(),
    city: registeredAddr?.city ?? null,
    industryCode: primaryIndustry?.code ?? null,
    industryDescription: primaryIndustry?.description ?? null,
    sourceRegister: raw.sourceRegister ?? null,
  };
}

/**
 * Parse a search result summary into a simplified format.
 * Search results contain less data than full entity lookups.
 */
export function parseNzbnSummary(raw: NzbnEntitySummary): NzbnEntity {
  return {
    nzbn: raw.nzbn,
    name: raw.entityName,
    entityType: raw.entityTypeDescription ?? raw.entityTypeCode ?? null,
    status: raw.entityStatusDescription ?? raw.entityStatusCode ?? null,
    registrationDate: null,
    tradingNames: [],
    address: null,
    city: null,
    industryCode: null,
    industryDescription: null,
    sourceRegister: null,
  };
}
