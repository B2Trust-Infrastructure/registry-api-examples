/**
 * TypeScript interfaces for the French SIRENE API (INSEE).
 *
 * SIRENE is the official French business registry maintained by INSEE
 * (Institut National de la Statistique et des Etudes Economiques).
 * It covers all legal entities (unites legales) and their establishments
 * (etablissements) registered in France.
 *
 * Two main entity levels:
 *   - Unite legale: the company itself, identified by SIREN (9 digits)
 *   - Etablissement: a physical location / branch, identified by SIRET (14 digits = SIREN + 5-digit NIC)
 *
 * API base: https://api.insee.fr/api-sirene/3.11
 * Auth: Public access (no key required since 2024)
 */

// ---------------------------------------------------------------------------
// Common pagination header
// ---------------------------------------------------------------------------

/** Pagination metadata returned in every list response. */
export interface SireneResponseHeader {
  /** Total number of results matching the query. */
  total: number;
  /** Offset of the first result in this page (0-based). */
  debut: number;
  /** Number of results returned in this page (max 25). */
  nombre: number;
  /** HTTP status code echoed in the response body. */
  statut: number;
  /** Human-readable status message (in French). */
  message: string;
}

// ---------------------------------------------------------------------------
// Unite Legale (company-level, identified by SIREN)
// ---------------------------------------------------------------------------

/** Response from GET /siren (search) or GET /siren/{siren} (single lookup). */
export interface SireneUnitesLegalesResponse {
  header: SireneResponseHeader;
  unitesLegales: SireneUniteLegale[];
}

/** A single legal entity (company) in the SIRENE registry. */
export interface SireneUniteLegale {
  /** SIREN number — 9-digit unique company identifier. */
  siren: string;

  /**
   * Administrative status of the legal entity.
   * "A" = Active, "C" = Ceased (cessée).
   */
  etatAdministratifUniteLegale: 'A' | 'C' | string;

  /** Date the entity was created (format: YYYY-MM-DD). */
  dateCreationUniteLegale: string;

  /** Date of the last administrative update. */
  dateDernierTraitementUniteLegale: string;

  /**
   * Legal category code (4 digits).
   * Examples: "5710" = SAS, "5499" = SARL, "1000" = Entrepreneur individuel.
   * Full list: https://www.insee.fr/fr/information/2028129
   */
  categorieJuridiqueUniteLegale: string;

  /**
   * Company name for legal persons (societes).
   * Null for sole proprietors — use prenomUsuelUniteLegale + nomUniteLegale instead.
   */
  denominationUniteLegale: string | null;

  /** First name(s) — populated for sole proprietors (personnes physiques). */
  prenomUsuelUniteLegale: string | null;

  /** Last name — populated for sole proprietors. */
  nomUniteLegale: string | null;

  /**
   * Primary activity code (NAF/APE, 5 characters like "62.01Z").
   * French equivalent of NACE Rev. 2.
   */
  activitePrincipaleUniteLegale: string | null;

  /** Number of employees bracket code. "NN" = not available. */
  trancheEffectifsUniteLegale: string | null;

  /**
   * Enterprise category by size.
   * "PME" = Small/Medium, "ETI" = Mid-tier, "GE" = Large enterprise.
   */
  categorieEntreprise: string | null;

  /** SIREN of the head office establishment (siege social). */
  nicSiegeUniteLegale: string | null;

  /**
   * Array of historical periods for this entity.
   * Each period captures a snapshot of mutable fields for a date range.
   * The most recent period (dateFin === null) holds the current values.
   */
  periodesUniteLegale: SirenePeriodeUniteLegale[];
}

/**
 * A historical period for a legal entity.
 * SIRENE tracks changes over time — each period is a snapshot
 * of mutable fields valid between dateDebut and dateFin.
 */
export interface SirenePeriodeUniteLegale {
  /** Start date of this period (YYYY-MM-DD). */
  dateDebut: string;
  /** End date of this period (YYYY-MM-DD), null if current. */
  dateFin: string | null;
  /** Company name during this period. */
  denominationUniteLegale: string | null;
  /** Administrative status during this period. */
  etatAdministratifUniteLegale: 'A' | 'C' | string;
  /** Primary activity code during this period. */
  activitePrincipaleUniteLegale: string | null;
  /** Legal category during this period. */
  categorieJuridiqueUniteLegale: string;
}

// ---------------------------------------------------------------------------
// Etablissement (establishment-level, identified by SIRET)
// ---------------------------------------------------------------------------

/** Response from GET /siret (search) or GET /siret/{siret} (single lookup). */
export interface SireneEtablissementsResponse {
  header: SireneResponseHeader;
  etablissements: SireneEtablissement[];
}

/** A single establishment (physical location / branch). */
export interface SireneEtablissement {
  /** SIRET number — 14 digits (SIREN + 5-digit NIC). */
  siret: string;

  /** The SIREN of the parent legal entity. */
  siren: string;

  /**
   * NIC (Numero Interne de Classement) — 5-digit establishment suffix.
   * SIRET = SIREN (9) + NIC (5).
   */
  nic: string;

  /**
   * Administrative status of the establishment.
   * "A" = Active, "F" = Closed (fermé).
   */
  etatAdministratifEtablissement: 'A' | 'F' | string;

  /** Date the establishment was created (format: YYYY-MM-DD). */
  dateCreationEtablissement: string;

  /** Whether this is the head office (siege social). */
  etablissementSiege: boolean;

  /** Number of employees bracket code. */
  trancheEffectifsEtablissement: string | null;

  /** Primary activity code for this specific establishment. */
  activitePrincipaleEtablissement: string | null;

  /** Address details for the establishment. */
  adresseEtablissement: SireneAdresseEtablissement;

