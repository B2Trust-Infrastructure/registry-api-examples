/**
 * TypeScript interfaces for the Czech ARES (Administrativni registr
 * ekonomickych subjektu) API.
 *
 * ARES migrated from XML to a modern JSON REST API in 2023.
 * Field names are in Czech — JSDoc comments provide English translations.
 *
 * API base: https://ares.gov.cz/ekonomicke-subjekty-v-be/rest
 * Swagger:  https://ares.gov.cz/ekonomicke-subjekty-v-be/rest/swagger-ui/
 */

// ---------------------------------------------------------------------------
// Raw API response — Search (POST /ekonomicke-subjekty/vyhledat)
// ---------------------------------------------------------------------------

/** Top-level response from the search endpoint. */
export interface AresSearchResponse {
  /** pocetCelkem — Total number of matching entities. */
  pocetCelkem: number;
  /** ekonomickeSubjekty — Array of matching business entities. */
  ekonomickeSubjekty: AresEkonomickySubjekt[];
}

/** Request body for the search endpoint. */
export interface AresSearchRequest {
  /** obchodniJmeno — Business name to search for. */
  obchodniJmeno?: string;
  /** start — Zero-based offset for pagination. */
  start?: number;
  /** pocet — Number of results to return (max varies, typically 100). */
  pocet?: number;
}

// ---------------------------------------------------------------------------
// Raw API response — Entity detail (GET /ekonomicke-subjekty/{ico})
// ---------------------------------------------------------------------------

/** Single business entity, returned by both search and detail endpoints. */
export interface AresEkonomickySubjekt {
  /** ico — Identification number (ICO), 8 digits. */
  ico: string;
  /** obchodniJmeno — Registered business name. */
  obchodniJmeno: string;
  /** sidlo — Registered address. */
  sidlo?: AresSidlo;
  /** pravniForma — Legal form code (e.g., "112" for s.r.o.). */
  pravniForma?: string;
  /** datumVzniku — Date of creation/incorporation (ISO 8601). */
  datumVzniku?: string;
  /** datumZaniku — Date of dissolution, null if still active (ISO 8601). */
  datumZaniku?: string | null;
  /** dic — Tax identification number (DIC), Czech VAT number. */
  dic?: string;
  /** financniUrad — Assigned tax office. */
  financniUrad?: string;
  /** icoId — Internal ARES identifier. */
  icoId?: string;
  /** primarniZdroj — Primary data source registry name. */
  primarniZdroj?: string;
  /** datumAktualizace — Date of last data update (ISO 8601). */
  datumAktualizace?: string;
  /** czNace — Array of CZ-NACE activity codes. */
  czNace?: string[];
  /** seznamRegistraci — Registry registration details. */
  seznamRegistraci?: AresSeznamRegistraci;
}

/** sidlo — Registered address of the entity. */
export interface AresSidlo {
  /** nazevObce — City/municipality name. */
  nazevObce?: string;
  /** psc — Postal code (PSC), 5 digits without space. */
  psc?: number;
  /** nazevUlice — Street name. */
  nazevUlice?: string;
  /** cisloDomovni — House/building number. */
  cisloDomovni?: number;
  /** cisloOrientacni — Orientation (street) number. */
  cisloOrientacni?: number;
  /** nazevCastiObce — District/quarter within the municipality. */
  nazevCastiObce?: string;
  /** nazevMestskeCastiObvodu — Borough/city district name. */
  nazevMestskeCastiObvodu?: string;
  /** nazevKraje — Region name (e.g., "Hlavni mesto Praha"). */
  nazevKraje?: string;
  /** nazevOkresu — District name. */
  nazevOkresu?: string;
  /** kodStatu — Country code (e.g., "CZ"). */
  kodStatu?: string;
  /** textovaAdresa — Full address as a single text string. */
  textovaAdresa?: string;
}

