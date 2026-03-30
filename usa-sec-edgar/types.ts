/**
 * TypeScript interfaces for SEC EDGAR API responses.
 *
 * SEC EDGAR (Electronic Data Gathering, Analysis, and Retrieval) is the US
 * Securities and Exchange Commission's system for receiving, processing, and
 * disseminating corporate filings from publicly traded companies.
 *
 * Key concepts:
 *
 * - **CIK (Central Index Key):** Unique numeric identifier assigned by the SEC
 *   to every filing entity. Up to 10 digits; zero-padded in API URLs
 *   (e.g. CIK 320193 becomes "CIK0000320193" for Apple Inc.).
 *   Regex: /^\d{1,10}$/
 *
 * - **Accession Number:** Unique identifier for each filing, formatted as
 *   "0000320193-24-000081" (filer CIK - year - sequence). Used to locate
 *   specific documents within EDGAR.
 *
 * - **Common form types:**
 *   - 10-K: Annual report (audited financials, business overview)
 *   - 10-Q: Quarterly report (unaudited financials)
 *   - 8-K: Current report (material events: M&A, leadership changes, etc.)
 *   - DEF 14A: Proxy statement (shareholder voting, executive compensation)
 *   - S-1: IPO registration statement
 *   - 4: Insider trading report (officer/director transactions)
 *   - 13F: Institutional investment manager holdings
 *
 * API docs: https://www.sec.gov/search#/q=&dateRange=custom
 * Developer resources: https://www.sec.gov/os/accessing-edgar-data
 * Submissions API: https://data.sec.gov/submissions/
 */

// ---------------------------------------------------------------------------
// EFTS Full-Text Search (https://efts.sec.gov/LATEST/search-index)
// ---------------------------------------------------------------------------

/**
 * Response from the EDGAR Full-Text Search System (EFTS).
 *
 * Endpoint: GET https://efts.sec.gov/LATEST/search-index?q={query}
 *
 * This searches across filing documents (not entity names).
 * Results are individual filings that match the query text.
 */
export interface EftsSearchResponse {
  /** Query metadata. */
  query: {
    /** The search query string. */
    q: string;
    /** Date range filter start (YYYY-MM-DD), if applied. */
    dateRange?: string;
    /** Start date for custom range. */
    startdt?: string;
    /** End date for custom range. */
    enddt?: string;
    /** Form types filter (comma-separated). */
    forms?: string;
  };
  /** Search result hits. */
  hits: {
    /** Total number of matching filings. */
    total: EftsTotalHits;
    /** Array of matching filing documents. */
    hits: EftsHit[];
  };
}

export interface EftsTotalHits {
  /** Number of matching documents. */
  value: number;
  /** Whether the count is exact or a lower bound ("eq" or "gte"). */
  relation: string;
}

export interface EftsHit {
  /** Internal document ID. */
  _id: string;
  /** Relevance score. */
  _score: number;
  /** Filing document source data. */
  _source: EftsHitSource;
}

export interface EftsHitSource {
  /** Filing date (YYYY-MM-DD). */
  file_date: string;
  /** Form type (e.g. "10-K", "10-Q", "8-K"). */
  form_type: string;
  /** Entity names associated with this filing. */
  display_names: string[];
  /** CIK numbers of filing entities. */
  entity_id: string[];
  /** File number (e.g. "001-36743"). */
  file_num: string[];
  /** Accession number without dashes. */
  file_id?: string;
  /** Period of report (YYYY-MM-DD), if applicable. */
  period_of_report?: string;
  /** Filing description or document name. */
  file_description?: string;
}

// ---------------------------------------------------------------------------
// Company Search (EFTS entity search)
// ---------------------------------------------------------------------------

/**
 * Response from the EDGAR company/entity search.
 *
 * Endpoint: GET https://efts.sec.gov/LATEST/search-index?q={query}&forms=10-K
 *
 * Note: EFTS primarily searches filing text, not entity names.
 * For direct company lookup by CIK, use the Submissions API instead.
 */
export interface CompanySearchResponse {
  /** Query metadata. */
  query: {
    q: string;
    forms?: string;
  };
  /** Search result hits. */
  hits: {
    total: EftsTotalHits;
    hits: CompanySearchHit[];
  };
}

export interface CompanySearchHit {
  /** Internal document ID. */
  _id: string;
  /** Relevance score. */
  _score: number;
  /** Source data for matched filing/entity. */
  _source: CompanySearchHitSource;
}

export interface CompanySearchHitSource {
  /** Entity name. */
  entity_name: string;
  /**
   * CIK (Central Index Key) as a string.
   * Zero-pad to 10 digits for Submissions API URLs.
   */
  cik: string;
  /**
   * Entity type.
   * Common values: "operating" (regular companies), "individual",
   * "investment-company", "foreign-government"
   */
  entity_type: string;
  /** Ticker symbols, if publicly traded (e.g. ["AAPL"]). */
  tickers: string[];
  /** Stock exchanges (e.g. ["Nasdaq"]). */
  exchanges: string[];
  /** State or country of incorporation. */
  state_of_inc?: string;
  /** SIC (Standard Industrial Classification) code. */
  sic?: string;
  /** SIC description (e.g. "Electronic Computers"). */
  sic_description?: string;
}