  /** The parent legal entity's core data (included in establishment responses). */
  uniteLegale: SireneUniteLegaleEmbedded;

  /** Historical periods for this establishment. */
  periodesEtablissement: SirenePeriodeEtablissement[];
}

/** Address fields for an establishment. All field names are in French. */
export interface SireneAdresseEtablissement {
  /** Street number (e.g. "12"). */
  numeroVoieEtablissement: string | null;

  /** Repetition index (e.g. "B" for "bis", "T" for "ter"). */
  indiceRepetitionEtablissement: string | null;

  /**
   * Street type abbreviation (e.g. "RUE", "AV", "BD", "PL").
   * "RUE" = Rue, "AV" = Avenue, "BD" = Boulevard, "PL" = Place.
   */
  typeVoieEtablissement: string | null;

  /** Street name (without number or type prefix). */
  libelleVoieEtablissement: string | null;

  /** Postal code (5 digits, e.g. "75008"). */
  codePostalEtablissement: string | null;

  /** City name. */
  libelleCommuneEtablissement: string | null;

  /** INSEE commune code (5 digits). */
  codeCommuneEtablissement: string | null;

  /** Cedex code, if applicable. */
  codeCedexEtablissement: string | null;

  /** Cedex label, if applicable. */
  libelleCedexEtablissement: string | null;

  /** Foreign country code for establishments outside France. */
  codePaysEtrangerEtablissement: string | null;

  /** Foreign country name. */
  libellePaysEtrangerEtablissement: string | null;
}

/** Embedded (partial) legal entity data returned within establishment responses. */
export interface SireneUniteLegaleEmbedded {
  siren: string;
  denominationUniteLegale: string | null;
  prenomUsuelUniteLegale: string | null;
  nomUniteLegale: string | null;
  categorieJuridiqueUniteLegale: string;
  activitePrincipaleUniteLegale: string | null;
  categorieEntreprise: string | null;
}

/** A historical period for an establishment. */
export interface SirenePeriodeEtablissement {
  dateDebut: string;
  dateFin: string | null;
  etatAdministratifEtablissement: 'A' | 'F' | string;
  activitePrincipaleEtablissement: string | null;
  /** Business name specific to this establishment (enseigne). */
  enseigne1Etablissement: string | null;
  /** Trade name (denomination usuelle). */
  denominationUsuelleEtablissement: string | null;
}

// ---------------------------------------------------------------------------
// Simplified / parsed formats
// ---------------------------------------------------------------------------

/** Simplified company record parsed from a SireneUniteLegale response. */
export interface SireneCompanyParsed {
  siren: string;
  name: string;
  legalCategoryCode: string;
  activityCode: string | null;
  status: 'active' | 'ceased';
  creationDate: string;
  employeeBracket: string | null;
  enterpriseCategory: string | null;
}

/** Simplified establishment record parsed from a SireneEtablissement response. */
export interface SireneEstablishmentParsed {
  siret: string;
  siren: string;
  nic: string;
  companyName: string;
  isHeadOffice: boolean;
  status: 'active' | 'closed';
  activityCode: string | null;
  address: string;
  postalCode: string | null;
  city: string | null;
  creationDate: string;
}

/**
 * Parse a raw SIRENE legal entity into a simplified format.
 * Uses the most recent period (dateFin === null) for current values.
 */
export function parseSireneUniteLegale(raw: SireneUniteLegale): SireneCompanyParsed {
  const currentPeriod = raw.periodesUniteLegale?.find((p) => p.dateFin === null);

  const name =
    raw.denominationUniteLegale ??
    currentPeriod?.denominationUniteLegale ??
    [raw.prenomUsuelUniteLegale, raw.nomUniteLegale].filter(Boolean).join(' ') ??
    '';

  return {
    siren: raw.siren,
    name,
    legalCategoryCode: raw.categorieJuridiqueUniteLegale,
    activityCode: raw.activitePrincipaleUniteLegale,
    status: raw.etatAdministratifUniteLegale === 'A' ? 'active' : 'ceased',
    creationDate: raw.dateCreationUniteLegale,
    employeeBracket: raw.trancheEffectifsUniteLegale,
    enterpriseCategory: raw.categorieEntreprise,
  };
}

/**
 * Parse a raw SIRENE establishment into a simplified format.
 */
export function parseSireneEtablissement(raw: SireneEtablissement): SireneEstablishmentParsed {
  const addr = raw.adresseEtablissement;

  const streetParts = [
    addr.numeroVoieEtablissement,
    addr.indiceRepetitionEtablissement,
    addr.typeVoieEtablissement,
    addr.libelleVoieEtablissement,
  ].filter(Boolean);

  const addressLine = streetParts.length > 0
    ? streetParts.join(' ')
    : '';

  const fullAddress = [
    addressLine,
    [addr.codePostalEtablissement, addr.libelleCommuneEtablissement].filter(Boolean).join(' '),
  ]
    .filter(Boolean)
    .join(', ');

  const companyName =
    raw.uniteLegale?.denominationUniteLegale ??
    [raw.uniteLegale?.prenomUsuelUniteLegale, raw.uniteLegale?.nomUniteLegale]
      .filter(Boolean)
      .join(' ') ??
    '';

  return {
    siret: raw.siret,
    siren: raw.siren,
    nic: raw.nic,
    companyName,
    isHeadOffice: raw.etablissementSiege,
    status: raw.etatAdministratifEtablissement === 'A' ? 'active' : 'closed',
    activityCode: raw.activitePrincipaleEtablissement,
    address: fullAddress,
    postalCode: addr.codePostalEtablissement,
    city: addr.libelleCommuneEtablissement,
    creationDate: raw.dateCreationEtablissement,
  };
}