/** seznamRegistraci — List of registrations in various registries. */
export interface AresSeznamRegistraci {
  /** stavZdrojeVr — Status in the Commercial Register (Verejna rejstrik). */
  stavZdrojeVr?: string;
  /** stavZdrojeRes — Status in the Business Register (RES). */
  stavZdrojeRes?: string;
  /** stavZdrojeRzp — Status in the Trade Register (RZP / Zivnostensky rejstrik). */
  stavZdrojeRzp?: string;
  /** stavZdrojeNrpzs — Status in the NRPZS register. */
  stavZdrojeNrpzs?: string;
  /** stavZdrojeRpsh — Status in the RPSH register. */
  stavZdrojeRpsh?: string;
  /** stavZdrojeRcns — Status in the RCNS register. */
  stavZdrojeRcns?: string;
  /** stavZdrojeSzr — Status in the SZR register. */
  stavZdrojeSzr?: string;
  /** stavZdrojeDph — Status in the VAT register (DPH). */
  stavZdrojeDph?: string;
  /** stavZdrojeSd — Status in the SD register. */
  stavZdrojeSd?: string;
  /** stavZdrojeIr — Status in the Insolvency Register (IR). */
  stavZdrojeIr?: string;
  /** stavZdrojeCeu — Status in the CEU register. */
  stavZdrojeCeu?: string;
  /** stavZdrojeRs — Status in the RS register. */
  stavZdrojeRs?: string;
  /** stavZdrojeRed — Status in the RED register. */
  stavZdrojeRed?: string;
}

// ---------------------------------------------------------------------------
// Simplified / parsed format
// ---------------------------------------------------------------------------

/** Simplified company record, parsed from the raw ARES response. */
export interface AresCompanyParsed {
  /** ICO (Identification number), 8 digits. */
  ico: string;
  /** Registered business name. */
  name: string;
  /** DIC (VAT number), if available. */
  dic: string | null;
  /** Legal form code. */
  legalForm: string | null;
  /** Date of creation/incorporation (ISO 8601). */
  creationDate: string | null;
  /** Date of dissolution, null if still active. */
  dissolutionDate: string | null;
  /** Whether the entity is currently active. */
  isActive: boolean;
  /** City/municipality name. */
  city: string | null;
  /** Full formatted address. */
  address: string | null;
  /** Postal code (formatted with space: "123 45"). */
  postalCode: string | null;
  /** CZ-NACE activity codes. */
  naceCodes: string[];
  /** Primary data source registry. */
  primarySource: string | null;
}

/**
 * Parse a raw ARES entity response into a flat, usable structure.
 */
export function parseAresEntity(raw: AresEkonomickySubjekt): AresCompanyParsed {
  const sidlo = raw.sidlo;

  const formatAddress = (): string | null => {
    if (!sidlo) return null;

    // Prefer the pre-formatted text address if available
    if (sidlo.textovaAdresa) return sidlo.textovaAdresa;

    const parts: string[] = [];

    if (sidlo.nazevUlice) {
      let street = sidlo.nazevUlice;
      if (sidlo.cisloDomovni) {
        street += ` ${sidlo.cisloDomovni}`;
        if (sidlo.cisloOrientacni) {
          street += `/${sidlo.cisloOrientacni}`;
        }
      }
      parts.push(street);
    } else if (sidlo.cisloDomovni) {
      parts.push(`${sidlo.cisloDomovni}`);
    }

    if (sidlo.psc && sidlo.nazevObce) {
      const psc = String(sidlo.psc).padStart(5, '0');
      parts.push(`${psc.slice(0, 3)} ${psc.slice(3)} ${sidlo.nazevObce}`);
    } else if (sidlo.nazevObce) {
      parts.push(sidlo.nazevObce);
    }

    return parts.length > 0 ? parts.join(', ') : null;
  };

  const formatPostalCode = (): string | null => {
    if (!sidlo?.psc) return null;
    const psc = String(sidlo.psc).padStart(5, '0');
    return `${psc.slice(0, 3)} ${psc.slice(3)}`;
  };

  return {
    ico: raw.ico,
    name: raw.obchodniJmeno,
    dic: raw.dic ?? null,
    legalForm: raw.pravniForma ?? null,
    creationDate: raw.datumVzniku ?? null,
    dissolutionDate: raw.datumZaniku ?? null,
    isActive: !raw.datumZaniku,
    city: sidlo?.nazevObce ?? null,
    address: formatAddress(),
    postalCode: formatPostalCode(),
    naceCodes: raw.czNace ?? [],
    primarySource: raw.primarniZdroj ?? null,
  };
}
