# UK Companies House API

Official registry for companies incorporated in England, Wales, Scotland, and Northern Ireland.

| | |
|---|---|
| **Base URL** | `https://api.company-information.service.gov.uk` |
| **Auth** | Basic auth (unusual format — see below) |
| **Rate limit** | 600 requests per 5 minutes |
| **Docs** | [developer.company-information.service.gov.uk](https://developer.company-information.service.gov.uk/api/docs/) |

## Authentication

Companies House uses **Basic auth with an unusual twist** that trips up most developers:

- The **API key is the username** and the **password is empty**.
- You must base64-encode `apiKey:` (note the **trailing colon**).

```typescript
const encoded = Buffer.from(apiKey + ':').toString('base64');
const header = `Basic ${encoded}`;
```

This is the **#1 integration mistake** people make. If you get `401 Unauthorized`, check this first.

Register for a free API key at: https://developer.company-information.service.gov.uk/

## Examples

Set your API key:

```bash
export COMPANIES_HOUSE_API_KEY=your_key_here
```

### Search by name

```bash
npx tsx uk-companies-house/search-by-name.ts "Tesco"
```

### Get company profile

```bash
npx tsx uk-companies-house/get-company-profile.ts 00445790
```

### Get officers

```bash
npx tsx uk-companies-house/get-officers.ts 00445790
```

## Company number format

Company numbers are **8 characters** and may include leading letter prefixes:

| Prefix | Jurisdiction |
|---|---|
| (none) | England & Wales |
| `SC` | Scotland |
| `NI` | Northern Ireland |
| `OC` | LLP (England & Wales) |
| `SO` | LLP (Scotland) |
| `NC` | LLP (Northern Ireland) |
| `FC` / `SF` | Overseas companies |
| `IP` | Industrial & Provident |
| `AC` / `SA` | Assurance companies |
| `CE` / `CS` | Charitable companies |

Regex for validation: `/^[A-Z]{0,2}\d{6,8}$/`

## `company_status` values

| Value | Meaning |
|---|---|
| `active` | Currently trading |
| `dissolved` | Removed from register |
| `liquidation` | In process of being wound up |
| `receivership` | Under receiver management |
| `administration` | Under administrator control |
| `voluntary-arrangement` | CVA in place |
| `insolvency-proceedings` | Insolvency proceedings active |
| `converted-closed` | Converted or closed |
| `open` | Open (for certain entity types) |
| `closed` | Closed (for certain entity types) |

## Pagination

All list endpoints support pagination via `items_per_page` (max **100**) and `start_index` (0-based).

## Rate limits

600 requests per 5 minutes. Rate limit information is returned in response headers:

- `X-Ratelimit-Limit` — Window size
- `X-Ratelimit-Remain` — Requests remaining
- `X-Ratelimit-Reset` — Window reset timestamp

## Known gotchas

1. **Basic auth colon** — The API key must be followed by a colon before base64 encoding, even though the password is empty. Without the colon you get `401`.

2. **Company number prefixes** — Don't assume company numbers are purely numeric. Scottish companies start with `SC`, Northern Irish with `NI`, LLPs with `OC`, etc.

3. **Rate limit headers** — The API returns rate limit counters in response headers. Monitor `X-Ratelimit-Remain` to avoid hitting the 600/5min ceiling.

4. **Company names are UPPER CASE** — Search results return names in all caps. The `title` field in search and `company_name` in profiles are both uppercase.

5. **Dissolved companies appear in search** — Filter on `company_status` if you only want active companies.

6. **SIC codes are strings** — The `sic_codes` array contains string values (e.g., `"47110"`), not numbers. Leading zeros are significant.

## Example output

### Search

```
Found 40 results for "Tesco":

  00445790  TESCO PLC
    Status: active  |  Type: plc
    Created: 1947-11-27
    Address: Tesco House, Shire Park, Kestrel Way, Welwyn Garden City, AL7 1GA

  02442286  TESCO STORES LIMITED
    Status: active  |  Type: ltd
    Created: 1989-11-24
    Address: Tesco House, Shire Park, Kestrel Way, Welwyn Garden City, AL7 1GA
```

### Company profile

```
Company: TESCO PLC
Number:  00445790
Status:  active
Type:    plc
Created: 1947-11-27
Jurisdiction: england-wales
Address: Tesco House, Shire Park, Kestrel Way, Welwyn Garden City, Hertfordshire, AL7 1GA, United Kingdom
SIC codes: 47110
```
