# France SIRENE (INSEE)

The SIRENE registry is operated by **INSEE** (Institut National de la Statistique et des Etudes Economiques) and covers all registered businesses in France -- roughly 30 million legal entities and their establishments.

## API Details

| Field | Value |
|-------|-------|
| Base URL | `https://api.insee.fr/api-sirene/3.11` |
| Format | REST / JSON |
| Auth | **None** (public access since 2024) |
| Rate limits | Not officially documented for public access |
| Docs | [api.insee.fr/catalogue](https://api.insee.fr/catalogue/site/themes/wso2/subthemes/insee/pages/item-info.jag?name=Sirene&version=V3.11&provider=insee) |

## Authentication

The SIRENE API **transitioned to public access in 2024**. No API key or Bearer token is required for basic queries.

Previously, you needed to:
1. Create an account on [api.insee.fr](https://api.insee.fr)
2. Subscribe to the SIRENE API
3. Obtain an OAuth2 Bearer token
4. Pass it as `Authorization: Bearer <token>`

Many tutorials and StackOverflow answers still reference this old flow. You can ignore it -- just send requests directly without any auth headers.

If you encounter `401 Unauthorized`, it may indicate INSEE has changed their access policy. Check their portal for current requirements.

## Identifier Formats

| ID | Digits | Level | Regex | Description |
|----|--------|-------|-------|-------------|
| SIREN | 9 | Company | `^\d{9}$` | Unique identifier for a legal entity (unite legale) |
| SIRET | 14 | Establishment | `^\d{14}$` | SIREN + 5-digit NIC suffix. Identifies a specific physical location |
| NIC | 5 | Suffix | `^\d{5}$` | Numero Interne de Classement -- the establishment suffix within a SIREN |

**Relationship:** `SIRET = SIREN + NIC`. A single company (SIREN) can have many establishments (SIRETs) -- head office, branches, factories, stores. Each has a unique NIC suffix.

## Usage

```bash
# Search by company name
npx tsx france-sirene/search-by-name.ts "Renault"

# Search with pagination (get up to 50 results)
npx tsx france-sirene/search-by-name.ts "Total" 50

# Look up by SIREN (9-digit company ID)
npx tsx france-sirene/search-by-siren.ts 542107651

# Look up by SIRET (14-digit establishment ID)
npx tsx france-sirene/search-by-siret.ts 54210765113030
```

## Query Syntax

The SIRENE API supports **Lucene query syntax** for the `q` parameter. This enables powerful filtering:

```
# Exact phrase match on company name
q=denominationUniteLegale:"RENAULT"

# Active companies only
q=denominationUniteLegale:"TOTAL" AND etatAdministratifUniteLegale:A

# Filter by activity code (NAF/APE)
q=activitePrincipaleUniteLegale:62.01Z

# Filter by legal category (e.g. 5710 = SAS)
q=categorieJuridiqueUniteLegale:5710

# Combine multiple filters
q=denominationUniteLegale:"RENAULT" AND activitePrincipaleUniteLegale:29.10Z AND etatAdministratifUniteLegale:A
```

## Gotchas

1. **`nombre` max is 25.** The `nombre` parameter (results per page) has a hard maximum of 25. Requesting more returns HTTP 400. You must paginate using the `debut` (offset) parameter to retrieve more results.

2. **Field names are in French.** `denominationUniteLegale`, `etatAdministratifUniteLegale`, `codePostalEtablissement`, etc. There is no English-language API variant.

3. **Sole proprietors have no `denominationUniteLegale`.** For individual entrepreneurs (personnes physiques), the company name field is null. Use `prenomUsuelUniteLegale` + `nomUniteLegale` instead.

4. **Historical periods.** SIRENE tracks changes over time using `periodesUniteLegale` / `periodesEtablissement` arrays. The current record is the period where `dateFin === null`. If you only read top-level fields, you may get stale data.

5. **Status codes differ by level.** Legal entities use `"A"` (active) / `"C"` (ceased). Establishments use `"A"` (active) / `"F"` (closed, "ferme").

6. **Old auth tutorials.** The API was Bearer-token-gated until 2024. Many code samples, blog posts, and npm packages still include OAuth2 token logic. It is no longer needed.

7. **Legal category codes.** The `categorieJuridiqueUniteLegale` field is a 4-digit code, not a human-readable label. You need the [official code table](https://www.insee.fr/fr/information/2028129) to decode it (e.g. `5710` = SAS, `5499` = SARL).

## Example Output

```
Searching SIRENE for: "Renault" (max 25 results)

Fetching: https://api.insee.fr/api-sirene/3.11/siren?q=denominationUniteLegale%3A%22Renault%22&nombre=25&debut=0
Page offset=0: got 25 of 312 total results

Found 312 total matches. Retrieved 25:

  SIREN: 441639465
  Name:  RENAULT GROUP
  Status: active
  Activity: 29.10Z
  Legal category: 5710
  Created: 2002-07-01

  SIREN: 780129987
  Name:  RENAULT
  Status: active
  Activity: 45.11Z
  Legal category: 5499
  Created: 1967-11-01

  ...
```

## Related Resources

- [INSEE SIRENE API documentation](https://api.insee.fr/catalogue/site/themes/wso2/subthemes/insee/pages/item-info.jag?name=Sirene&version=V3.11&provider=insee)
- [Legal category code table](https://www.insee.fr/fr/information/2028129)
- [NAF/APE activity code table](https://www.insee.fr/fr/information/2120875)
- [annuaire-entreprises.data.gouv.fr](https://annuaire-entreprises.data.gouv.fr/) -- Free public company search UI built on SIRENE data
