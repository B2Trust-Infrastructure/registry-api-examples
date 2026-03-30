/**
 * TypeScript interfaces for UK Companies House API responses.
 *
 * API docs: https://developer.company-information.service.gov.uk/api/docs/
 */

// ---------------------------------------------------------------------------
// Search
// ---------------------------------------------------------------------------

/** Response from GET /search/companies?q={query} */
export interface CompanySearchResponse {
  /** Current page index (0-based). */
  page_number: number;
  /** Matches returned per page (max 100). */
  items_per_page: number;
  /** Search result kind — always "search#companies". */
  kind: string;
  /** Total number of matches found. */
  total_results: number;
  /** Matching companies. */
  items: CompanySearchItem[];
  /** Start index of the current page (0-based). */
  start_index: number;
}

export interface CompanySearchItem {
  /** 8-character company number (may start with letters, e.g. "SC123456"). */
  company_number: string;
  /** Registered company name (UPPER CASE). */
  title: string;
  /**
   * Current status.
   * Values: "active" | "dissolved" | "liquidation" | "receivership" |
   *         "converted-closed" | "voluntary-arrangement" |
   *         "insolvency-proceedings" | "administration" | "open" | "closed"
   */
  company_status: string;
  /** ISO 8601 date string, e.g. "1919-11-04". */
  date_of_creation: string;
  /** Single-line summary of the registered address. */
  address_snippet: string;
  /**
   * Company type code.
   * Common values: "ltd", "plc", "llp", "private-unlimited",
   * "private-limited-guarant-nsc", "oversea-company", etc.
   */
  company_type: string;
  /** Resource kind — "searchresults#company". */
  kind: string;
  /** Partial API path, e.g. "/company/00445790". */
  links: { self: string };
  /** Snippet with `<em>` highlighted terms. */
  snippet?: string;
  /** Matched previous names, if any. */
  matches?: { title?: number[]; snippet?: number[] };
  /** Description identifiers for display. */
  description_identifier?: string[];
  /** Human-readable description, e.g. "12345678 - Incorporated on 4 November 1919". */
  description?: string;
}

// ---------------------------------------------------------------------------
// Company Profile
// ---------------------------------------------------------------------------

/** Response from GET /company/{companyNumber} */
export interface CompanyProfile {
  /** 8-character company number. */
  company_number: string;
  /** Registered company name. */
  company_name: string;
  /**
   * Current status.
   * Values: "active" | "dissolved" | "liquidation" | "receivership" |
   *         "converted-closed" | "voluntary-arrangement" |
   *         "insolvency-proceedings" | "administration" | "open" | "closed"
   */
  company_status: string;
  /** Company type code (e.g. "ltd", "plc", "llp"). */
  type: string;
  /** ISO 8601 date string. */
  date_of_creation: string;
  /** Present only if the company has been dissolved/closed. */
  date_of_cessation?: string;
  /** Registered office address. */
  registered_office_address: RegisteredOfficeAddress;
  /**
   * Standard Industrial Classification codes.
   * Array of 5-digit SIC code strings, e.g. ["47110"].
   */
  sic_codes?: string[];
  /** Filing information for annual accounts. */
  accounts?: AccountsInfo;
  /** Confirmation statement (formerly annual return) dates. */
  confirmation_statement?: ConfirmationStatement;
  /** Jurisdiction — e.g. "england-wales", "scotland", "northern-ireland". */
  jurisdiction: string;
  /** Whether the company can file online. */
  can_file: boolean;
  /** Whether the company has been liquidated. */
  has_been_liquidated: boolean;
  /** Whether insolvency history exists. */
  has_insolvency_history: boolean;
  /** Whether charges (mortgages) are registered. */
  has_charges: boolean;
  /** Whether super-secure managing officer information exists. */
  has_super_secure_pscs?: boolean;
  /** Resource kind — "company-profile#company". */
  kind: string;
  /** ETag for caching. */
  etag: string;
  /** Related API resource links. */
  links: CompanyProfileLinks;
  /** Previous company names. */
  previous_company_names?: PreviousCompanyName[];
  /** Company status detail, e.g. "transferred-from-uk". */
  company_status_detail?: string;
  /** External registration number (for overseas companies). */
  external_registration_number?: string;
  /** Date of last full members list (obsolete field, pre-2016). */
  last_full_members_list_date?: string;
  /** Undeliverable registered office address flag. */
  undeliverable_registered_office_address?: boolean;
  /** Registered office is in dispute. */
  registered_office_is_in_dispute?: boolean;
}

