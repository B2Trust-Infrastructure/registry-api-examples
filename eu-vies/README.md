# EU -- VIES VAT Number Validation

The **VAT Information Exchange System** (VIES) is the European Commission's official service for validating EU VAT numbers. It queries the national tax administration of each member state in real time.

## API Details

| Field | Value |
|-------|-------|
| Endpoint | `https://ec.europa.eu/taxation_customs/vies/rest-api/check-vat-number` |
| Method | POST (JSON body) |
| Auth | None |
| Rate limits | Undocumented -- throttling observed on high volume |
| Response format | JSON |
| Coverage | All 27 EU member states |

## Quick Start

```bash
# Validate a Polish VAT number (combined format)
npx tsx eu-vies/validate-vat.ts "PL5213003700"

# Validate with separate country code and number
npx tsx eu-vies/validate-vat.ts PL 5213003700

# German VAT number (valid/invalid only -- no company details returned)
npx tsx eu-vies/validate-vat.ts "DE812526315"

# Greek VAT number (uses "EL", not "GR")
npx tsx eu-vies/validate-vat.ts "EL123456789"
```

## Request Format

```
POST https://ec.europa.eu/taxation_customs/vies/rest-api/check-vat-number
Content-Type: application/json

{
  "countryCode": "PL",
  "vatNumber": "5213003700"
}
```

The `countryCode` is always a 2-letter EU member state code. The `vatNumber` is the national number without the country prefix.

## VAT Number Format

VAT numbers consist of a 2-letter EU country code followed by a national identification number. The format of the national number varies by country:

| Country | Code | Format | Example |
|---------|------|--------|---------|
| Austria | AT | U + 8 digits | ATU12345678 |
| Belgium | BE | 10 digits | BE0123456789 |
| Bulgaria | BG | 9 or 10 digits | BG123456789 |
| Croatia | HR | 11 digits | HR12345678901 |
| Cyprus | CY | 8 digits + letter | CY12345678A |
| Czech Republic | CZ | 8-10 digits | CZ12345678 |
| Denmark | DK | 8 digits | DK12345678 |
| Estonia | EE | 9 digits | EE123456789 |
| Finland | FI | 8 digits | FI12345678 |
| France | FR | 2 chars + 9 digits | FRXX123456789 |
| Germany | DE | 9 digits | DE123456789 |
| Greece | EL | 9 digits | EL123456789 |
| Hungary | HU | 8 digits | HU12345678 |
| Ireland | IE | 7 digits + 1-2 chars | IE1234567A |
| Italy | IT | 11 digits | IT12345678901 |
| Latvia | LV | 11 digits | LV12345678901 |
| Lithuania | LT | 9 or 12 digits | LT123456789 |
| Luxembourg | LU | 8 digits | LU12345678 |
| Malta | MT | 8 digits | MT12345678 |
| Netherlands | NL | 9 digits + B + 2 digits | NL123456789B01 |
| Poland | PL | 10 digits | PL1234567890 |
| Portugal | PT | 9 digits | PT123456789 |
| Romania | RO | 2-10 digits | RO1234567890 |
| Slovakia | SK | 10 digits | SK1234567890 |
| Slovenia | SI | 8 digits | SI12345678 |
| Spain | ES | letter + 7 digits + letter | ESA12345678 |
| Sweden | SE | 12 digits | SE123456789012 |

## EU Member State Codes

```
AT  BE  BG  CY  CZ  DE  DK  EE  EL  ES
FI  FR  HR  HU  IE  IT  LT  LU  LV  MT
NL  PL  PT  RO  SE  SI  SK
```

**27 codes total.** Note: `EL` = Greece (not `GR`).

## Known Gotchas

1. **Greece uses "EL", not "GR".** This is the most common mistake. The VIES system uses "EL" (from "Ellada") for Greece, which differs from the ISO 3166-1 code "GR".

2. **DE and ES return no company details.** Germany and Spain only return whether the VAT number is valid or invalid. They do not disclose the company name or address through VIES. All other 25 member states return full details.

3. **Member state services go down independently.** Each country's tax authority handles its own VIES backend. If one country's service is down, you'll get `userError: "MS_UNAVAILABLE"` or `"SERVICE_UNAVAILABLE"` for that country while others work fine.

4. **Rate limiting is undocumented but real.** The API will return `MS_MAX_CONCURRENT_REQ` or `GLOBAL_MAX_CONCURRENT_REQ` errors when too many requests are made. There is no published rate limit -- back off and retry.

5. **The `name` and `address` fields may contain "---".** When a country does not return details, these fields contain "---" rather than an empty string or null.

6. **No batch validation endpoint.** Each VAT number must be checked individually. For bulk validation, space out requests to avoid throttling.

7. **The `requestIdentifier` changes per request.** Even for the same VAT number, each call gets a unique identifier. Useful for audit logs.

8. **Weekend/maintenance downtime.** Some member state services have scheduled maintenance windows, typically on weekends. VIES itself is generally available 24/7 but individual country backends may not be.

## Example Output

### Full data response (most countries)

```
Validating VAT number: PL5213003700
API: POST https://ec.europa.eu/taxation_customs/vies/rest-api/check-vat-number

----------------------------------------------------------------------
  VAT Number:     PL5213003700
  Status:         VALID
  Request Date:   2026-03-30T12:00:00.000+02:00
  Request ID:     WAPIAAAW1cXy3bFC
  Company Name:   POLSKI KONCERN NAFTOWY ORLEN SPOLKA AKCYJNA
  Address:        UL. CHEMIKOW 7 09-411 PLOCK
----------------------------------------------------------------------
```

### Valid but no details (DE, ES)

```
Validating VAT number: DE812526315
API: POST https://ec.europa.eu/taxation_customs/vies/rest-api/check-vat-number

----------------------------------------------------------------------
  VAT Number:     DE812526315
  Status:         VALID
  Request Date:   2026-03-30T12:00:00.000+02:00
  Request ID:     WAPIAAAW1dZk8gHQ
  Company Name:   (not disclosed -- DE does not return name/address via VIES)
  Address:        (not disclosed -- DE does not return name/address via VIES)
----------------------------------------------------------------------
```

### Invalid VAT number

```
Validating VAT number: PL0000000000
API: POST https://ec.europa.eu/taxation_customs/vies/rest-api/check-vat-number

----------------------------------------------------------------------
  VAT Number:     PL0000000000
  Status:         INVALID
  Request Date:   2026-03-30T12:00:00.000+02:00
  Request ID:     WAPIAAAW1eRm2kLP
----------------------------------------------------------------------
```

## Official Resources

- VIES web interface: https://ec.europa.eu/taxation_customs/vies/
- VIES FAQ: https://ec.europa.eu/taxation_customs/vies/faq.html
- European Commission VAT page: https://taxation-customs.ec.europa.eu/vat_en

## Files

| File | Purpose |
|------|---------|
| `types.ts` | TypeScript interfaces for the VIES API request and response |
| `validate-vat.ts` | Validate a VAT number and display company details |
