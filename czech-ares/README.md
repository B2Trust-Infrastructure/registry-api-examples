# Czech Republic -- ARES (Administrative Register of Economic Subjects)

ARES (Administrativni registr ekonomickych subjektu) is the Czech Republic's central business registry, operated by the Ministry of Finance. It aggregates data from multiple source registries (Commercial Register, Trade Register, tax registers, etc.) into a single searchable API.

**In 2023, ARES migrated from an XML-based API to a modern JSON REST API.** Many Stack Overflow answers and older tutorials reference the legacy XML endpoint at `wwwinfo.mfcr.cz/cgi-bin/ares/` -- that endpoint is deprecated. These examples use the current JSON API.

## API Details

| Field | Value |
|-------|-------|
| Base URL | `https://ares.gov.cz/ekonomicke-subjekty-v-be/rest` |
| Auth | None |
| Rate limits | Not officially documented; the API is fast and responsive |
| Response format | JSON |
| Swagger UI | https://ares.gov.cz/ekonomicke-subjekty-v-be/rest/swagger-ui/ |
| Official docs | https://ares.gov.cz/stranky/ares-xml-sluzby |

## ICO Format

The Czech identification number (ICO / Identifikacni cislo osoby) is always **8 digits**.

```
Regex: /^\d{8}$/
Examples: 00027006 (Skoda Auto), 45274649 (Ceska posta)
```

## Endpoints

### Search by name (POST)

```
POST /ekonomicke-subjekty/vyhledat
Content-Type: application/json

{
  "obchodniJmeno": "Skoda",
  "start": 0,
  "pocet": 10
}
```

Note: This is a **POST** endpoint, not GET. The search query goes in the request body.

### Lookup by ICO (GET)

```
GET /ekonomicke-subjekty/{ico}
```

Returns a single entity record with full details.

## Quick Start

```bash
# Search by name
npx tsx czech-ares/search-by-name.ts "Skoda"

# Lookup by ICO
npx tsx czech-ares/search-by-ico.ts 00027006
```

## Example Output

```
Searching ARES for: "Skoda"
URL: https://ares.gov.cz/ekonomicke-subjekty-v-be/rest/ekonomicke-subjekty/vyhledat
Body: {"obchodniJmeno":"Skoda","start":0,"pocet":10}

Found 127 total result(s), showing 10:

────────────────────────────────────────────────────────────────────────────────
  ICO:            00027006
  Name:           SKODA AUTO a.s.
  DIC:            CZ00027006
  Legal form:     121
  Created:        1991-04-16
  Active:         Yes
  City:           Mlada Boleslav
  Address:        tr. Vaclava Klementa 869, 293 01 Mlada Boleslav
────────────────────────────────────────────────────────────────────────────────
  ...
```

## Known Gotchas

1. **POST for search, not GET.** The name search endpoint requires a POST request with a JSON body. GET requests will return 405.

2. **Field names are in Czech.** The API returns Czech field names (`obchodniJmeno`, `sidlo`, `datumVzniku`, etc.). The `types.ts` file provides JSDoc translations for every field.

3. **Old XML API is deprecated.** Many online resources still reference the legacy XML endpoint at `wwwinfo.mfcr.cz/cgi-bin/ares/`. The new JSON API launched in 2023. Use `ares.gov.cz/ekonomicke-subjekty-v-be/rest` instead.

4. **Legal form is a numeric code.** The `pravniForma` field returns a code (e.g., "112" for s.r.o., "121" for a.s.), not a human-readable name. See the Swagger docs for the full code list.

5. **PSC (postal code) is a number.** The API returns the postal code as a number (e.g., `29301`), not a formatted string. Format it as `293 01` for display.

6. **Dissolved entities remain in the registry.** Check `datumZaniku` (dissolution date) to determine if an entity is still active.

## Files

| File | Description |
|------|-------------|
| `types.ts` | TypeScript interfaces for raw API responses + parsed format |
| `search-by-name.ts` | Search entities by business name (POST) |
| `search-by-ico.ts` | Fetch a single entity by ICO number (GET) |

## Related Links

- [ARES Swagger UI](https://ares.gov.cz/ekonomicke-subjekty-v-be/rest/swagger-ui/) -- Interactive API explorer
- [ARES Portal](https://ares.gov.cz/) -- Web search interface
- [Justice.cz](https://or.justice.cz/) -- Commercial Register (source registry for ARES)
