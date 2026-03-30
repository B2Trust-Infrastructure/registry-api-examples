/**
 * TypeScript interfaces for the Norwegian Bronnoysundregistrene (Brreg) API.
 *
 * The Brreg Enhetsregisteret API returns HAL+JSON format. Search results are
 * nested inside `_embedded.enheter`, NOT at the top level. Single-entity
 * lookups return the entity directly (no `_embedded` wrapper).
 *
 * API base: https://data.brreg.no/enhetsregisteret/api
 * Docs: https://data.brreg.no/enhetsregisteret/api/docs/index.html
 *
 * All field names are in Norwegian. JSDoc comments provide English translations.
 */

// ---------------------------------------------------------------------------
// Raw API response — HAL+JSON search results
// ---------------------------------------------------------------------------

/** Top-level HAL+JSON response from /enheter name search. */
export interface BrregSearchResponse {
  /** Embedded results — only present when there are matches. */
  _embedded?: BrregEmbedded;
  /** HAL pagination links. */
  _links?: BrregLinks;
  /** Pagination metadata. */
  page?: BrregPage;
}

/** Container for embedded entity arrays. */
export interface BrregEmbedded {
  /** Array of matching companies (enheter = entities/units). */
  enheter: BrregEnhetRaw[];
}

/** HAL link object. */
export interface BrregLink {
  /** URL for this link relation. */
  href: string;
}

/** HAL pagination links. */
export interface BrregLinks {
  /** Link to the current page. */
  self?: BrregLink;
  /** Link to the next page of results. */
  next?: BrregLink;
  /** Link to the previous page of results. */
  prev?: BrregLink;
  /** Link to the first page. */
  first?: BrregLink;
  /** Link to the last page. */
  last?: BrregLink;
}

/** Pagination metadata returned alongside search results. */
export interface BrregPage {
  /** Page size (number of results per page). */
  size: number;
  /** Total number of matching elements across all pages. */
  totalElements: number;
  /** Total number of pages. */
  totalPages: number;
  /** Current page number (0-indexed). */
  number: number;
}

// ---------------------------------------------------------------------------
// Raw entity (enhet) — fields as returned by the API
// ---------------------------------------------------------------------------

/** A single company/entity as returned by the Brreg API. */
export interface BrregEnhetRaw {
  /** Organisation number — 9-digit unique identifier (organisasjonsnummer). */
  organisasjonsnummer: string;
  /** Company name (navn). */
  navn: string;
  /** Organisation form (organisasjonsform) — legal type code and description. */
  organisasjonsform?: BrregOrganisasjonsform;
  /** Date of registration in the Entity Register (registreringsdatoEnhetsregisteret). ISO 8601. */
  registreringsdatoEnhetsregisteret?: string;
  /** Date the entity was established/founded (stiftelsesdato). ISO 8601. */
  stiftelsesdato?: string;
  /** Business address — main operating address (forretningsadresse). */
  forretningsadresse?: BrregAdresse;
  /** Postal address — mailing address (postadresse). */
  postadresse?: BrregAdresse;
  /** Primary industry/activity code (naeringskode1) — NACE-based. */
  naeringskode1?: BrregNaeringskode;
  /** Secondary industry/activity code (naeringskode2). */
  naeringskode2?: BrregNaeringskode;
  /** Tertiary industry/activity code (naeringskode3). */
  naeringskode3?: BrregNaeringskode;
  /** Number of employees (antallAnsatte). */
  antallAnsatte?: number;
  /** Website URL (hjemmeside). */
  hjemmeside?: string;
  /** Whether the entity is registered in the Business Register (registrertIForetaksregisteret). */
  registrertIForetaksregisteret?: boolean;
  /** Whether the entity is registered in the VAT Register (registrertIMvaregisteret). */
  registrertIMvaregisteret?: boolean;
  /** Whether the entity is registered in the Foundation Register (registrertIStiftelsesregisteret). */
  registrertIStiftelsesregisteret?: boolean;
  /** Whether the entity is registered in the Volunteer Register (registrertIFrivillighetsregisteret). */
  registrertIFrivillighetsregisteret?: boolean;
  /** Whether the entity is under liquidation (underAvvikling). */
  underAvvikling?: boolean;
  /** Whether the entity is under forced liquidation or dissolution (underTvangsavviklingEllerTvangsopplosning). */
  underTvangsavviklingEllerTvangsopplosning?: boolean;
  /** Whether the entity is bankrupt (konkurs). */
  konkurs?: boolean;
  /** Institutional sector code (institusjonellSektorkode). */
  institusjonellSektorkode?: BrregSektorkode;
  /** Last date of submitted annual accounts (sisteInnsendteAarsregnskap). */
  sisteInnsendteAarsregnskap?: string;
  /** Date of bankruptcy status (konkursdato). ISO 8601. */
  konkursdato?: string;
  /** Activity description (frivilligMaalOgAktivitetsbeskrivelse). */
  frivilligMaalOgAktivitetsbeskrivelse?: string;
  /** HAL self-link for this entity. */
  _links?: {
    self?: BrregLink;
  };
}

