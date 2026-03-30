/**
 * TypeScript interfaces for the Polish CEIDG API (Central Register of Business Activity).
 *
 * CEIDG covers sole proprietors (jednoosobowa dzialalnosc gospodarcza) only.
 * For companies (sp. z o.o., S.A., etc.), see KRS (poland-krs/).
 *
 * API docs: https://dane.biznes.gov.pl/api/ceidg/v2
 */

// ---------------------------------------------------------------------------
// Raw API response types — match the JSON structure returned by CEIDG v2
// ---------------------------------------------------------------------------

/** Top-level paginated response from /api/ceidg/v2/firma */
export interface CeidgSearchResponse {
  firma: CeidgFirmaRaw[];
  /** Links for pagination (next, prev, self) */
  links: CeidgPaginationLinks;
}

export interface CeidgPaginationLinks {
  self?: string;
  next?: string;
  prev?: string;
}

/** Single business entry as returned by the CEIDG API */
export interface CeidgFirmaRaw {
  /** Internal CEIDG identifier */
  id: string;
  /** Full business name (typically includes owner's name) */
  nazwa: string;
  /** NIP — 10-digit tax identification number, primary identifier for sole proprietors */
  nip: string;
  /** REGON — 9-digit statistical number assigned by GUS */
  regon: string;
  /** Activity status: AKTYWNY, WYKRESLONY, ZAWIESZONY, etc. */
  status: CeidgStatus;
  /** Business owner details */
  wlasciciel: CeidgOwner;
  /** Main business address (registered office) */
  adresDzialalnosci: CeidgAddress;
  /** Additional address for correspondence, may be null */
  adresKorespondencyjny: CeidgAddress | null;
  /** Date the business started (ISO 8601, e.g. "2015-03-12") */
  dataRozpoczecia: string;
  /** Date the business was suspended, if applicable */
  dataZawieszenia: string | null;
  /** Date the business was resumed after suspension, if applicable */
  dataWznowienia: string | null;
  /** Date the business was deregistered, if applicable */
  dataWykreslenia: string | null;
  /** Date the entry was last modified in CEIDG */
  dataZmiany: string;
  /** Main PKD code (Polish Classification of Activities, similar to NACE) */
  pkdGlowny: string;
  /** Additional PKD codes */
  pkdPozostale: string[];
  /** Link to the full entry on biznes.gov.pl */
  link: string;
}

/** Possible values for the `status` field */
export type CeidgStatus =
  | 'AKTYWNY'       // Active
  | 'WYKRESLONY'    // Deregistered
  | 'ZAWIESZONY'    // Suspended
  | 'WZNOWIONY';    // Resumed (rarely seen — transitions back to AKTYWNY)

export interface CeidgOwner {
  /** Owner's first name */
  imie: string;
  /** Owner's last name */
  nazwisko: string;
}

export interface CeidgAddress {
  /** City name */
  miasto: string;
  /** Postal code (format: XX-XXX) */
  kodPocztowy: string;
  /** Street name, may be empty for small towns */
  ulica: string;
  /** Building number */
  budynek: string;
  /** Apartment/unit number, may be empty */
  lokal: string;
  /** Voivodeship (province) */
  wojewodztwo: string;
  /** County (powiat) */
  powiat: string;
  /** Commune (gmina) */
  gmina: string;
  /** Country code (PL) */
  kraj: string;
}

// ---------------------------------------------------------------------------
// Simplified parsed interface — for downstream use
// ---------------------------------------------------------------------------

/** Cleaned-up representation of a CEIDG business entry */
export interface CeidgCompany {
  /** Full business name */
  name: string;
  /** NIP tax identification number (10 digits) */
  nip: string;
  /** REGON statistical number (9 digits) */
  regon: string;
  /** Activity status */
  status: CeidgStatus;
  /** Owner's full name */
  ownerName: string;
  /** Formatted address string */
  address: string;
  /** Business start date (ISO 8601) */
  startDate: string;
  /** Main PKD activity code */
  mainActivityCode: string;
  /** Link to the official CEIDG entry */
  link: string;
}

/**
 * Parse a raw CEIDG API entry into a simplified format.
 */
export function parseCeidgEntry(raw: CeidgFirmaRaw): CeidgCompany {
  const addr = raw.adresDzialalnosci;
  const streetPart = addr.ulica
    ? `${addr.ulica} ${addr.budynek}${addr.lokal ? `/${addr.lokal}` : ''}`
    : `${addr.budynek}${addr.lokal ? `/${addr.lokal}` : ''}`;

  return {
    name: raw.nazwa,
    nip: raw.nip,
    regon: raw.regon,
    status: raw.status,
    ownerName: `${raw.wlasciciel.imie} ${raw.wlasciciel.nazwisko}`,
    address: `${streetPart}, ${addr.kodPocztowy} ${addr.miasto}`,
    startDate: raw.dataRozpoczecia,
    mainActivityCode: raw.pkdGlowny,
    link: raw.link,
  };
}
