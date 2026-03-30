# USA — SEC EDGAR

Query the U.S. Securities and Exchange Commission's EDGAR system for public company filings.

> **Important:** SEC EDGAR covers SEC-registered entities only — publicly traded companies,
> investment funds, broker-dealers, etc. It is **not** a general US business registry.
> There is no federal US business registry; business registration is handled state-by-state
> (e.g. Delaware Division of Corporations, California Secretary of State).

## API Endpoints

| Endpoint | Purpose |
|---|---|
| `https://efts.sec.gov/LATEST/search-index?q={query}` | Full-text search across filings |
| `https://data.sec.gov/submissions/CIK{cik}.json` | Company profile + recent filings by CIK |
| `https://data.sec.gov/api/xbrl/companyfacts/CIK{cik}.json` | XBRL financial data (structured) |

## Authentication

**No API key required.** However, a `User-Agent` header with your contact email is **mandatory**.

SEC will block requests (HTTP 403) without a valid User-Agent. Format:

```
User-Agent: YourCompanyName contact@email.com
```

Set the `SEC_CONTACT_EMAIL` environment variable before running examples.

## Rate Limits

**10 requests per second — hard limit.** Exceeding this will get your IP address blocked
by SEC infrastructure. There is no rate limit header or 429 response — your IP simply
gets blocked, requiring you to wait or contact SEC staff.

## CIK Format

CIK (Central Index Key) is a numeric identifier, 1-10 digits.

- **Validation regex:** `/^\d{1,10}$/`
- **In API URLs:** Zero-padded to 10 digits with "CIK" prefix (e.g. `CIK0000320193`)
- **In response data:** Typically not zero-padded (e.g. `"320193"`)

Common CIKs for testing:
- `320193` — Apple Inc. (AAPL)
- `789019` — Microsoft Corp. (MSFT)
- `1318605` — Tesla Inc. (TSLA)
- `1652044` — Alphabet Inc. (GOOGL)
- `1018724` — Amazon.com Inc. (AMZN)

## Usage

```bash
# Search filings by keyword (searches filing text, filters to 10-K annual reports)
SEC_CONTACT_EMAIL=you@company.com npx tsx usa-sec-edgar/search-companies.ts "Apple"

# Get company profile and recent filings by CIK
SEC_CONTACT_EMAIL=you@company.com npx tsx usa-sec-edgar/get-filings.ts 320193
```

## Example Output

### search-companies.ts

```
Found 4238 filings matching "Apple" (10-K only):

  10-K  2024-11-01  Apple Inc.
    CIK: 320193
    Description: 10-K Annual Report

  10-K  2023-11-03  Apple Inc.
    CIK: 320193
    Description: 10-K Annual Report

  ...
```

### get-filings.ts

```
Company: Apple Inc.
CIK:     320193
Tickers: AAPL (Nasdaq)
SIC:     3571 — Electronic Computers
Type:    operating
Website: https://www.apple.com

Recent filings (15 of 842):

  10-K         2024-11-01  10-K Annual Report
    Accession: 0000320193-24-000123
    Document:  https://www.sec.gov/Archives/edgar/data/320193/...

  8-K          2024-10-31  Current Report
    Accession: 0000320193-24-000119
    Document:  https://www.sec.gov/Archives/edgar/data/320193/...

  ...
```

## Known Gotchas

1. **User-Agent is mandatory.** This is the most common mistake. Without a proper User-Agent
   header containing a contact email, SEC silently blocks your requests with HTTP 403.
   Many developers miss this because most APIs don't require it.

2. **10 req/s hard limit.** Unlike most APIs that return 429 when rate-limited, SEC EDGAR
   will block your IP address entirely. There is no retry-after header. You must self-throttle.

3. **CIK zero-padding in URLs.** The Submissions API requires CIK to be zero-padded to
   exactly 10 digits with a "CIK" prefix in the URL path (e.g. `CIK0000320193`). The
   response body returns CIK without padding. Forgetting to pad causes 404 errors.

4. **EDGAR is for SEC-registered entities only.** Private companies, sole proprietorships,
   and most small businesses are not in EDGAR. If you need general US business lookup,
   you must query individual state registries.

5. **Parallel arrays in filings data.** The Submissions API returns filing data as parallel
   arrays (all `accessionNumber[i]`, `filingDate[i]`, `form[i]` describe the same filing).
   This is unusual but efficient for large filing histories.

6. **XBRL data available.** For structured financial data parsing, use the XBRL
   CompanyFacts API (`data.sec.gov/api/xbrl/companyfacts/CIK{cik}.json`) instead of
   parsing HTML filings.

## Resources

- [SEC EDGAR Developer Resources](https://www.sec.gov/os/accessing-edgar-data)
- [EDGAR Full-Text Search](https://efts.sec.gov/LATEST/search-index)
- [Submissions API Documentation](https://www.sec.gov/edgar/sec-api-documentation)
- [XBRL API](https://www.sec.gov/os/accessing-edgar-data#xbrl)
- [SEC EDGAR Search](https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany)