/** Organisation form — legal type (organisasjonsform). */
export interface BrregOrganisasjonsform {
  /** Code for the legal form, e.g. "AS" (aksjeselskap = limited company), "ENK" (sole proprietorship). */
  kode: string;
  /** Human-readable description of the legal form (beskrivelse). */
  beskrivelse: string;
  /** HAL links for this organisation form. */
  _links?: {
    self?: BrregLink;
  };
}

/** Address structure used for both business and postal addresses. */
export interface BrregAdresse {
  /** Country (land). */
  land?: string;
  /** Country code, ISO 3166-1 alpha-2 (landkode). */
  landkode?: string;
  /** Postal code (postnummer). */
  postnummer?: string;
  /** Postal place / city name (poststed). */
  poststed?: string;
  /** Street address lines (adresse) — array of strings. */
  adresse?: string[];
  /** Municipality (kommune). */
  kommune?: string;
  /** Municipality number (kommunenummer). */
  kommunenummer?: string;
}

/** Industry/activity code — based on NACE classification (naeringskode). */
export interface BrregNaeringskode {
  /** NACE-based activity code, e.g. "62.010" (kode). */
  kode: string;
  /** Human-readable description of the activity (beskrivelse). */
  beskrivelse: string;
}

/** Institutional sector code (institusjonellSektorkode). */
export interface BrregSektorkode {
  /** Sector code (kode). */
  kode: string;
  /** Sector description (beskrivelse). */
  beskrivelse: string;
}

// ---------------------------------------------------------------------------
// Simplified / parsed format — for downstream use
// ---------------------------------------------------------------------------

/** Simplified company record, parsed from the raw Brreg response. */
export interface BrregCompany {
  /** Organisation number (9 digits). */
  organisationNumber: string;
  /** Company name. */
  name: string;
  /** Legal form code (e.g. "AS", "ENK", "NUF"). */
  legalFormCode: string | null;
  /** Legal form description in Norwegian. */
  legalFormDescription: string | null;
  /** Date of registration in the Entity Register (ISO 8601). */
  registrationDate: string | null;
  /** Formatted business address. */
  address: string | null;
  /** City / postal place. */
  city: string | null;
  /** Postal code. */
  postalCode: string | null;
  /** Municipality name. */
  municipality: string | null;
  /** Primary industry code (NACE). */
  industryCode: string | null;
  /** Primary industry description. */
  industryDescription: string | null;
  /** Number of employees. */
  employeeCount: number | null;
  /** Website URL. */
  website: string | null;
  /** Whether the entity is bankrupt. */
  isBankrupt: boolean;
  /** Whether the entity is under liquidation. */
  isUnderLiquidation: boolean;
}

/**
 * Parse a raw Brreg entity into a simplified, English-keyed format.
 */
export function parseBrregEnhet(raw: BrregEnhetRaw): BrregCompany {
  const addr = raw.forretningsadresse;

  const formatAddress = (): string | null => {
    if (!addr) return null;
    const parts: string[] = [];
    if (addr.adresse && addr.adresse.length > 0) {
      parts.push(addr.adresse.filter(Boolean).join(', '));
    }
    if (addr.postnummer && addr.poststed) {
      parts.push(`${addr.postnummer} ${addr.poststed}`);
    } else if (addr.poststed) {
      parts.push(addr.poststed);
    }
    return parts.length > 0 ? parts.join(', ') : null;
  };

  return {
    organisationNumber: raw.organisasjonsnummer,
    name: raw.navn,
    legalFormCode: raw.organisasjonsform?.kode ?? null,
    legalFormDescription: raw.organisasjonsform?.beskrivelse ?? null,
    registrationDate: raw.registreringsdatoEnhetsregisteret ?? null,
    address: formatAddress(),
    city: addr?.poststed ?? null,
    postalCode: addr?.postnummer ?? null,
    municipality: addr?.kommune ?? null,
    industryCode: raw.naeringskode1?.kode ?? null,
    industryDescription: raw.naeringskode1?.beskrivelse ?? null,
    employeeCount: raw.antallAnsatte ?? null,
    website: raw.hjemmeside ?? null,
    isBankrupt: raw.konkurs ?? false,
    isUnderLiquidation: raw.underAvvikling ?? false,
  };
}
