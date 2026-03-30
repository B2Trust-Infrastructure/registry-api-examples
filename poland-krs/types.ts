/**
 * TypeScript interfaces for the Polish KRS (Krajowy Rejestr Sadowy) API.
 *
 * The KRS API returns deeply nested JSON. These interfaces model the raw
 * response structure as well as a simplified parsed format for common use cases.
 *
 * API base: https://api-krs.ms.gov.pl/api/krs/OdpisPelny
 */

// ---------------------------------------------------------------------------
// Raw API response interfaces
// ---------------------------------------------------------------------------

/** Top-level response wrapper from the KRS API. */
export interface KrsApiResponse {
  /** Data envelope — null when the KRS number is not found. */
  odppisPelnyZCertworthy?: KrsOdpisPelny;
  /** Full record data. Present when the query succeeds. */
  odppisPelny?: KrsOdpisPelny;
  /** Alternative top-level key used by some endpoints. */
  dane?: KrsOdpisPelny;
}

/** Full KRS record (odpis pelny). */
export interface KrsOdpisPelny {
  /** KRS number, always 10 digits zero-padded. */
  napiKrs?: string;
  dzial1?: KrsDzial1;
  dzial2?: KrsDzial2;
  dzial3?: KrsDzial3;
  dzial4?: KrsDzial4;
  dzial5?: KrsDzial5;
  dzial6?: KrsDzial6;
}

// ---- Dzial 1: Core company data ----

export interface KrsDzial1 {
  danePodmiotu?: KrsDanePodmiotu;
  siedzibaIAdres?: KrsSiedzibaIAdres;
  /** Management board / organ of representation. */
  organReprezentacji?: KrsOrganReprezentacji;
  /** Supervisory board, if present. */
  organNadzoru?: KrsOrganNadzoru;
  /** Partners / shareholders for partnerships. */
  wspolnicy?: KrsWspolnik[];
  /** PKD (NACE) activity codes. */
  przedmiotDzialalnosci?: KrsPKD;
}

export interface KrsDanePodmiotu {
  /** Company name (current). */
  nazwa?: string;
  /** Abbreviated name. */
  nazwaSkrocona?: string;
  /** Legal form description (e.g. "SPOLKA Z OGRANICZONA ODPOWIEDZIALNOSCIA"). */
  formaPrawna?: string;
  identyfikatory?: KrsIdentyfikatory;
  /** Date of initial registration in KRS (format: YYYY-MM-DD). */
  dataWpisu?: string;
  /** Date of last entry change (format: YYYY-MM-DD). */
  dataOstatniegoWpisu?: string;
  /** Number of the last entry. */
  numerOstatniegoWpisu?: string;
}

export interface KrsIdentyfikatory {
  /** NIP (tax identification number) — 10 digits, no dashes. */
  nip?: string;
  /** REGON (statistical number) — 9 or 14 digits. */
  regon?: string;
  /** KRS number — 10 digits, zero-padded. */
  krs?: string;
}

export interface KrsSiedzibaIAdres {
  /** Registered office location (city/town). */
  siedziba?: KrsSiedziba;
  /** Full postal address. */
  adres?: KrsAdres;
}

export interface KrsSiedziba {
  kraj?: string;
  wojewodztwo?: string;
  powiat?: string;
  gmina?: string;
  miejscowosc?: string;
}

export interface KrsAdres {
  ulica?: string;
  nrDomu?: string;
  nrLokalu?: string;
  miejscowosc?: string;
  kodPocztowy?: string;
  poczta?: string;
  kraj?: string;
}

// ---- Management / Representation ----

export interface KrsOrganReprezentacji {
  /** Name of the organ (e.g. "ZARZAD"). */
  nazwa?: string;
  /** Way of representation (e.g. "KAZDY CZLONEK ZARZADU SAMODZIELNIE"). */
  sposobReprezentacji?: string;
  /** Board members. */
  sklad?: KrsOsoba[];
}

export interface KrsOsoba {
  nazwisko?: string;
  imiona?: string;
  /** PESEL — only shown for Polish nationals in some response variants. */
  pesel?: string;
  /** Role on the board (e.g. "PREZES ZARZADU", "CZLONEK ZARZADU"). */
  funkcja?: string;
  /** Date this person was registered (format: YYYY-MM-DD). */
  dataWpisu?: string;
  /** Whether the entry has been crossed out (historical). */
  czyWykreslony?: boolean;
}

export interface KrsOrganNadzoru {
  nazwa?: string;
  sklad?: KrsOsoba[];
}

export interface KrsWspolnik {
  nazwisko?: string;
  imiona?: string;
  nazwa?: string;
  /** Share value or count. */
  udzialy?: string;
}

// ---- Dzial 1 continued: PKD codes ----

export interface KrsPKD {
  /** Primary (predominant) activity code. */
  przedmiotPrzewazajacejDzialalnosci?: KrsPKDEntry[];
  /** Remaining activity codes. */
  przedmiotPozostalejDzialalnosci?: KrsPKDEntry[];
}

export interface KrsPKDEntry {
  /** PKD code, e.g. "62.01.Z". */
  kod?: string;
  /** Human-readable description. */
  opis?: string;
}

// ---- Dzial 2: Share capital ----

export interface KrsDzial2 {
  /** Share capital amount and currency. */
  kapitalSpolki?: KrsKapital;
}

export interface KrsKapital {
  /** Capital amount as a string (e.g. "50000.00"). */
  wysokoscKapitaluZakladowego?: string;
  /** Currency, typically "PLN". */
  walutaKapitaluZakladowego?: string;
}

// ---- Dzial 3: Activity purpose (simplified) ----