// ---------------------------------------------------------------------------
// Company Submissions / Filings (https://data.sec.gov/submissions/)
// ---------------------------------------------------------------------------

/**
 * Response from the Submissions API for a specific company.
 *
 * Endpoint: GET https://data.sec.gov/submissions/CIK{cik}.json
 *
 * CIK must be zero-padded to 10 digits (e.g. "0000320193" for Apple).
 * This is the primary way to get company info and recent filings.
 */
export interface CompanySubmissions {
  /**
   * CIK as a string (NOT zero-padded in this field).
   * Example: "320193" for Apple Inc.
   */
  cik: string;
  /**
   * Entity type.
   * Common values: "operating", "individual", "investment-company"
   */
  entityType: string;
  /** SEC file number (e.g. "0001-36743"). */
  sic: string;
  /** SIC description. */
  sicDescription: string;
  /** Legal entity name as registered with the SEC. */
  name: string;
  /** Ticker symbols (e.g. ["AAPL"]). */
  tickers: string[];
  /** Stock exchanges (e.g. ["Nasdaq"]). */
  exchanges: string[];
  /** Employer Identification Number (EIN), if available. */
  ein: string;
  /** State or country of incorporation (2-letter code). */
  stateOfIncorporation: string;
  /** Fiscal year end (MMDD format, e.g. "0930" for September 30). */
  fiscalYearEnd: string;
  /** Entity description, if available. */
  description: string;
  /** Website URL, if available. */
  website: string;
  /** Category (e.g. "Large accelerated filer"). */
  category: string;
  /** Phone number. */
  phone: string;
  /** Mailing address. */
  addresses: CompanyAddresses;
  /** Recent filings (most recent ~1000 filings). */
  filings: CompanyFilings;
}

export interface CompanyAddresses {
  /** Mailing address. */
  mailing: CompanyAddress;
  /** Business address. */
  business: CompanyAddress;
}

export interface CompanyAddress {
  street1: string;
  street2: string | null;
  city: string;
  stateOrCountry: string;
  zipCode: string;
  stateOrCountryDescription: string;
}

export interface CompanyFilings {
  /**
   * Recent filings — arrays of filing attributes.
   * All arrays are the same length; index i across all arrays describes one filing.
   */
  recent: RecentFilings;
  /**
   * Additional filing index files for companies with more than ~1000 filings.
   * Each entry points to a separate JSON file with older filings.
   */
  files: FilingsFile[];
}

/**
 * Recent filings data — parallel arrays.
 *
 * Each index position represents one filing. For example:
 * - accessionNumber[0], filingDate[0], form[0] all describe the same filing.
 */
export interface RecentFilings {
  /**
   * Accession numbers (e.g. "0000320193-24-000081").
   * Unique identifier for each filing.
   */
  accessionNumber: string[];
  /** Filing dates (YYYY-MM-DD). */
  filingDate: string[];
  /** Report dates / period of report (YYYY-MM-DD). */
  reportDate: string[];
  /** Date of acceptance by EDGAR (YYYY-MM-DDTHH:MM:SS.sssZ). */
  acceptanceDateTime: string[];
  /** Acting party (e.g. the filing agent). */
  act: string[];
  /**
   * Form types (e.g. "10-K", "10-Q", "8-K", "4", "SC 13G/A").
   * See module-level JSDoc for common form types.
   */
  form: string[];
  /** File numbers (e.g. "001-36743"). */
  fileNumber: string[];
  /** Film numbers (legacy, often empty). */
  filmNumber: string[];
  /** Items reported (for 8-K filings, e.g. "2.02,9.01"). */
  items: string[];
  /** Total size of filing documents in bytes. */
  size: number[];
  /** Whether the filing is an XBRL inline document. */
  isXBRL: number[];
  /** Whether the filing includes inline XBRL. */
  isInlineXBRL: number[];
  /**
   * Primary document filename (e.g. "aapl-20240928.htm").
   * Full URL: https://www.sec.gov/Archives/edgar/data/{cik}/{accessionNoDashes}/{primaryDocument}
   */
  primaryDocument: string[];
  /** Description of the primary document. */
  primaryDocDescription: string[];
}

/**
 * Reference to additional filing history files.
 * Used when a company has more than ~1000 filings.
 */
export interface FilingsFile {
  /** Filename (e.g. "CIK0000320193-submissions-001.json"). */
  name: string;
  /** Number of filings in this file. */
  filingCount: number;
  /** Oldest filing date in this file. */
  filingFrom: string;
  /** Newest filing date in this file. */
  filingTo: string;
}