export interface RegisteredOfficeAddress {
  address_line_1?: string;
  address_line_2?: string;
  care_of?: string;
  country?: string;
  locality?: string;
  po_box?: string;
  postal_code?: string;
  premises?: string;
  region?: string;
}

export interface AccountsInfo {
  /** Reference date for the accounting period. */
  accounting_reference_date?: { day: string; month: string };
  /** Last accounts filed. */
  last_accounts?: {
    /** ISO 8601 date. */
    made_up_to: string;
    /** Account type, e.g. "full", "small", "micro-entity", "dormant", "unaudited-abridged". */
    type: string;
    /** ISO 8601 date of filing. */
    period_start_on?: string;
    period_end_on?: string;
  };
  /** Next accounts due. */
  next_accounts?: {
    /** ISO 8601 date. */
    due_on: string;
    period_start_on?: string;
    period_end_on?: string;
  };
  /** Whether accounts are overdue. */
  overdue?: boolean;
  /** Next date accounts are due. */
  next_due?: string;
  /** Next date accounts should be made up to. */
  next_made_up_to?: string;
}

export interface ConfirmationStatement {
  /** Last statement date (ISO 8601). */
  last_made_up_to?: string;
  /** Next statement due date (ISO 8601). */
  next_due: string;
  /** Next date the statement should be made up to (ISO 8601). */
  next_made_up_to: string;
  /** Whether the confirmation statement is overdue. */
  overdue: boolean;
}

export interface CompanyProfileLinks {
  self: string;
  filing_history?: string;
  officers?: string;
  persons_with_significant_control?: string;
  persons_with_significant_control_statements?: string;
  charges?: string;
  insolvency?: string;
  registers?: string;
}

export interface PreviousCompanyName {
  /** ISO 8601 date the name became effective. */
  effective_from: string;
  /** ISO 8601 date the name ceased. */
  ceased_on: string;
  /** The previous name. */
  name: string;
}

// ---------------------------------------------------------------------------
// Officers
// ---------------------------------------------------------------------------

/** Response from GET /company/{companyNumber}/officers */
export interface OfficersResponse {
  /** Total number of officers (active + resigned). */
  total_results: number;
  /** Number of active officers. */
  active_count: number;
  /** Number of resigned officers. */
  resigned_count: number;
  /** Items per page in this response (max 100). */
  items_per_page: number;
  /** 0-based start index. */
  start_index: number;
  /** Resource kind — "officer-list". */
  kind: string;
  /** ETag for caching. */
  etag: string;
  /** Officer entries. */
  items: Officer[];
  links: { self: string };
}

export interface Officer {
  /** Full name, usually "SURNAME, Forenames". */
  name: string;
  /**
   * Role held.
   * Values: "director" | "secretary" | "llp-member" | "llp-designated-member" |
   *         "judicial-factor" | "receiver" | "manager" | "nominee-director" |
   *         "nominee-secretary" | "corporate-director" | "corporate-secretary" |
   *         "corporate-llp-member" | "corporate-llp-designated-member" |
   *         "corporate-nominee-director" | "corporate-nominee-secretary"
   */
  officer_role: string;
  /** ISO 8601 appointment date. */
  appointed_on: string;
  /** ISO 8601 resignation date (absent if still active). */
  resigned_on?: string;
  /** Service address (not residential). */
  address: OfficerAddress;
  /** Nationality, e.g. "British". */
  nationality?: string;
  /** Country of residence. */
  country_of_residence?: string;
  /** Month and year of birth. */
  date_of_birth?: { month: number; year: number };
  /** Occupation. */
  occupation?: string;
  /** Related links. */
  links: {
    officer: { appointments: string };
    self?: string;
  };
  /** Identifies the appointment — stable across updates. */
  identification?: {
    identification_type?: string;
    legal_authority?: string;
    legal_form?: string;
    place_registered?: string;
    registration_number?: string;
  };
}

export interface OfficerAddress {
  address_line_1?: string;
  address_line_2?: string;
  care_of?: string;
  country?: string;
  locality?: string;
  postal_code?: string;
  premises?: string;
  region?: string;
}
