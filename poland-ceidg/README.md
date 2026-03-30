# Poland — CEIDG (Central Register of Business Activity)

CEIDG (Centralna Ewidencja i Informacja o Dzialalnosci Gospodarczej) is Poland's register for sole proprietors (jednoosobowa dzialalnosc gospodarcza). It does **not** cover companies (sp. z o.o., S.A., etc.) — those are registered in [KRS](../poland-krs/).

## API Details

| Field | Value |
|-------|-------|
| Base URL | `https://dane.biznes.gov.pl/api/ceidg/v2/firma` |
| Protocol | REST / JSON |
| Auth | Bearer token (JWT) |
| Cost | Free |
| Rate Limits | Not officially documented |
| Official Docs | [dane.biznes.gov.pl/api](https://dane.biznes.gov.pl/api) |

## Authentication

CEIDG v2 API requires a JWT Bearer token.

1. Register at [dane.biznes.gov.pl](https://dane.biznes.gov.pl)
2. Navigate to the developer portal and generate an API token
3. The JWT is long-lived (valid for months), but it does eventually expire — regenerate when you get 401 responses
4. Set the environment variable:

```bash
export CEIDG_API_TOKEN="your-jwt-token-here"
```

## Examples

```bash
# Search by business name
npx tsx poland-ceidg/search-by-name.ts "Kowalski"

# Look up by NIP (tax ID)
npx tsx poland-ceidg/search-by-nip.ts "1234567890"
```

## ID Format — NIP

NIP (Numer Identyfikacji Podatkowej) is the primary identifier for sole proprietors.

- **Format:** 10 digits, no dashes
- **Regex:** `/^\d{10}$/`
- **Examples:** `1234567890`, `5213003700`

NIP is unique per business entity. Unlike KRS numbers, NIP is also used for tax purposes across all entity types.

## Response Format

The API returns paginated JSON. The top-level structure:

```json
{
  "firma": [
    {
      "id": "abc123",
      "nazwa": "USLUGA TRANSPORTOWA JAN KOWALSKI",
      "nip": "1234567890",
      "regon": "123456789",
      "status": "AKTYWNY",
      "wlasciciel": {
        "imie": "JAN",
        "nazwisko": "KOWALSKI"
      },
      "adresDzialalnosci": {
        "miasto": "WARSZAWA",
        "kodPocztowy": "00-001",
        "ulica": "MARSZALKOWSKA",
        "budynek": "1",
        "lokal": "10",
        "wojewodztwo": "MAZOWIECKIE",
        "powiat": "m.st. Warszawa",
        "gmina": "Srodmiescie",
        "kraj": "PL"
      },
      "dataRozpoczecia": "2015-03-12",
      "pkdGlowny": "49.41.Z",
      "pkdPozostale": ["52.29.C", "53.20.Z"],
      "link": "https://dane.biznes.gov.pl/...",
      "status": "AKTYWNY",
      "dataZmiany": "2024-01-15"
    }
  ],
  "links": {
    "self": "...",
    "next": "..."
  }
}
```

## Status Values

| Status | Meaning |
|--------|---------|
| `AKTYWNY` | Active |
| `ZAWIESZONY` | Suspended |
| `WYKRESLONY` | Deregistered |

## Known Gotchas

1. **CEIDG covers sole proprietors only.** If you need sp. z o.o. or S.A., query KRS instead. There is no single API that covers both.

2. **JWT expiration.** The token is long-lived (months) but does expire without warning. Watch for 401 responses and regenerate the token when needed.

3. **Paginated results.** Name searches can return many pages. Follow `links.next` to paginate. The default page size is set by the API.

4. **NIP is the primary identifier.** Unlike KRS (which uses a KRS number), CEIDG businesses are primarily identified by their NIP tax number.

5. **Name format.** Business names in CEIDG typically include the owner's name (e.g., "USLUGA TRANSPORTOWA JAN KOWALSKI"). Searching by owner surname often works well.

6. **All text is uppercase.** The API returns names, addresses, and other text fields in uppercase.

7. **PKD codes.** Activity codes use the Polish Classification of Activities (PKD), which maps closely to EU NACE Rev. 2 codes.

## Related

- [Poland KRS](../poland-krs/) — National Court Register for companies (sp. z o.o., S.A., etc.)
- [EU VIES](../eu-vies/) — VAT number validation across all EU member states
