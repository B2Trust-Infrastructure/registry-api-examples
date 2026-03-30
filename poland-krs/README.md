# Poland -- KRS (Krajowy Rejestr Sadowy)

The **National Court Register** (KRS) is Poland's official registry for legal entities: limited companies (sp. z o.o.), joint-stock companies (S.A.), foundations, associations, and others. It is maintained by the Ministry of Justice.

## API Details

| Field | Value |
|-------|-------|
| Base URL | `https://api-krs.ms.gov.pl/api/krs/OdpisPelny` |
| Auth | None |
| Rate limits | Undocumented |
| Response format | JSON (deeply nested) |
| Coverage | All entities registered in KRS (~900k+) |
| CEIDG note | Sole traders are in CEIDG, not KRS. See `poland-ceidg/`. |

## Quick Start

```bash
# Search by company name
npx tsx poland-krs/search-by-name.ts "Allegro"

# Fetch full record by KRS number (auto-pads to 10 digits)
npx tsx poland-krs/search-by-krs-number.ts 0000019411
npx tsx poland-krs/search-by-krs-number.ts 19411         # same result
```

## Endpoints

### Name search

```
GET https://api-krs.ms.gov.pl/api/krs/OdpisPelny?rejestr=P&nazwa={query}&format=json
```

Returns a list of matching companies with summary data (KRS number, name, NIP, REGON, city).

### Full record by KRS number

```
GET https://api-krs.ms.gov.pl/api/krs/OdpisPelny/{krsNumber}?rejestr=P&format=json
```

Returns the complete record (odpis pelny) for a single entity.

## KRS Number Format

- **10 digits, zero-padded** (e.g., `0000019411`)
- Regex: `/^\d{10}$/`
- Shorter numbers should be left-padded with zeros
- The `rejestr=P` parameter specifies the register of entrepreneurs (Rejestr Przedsiebiorcow)

## Response Structure

The full record response is deeply nested. Key paths:

```
dane
  dzial1
    danePodmiotu
      nazwa                              # Company name
      nazwaSkrocona                      # Short name
      formaPrawna                        # Legal form
      identyfikatory
        nip                              # Tax ID (NIP)
        regon                            # Statistical number (REGON)
        krs                              # KRS number
      dataWpisu                          # Registration date
    siedzibaIAdres
      siedziba
        miejscowosc                      # City
      adres
        ulica, nrDomu, nrLokalu          # Street address
        kodPocztowy, miejscowosc         # Postal code, city
    organReprezentacji
      nazwa                              # Board name (e.g. "ZARZAD")
      sposobReprezentacji                # Representation rules
      sklad[]                            # Board members
        imiona, nazwisko, funkcja        # First names, surname, role
    przedmiotDzialalnosci
      przedmiotPrzewazajacejDzialalnosci # Primary PKD code
      przedmiotPozostalejDzialalnosci    # Other PKD codes
  dzial2
    kapitalSpolki
      wysokoscKapitaluZakladowego        # Share capital amount
      walutaKapitaluZakladowego          # Currency (PLN)
  dzial3                                 # Activity purpose
  dzial4                                 # Debts / obligations
  dzial5                                 # Partnership-specific
  dzial6                                 # Liquidation / insolvency
```

## Known Gotchas

1. **HTTP 500 on valid queries.** The API occasionally returns 500 errors even for queries that work on retry. Always use retry logic with exponential backoff.

2. **Deeply nested response.** The company name is at `dane.dzial1.danePodmiotu.nazwa`, not at the top level. Use the `parseKrsResponse()` helper in `types.ts` to flatten.

3. **Inconsistent top-level keys.** The response sometimes uses `dane`, sometimes `odppisPelny`. The parser handles both.

4. **No pagination parameters documented.** Name search may truncate results for very common names.

5. **No API key needed, but no SLA either.** The API can be slow (2-5 seconds) or temporarily unavailable. Plan for timeouts.

6. **Character encoding.** Polish characters (e.g., names with diacritics) are UTF-8 encoded in both requests and responses. URL-encode query parameters.

7. **`rejestr=P` is required.** Without it, the API may return unexpected results or errors. `P` = Rejestr Przedsiebiorcow (register of entrepreneurs).

## Example Output

### Name search

```
Searching KRS for: "Allegro"
URL: https://api-krs.ms.gov.pl/api/krs/OdpisPelny?rejestr=P&nazwa=Allegro&format=json

Found 3 result(s):

────────────────────────────────────────────────────────────────────────────────
  KRS:          0000635012
  Name:         ALLEGRO.EU SPOLKA AKCYJNA
  NIP:          5252674798
  REGON:        365331553
  City:         POZNAN
  Registered:   2016-10-14
────────────────────────────────────────────────────────────────────────────────
```

### Full record by KRS number

```
Parsed company record:
────────────────────────────────────────────────────────────────────────────────
  KRS:              0000635012
  Name:             ALLEGRO.EU SPOLKA AKCYJNA
  NIP:              5252674798
  REGON:            365331553
  Legal form:       SPOLKA AKCYJNA
  Registered:       2016-10-14
  City:             POZNAN
  Address:          ul. Grunwaldzka 182 60-166 POZNAN
  Share capital:    3397800.00 PLN
  Primary activity: 47.91.Z — Sprzedaz detaliczna prowadzona ...
  Board members:
    - JON DOE (PREZES ZARZADU)
    - JANE SMITH (CZLONEK ZARZADU)
────────────────────────────────────────────────────────────────────────────────
```

## Official Resources

- KRS API portal: https://api-krs.ms.gov.pl/
- Manual search: https://ekrs.ms.gov.pl/
- CEIDG (sole traders): https://aplikacja.ceidg.gov.pl/

## Files

| File | Purpose |
|------|---------|
| `types.ts` | TypeScript interfaces for raw API response + parsed format |
| `search-by-name.ts` | Search companies by name |
| `search-by-krs-number.ts` | Fetch full record by KRS number |