export interface KrsDzial3 {
  /** Purpose / object of the company. */
  celDzialalnosciOrganizacji?: string;
  przedmiotDzialalnosci?: KrsPKD;
}

// ---- Dzial 4: Debts and obligations ----

export interface KrsDzial4 {
  /** Outstanding debts registered in KRS. */
  zaleglosci?: KrsZaleglosc[];
}

export interface KrsZaleglosc {
  opis?: string;
  kwota?: string;
  wierzyciel?: string;
}

// ---- Dzial 5: Partnership-specific data ----

export interface KrsDzial5 {
  /** Curators, receivers, etc. */
  kuratorzy?: KrsOsoba[];
}

// ---- Dzial 6: Liquidation, insolvency, restructuring ----

export interface KrsDzial6 {
  /** Liquidation info, if applicable. */
  informacjaOLikwidacji?: KrsLikwidacja;
  /** Insolvency (upadlosc) proceedings. */
  informacjaOUpadlosci?: KrsUpadlosc;
}

export interface KrsLikwidacja {
  /** Date liquidation was opened. */
  dataOtwarcia?: string;
  /** Liquidators. */
  likwidatorzy?: KrsOsoba[];
}

export interface KrsUpadlosc {
  dataOgloszenia?: string;
  opis?: string;
}

// ---------------------------------------------------------------------------
// Search response — returned by the name search endpoint
// ---------------------------------------------------------------------------

/** Response from the search (lista) endpoint. */
export interface KrsSearchResponse {
  /** List of matching items (summary, not full records). */
  items?: KrsSearchItem[];
  /** Total number of results matching the query. */
  count?: number;
}

export interface KrsSearchItem {
  /** KRS number (10 digits, zero-padded). */
  krs?: string;
  /** Company name. */
  nazwa?: string;
  /** NIP. */
  nip?: string;
  /** REGON. */
  regon?: string;
  /** City of registered office. */
  miejscowosc?: string;
  /** Date of registration. */
  dataRejestracji?: string;
}

// ---------------------------------------------------------------------------
// Simplified / parsed format
// ---------------------------------------------------------------------------

/** Simplified company record, parsed from the raw KRS response. */
export interface KrsCompanyParsed {
  /** KRS number (10 digits, zero-padded). */
  krsNumber: string;
  /** Company name. */
  name: string;
  /** Abbreviated name, if available. */
  nameShort: string | null;
  /** NIP (tax ID). */
  nip: string | null;
  /** REGON (statistical number). */
  regon: string | null;
  /** Legal form. */
  legalForm: string | null;
  /** Date of first KRS registration. */
  registrationDate: string | null;
  /** Registered office city. */
  city: string | null;
  /** Full formatted address. */
  address: string | null;
  /** Share capital with currency (e.g. "50000.00 PLN"). */
  shareCapital: string | null;
  /** Management board members with their roles. */
  boardMembers: Array<{
    name: string;
    role: string | null;
  }>;
  /** Primary PKD/NACE activity code. */
  primaryActivity: string | null;
}

/**
 * Parse the raw (deeply nested) KRS response into a flat, usable structure.
 *
 * Handles the inconsistent top-level key (`dane` vs `odppisPelny`).
 */
export function parseKrsResponse(raw: KrsApiResponse): KrsCompanyParsed | null {
  const data = raw.dane ?? raw.odppisPelny ?? raw.odppisPelnyZCertworthy;
  if (!data) return null;

  const podmiot = data.dzial1?.danePodmiotu;
  const adres = data.dzial1?.siedzibaIAdres?.adres;
  const siedziba = data.dzial1?.siedzibaIAdres?.siedziba;
  const organ = data.dzial1?.organReprezentacji;
  const kapital = data.dzial2?.kapitalSpolki;
  const pkd = data.dzial1?.przedmiotDzialalnosci ?? data.dzial3?.przedmiotDzialalnosci;

  const formatAddress = (): string | null => {
    if (!adres) return null;
    const parts = [
      adres.ulica ? `ul. ${adres.ulica}` : null,
      adres.nrDomu,
      adres.nrLokalu ? `/${adres.nrLokalu}` : null,
      adres.kodPocztowy && adres.miejscowosc
        ? `${adres.kodPocztowy} ${adres.miejscowosc}`
        : adres.miejscowosc,
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(' ') : null;
  };

  const boardMembers = (organ?.sklad ?? [])
    .filter((o) => !o.czyWykreslony)
    .map((o) => ({
      name: [o.imiona, o.nazwisko].filter(Boolean).join(' '),
      role: o.funkcja ?? null,
    }));

  const primaryPkd = pkd?.przedmiotPrzewazajacejDzialalnosci?.[0];

  return {
    krsNumber: podmiot?.identyfikatory?.krs ?? data.napiKrs ?? '',
    name: podmiot?.nazwa ?? '',
    nameShort: podmiot?.nazwaSkrocona ?? null,
    nip: podmiot?.identyfikatory?.nip ?? null,
    regon: podmiot?.identyfikatory?.regon ?? null,
    legalForm: podmiot?.formaPrawna ?? null,
    registrationDate: podmiot?.dataWpisu ?? null,
    city: siedziba?.miejscowosc ?? adres?.miejscowosc ?? null,
    address: formatAddress(),
    shareCapital: kapital
      ? `${kapital.wysokoscKapitaluZakladowego ?? '?'} ${kapital.walutaKapitaluZakladowego ?? 'PLN'}`
      : null,
    boardMembers,
    primaryActivity: primaryPkd
      ? `${primaryPkd.kod ?? ''} — ${primaryPkd.opis ?? ''}`
      : null,
  };
}
