# Norway — Bronnoysundregistrene (Brreg)

Query the Norwegian Entity Register (Enhetsregisteret) maintained by the Bronnoysundregistrene.

## API details

| Item | Value |
|---|---|
| **Base URL** | `https://data.brreg.no/enhetsregisteret/api` |
| **Auth** | None — fully open, no registration needed |
| **Rate limits** | Not documented, very generous in practice |
| **Response format** | HAL+JSON |
| **Official docs** | https://data.brreg.no/enhetsregisteret/api/docs/index.html |

## Organisation number format

Norwegian organisation numbers are exactly **9 digits**.

```
Regex: /^\d{9}$/
Example: 923609016
```

## Usage

```bash
# Search by company name
npx tsx norway-brreg/search-by-name.ts "Equinor"

# Get a company by organisation number
npx tsx norway-brreg/get-company.ts 923609016
```

## HAL+JSON response format

The Brreg API uses HAL+JSON. This has two important implications:

1. **Search results are nested** inside `_embedded.enheter`, NOT at the top level
2. **When there are no results**, the `_embedded` key is absent entirely (not an empty array)
3. **Single-entity lookups** return the entity directly (no `_embedded` wrapper)

### Search response structure

```json
{
  "_embedded": {
    "enheter": [
      { "organisasjonsnummer": "923609016", "navn": "EQUINOR ASA", ... }
    ]
  },
  "_links": {
    "self": { "href": "..." },
    "next": { "href": "..." }
  },
  "page": {
    "size": 20,
    "totalElements": 42,
    "totalPages": 3,
    "number": 0
  }
}
```

### Single entity response structure

```json
{
  "organisasjonsnummer": "923609016",
  "navn": "EQUINOR ASA",
  "organisasjonsform": { "kode": "ASA", "beskrivelse": "Allmennaksjeselskap" },
  "forretningsadresse": { ... },
  "naeringskode1": { "kode": "06.100", "beskrivelse": "Utvinning av raaolje" },
  ...
}
```

## Field name translations

All API field names are in Norwegian. Key translations:

| Norwegian | English |
|---|---|
| `organisasjonsnummer` | Organisation number |
| `navn` | Name |
| `organisasjonsform` | Organisation form (legal type) |
| `kode` | Code |
| `beskrivelse` | Description |
| `registreringsdatoEnhetsregisteret` | Registration date in the Entity Register |
| `stiftelsesdato` | Date of establishment |
| `forretningsadresse` | Business address |
| `postadresse` | Postal address |
| `adresse` | Address (street lines) |
| `postnummer` | Postal code |
| `poststed` | Postal place / city |
| `land` | Country |
| `landkode` | Country code |
| `kommune` | Municipality |
| `kommunenummer` | Municipality number |
| `naeringskode1` | Primary industry code (NACE) |
| `antallAnsatte` | Number of employees |
| `hjemmeside` | Website |
| `konkurs` | Bankrupt |
| `underAvvikling` | Under liquidation |
| `registrertIForetaksregisteret` | Registered in the Business Register |
| `registrertIMvaregisteret` | Registered in the VAT Register |
| `institusjonellSektorkode` | Institutional sector code |
| `sisteInnsendteAarsregnskap` | Last submitted annual accounts |

## Common legal form codes

| Code | Norwegian | English |
|---|---|---|
| `AS` | Aksjeselskap | Private limited company |
| `ASA` | Allmennaksjeselskap | Public limited company |
| `ENK` | Enkeltpersonforetak | Sole proprietorship |
| `NUF` | Norskregistrert utenlandsk foretak | Norwegian-registered foreign enterprise |
| `ANS` | Ansvarlig selskap | General partnership |
| `DA` | Selskap med delt ansvar | Partnership with shared liability |
| `SA` | Samvirkeforetak | Cooperative |
| `STI` | Stiftelse | Foundation |

## Known gotchas

1. **HAL+JSON format**: Results are inside `_embedded.enheter`, not at the top level. Forgetting this is the most common integration mistake.
2. **All field names are in Norwegian**: There is no English-language version of the API.
3. **`_embedded` is absent when empty**: Do not assume `_embedded.enheter` always exists. Check for the key before accessing it.
4. **Address is an array**: `forretningsadresse.adresse` is an array of strings (multiple address lines), not a single string.
5. **Organisation number is always a string**: Even though it is 9 digits, the API returns it as a string, not a number.

## Example output (search)

```
Searching Brreg for: "Equinor"
URL: https://data.brreg.no/enhetsregisteret/api/enheter?navn=Equinor&size=10

Total matches: 3 (showing first 3)

Displaying 3 result(s):

────────────────────────────────────────────────────────────────────────────────
  Org. number:  923609016
  Name:         EQUINOR ASA
  Legal form:   ASA (Allmennaksjeselskap)
  Registered:   2017-11-22
  Address:      Forusbeen 50, 4035 STAVANGER
  Municipality: STAVANGER
  Industry:     06.100 — Utvinning av raaolje
  Employees:    21122
  Website:      www.equinor.com
────────────────────────────────────────────────────────────────────────────────
  ...
```
