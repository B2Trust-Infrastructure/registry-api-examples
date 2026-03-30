# Germany — OffeneRegister (Bulk Handelsregister Data)

## Why bulk data, not a live API?

The official German business register at **handelsregister.de** has no public API. Its web interface enforces a rate limit of approximately 60 requests per hour, making it unusable for programmatic access at any meaningful scale.

**OffeneRegister.de**, maintained by [Open Knowledge Foundation Germany](https://okfn.de/), provides the same Handelsregister data as a freely downloadable bulk dump. This is the only practical way to access German company register data programmatically.

## Data source

| Property | Value |
| --- | --- |
| Website | https://offeneregister.de |
| Download URL | https://daten.offeneregister.de/openregister.jsonl.bz2 |
| Format | JSONL (one JSON object per line), compressed as `.bz2` |
| Records | ~5.3 million companies |
| Compressed size | ~1 GB |
| Decompressed size | ~8 GB |
| Update frequency | Periodic snapshots (not real-time) |
| License | Public domain / open data |

## How to download and decompress

1. Download the latest dump from https://daten.offeneregister.de/openregister.jsonl.bz2
2. Decompress the file:
   - **Linux/macOS:** `bunzip2 openregister.jsonl.bz2`
   - **Windows:** Use [7-Zip](https://www.7-zip.org/) to extract the `.bz2` file
3. The result is a file named `openregister.jsonl` (~8 GB)

## Register types

German companies are filed under two register sections, indicated by the prefix of their register number:

| Prefix | Section | Entity types |
| --- | --- | --- |
| **HRA** | Handelsregister Abteilung A | Sole proprietors (Einzelunternehmen), general partnerships (OHG), limited partnerships (KG), branches of foreign companies |
| **HRB** | Handelsregister Abteilung B | Corporations: GmbH, AG, UG (haftungsbeschrankt), KGaA, SE |

Most companies of interest (GmbH, AG) are registered under **HRB**.

## Data schema

Each line in the JSONL file is a JSON object with these fields:

| Field | Type | Description |
| --- | --- | --- |
| `company_number` | `string` | Normalized register number (OpenCorporates format) |
| `name` | `string` | Company name as recorded in the register |
| `jurisdiction_code` | `string` | German state code, e.g. `de_be` (Berlin), `de_by` (Bavaria) |
| `registered_address` | `string \| null` | Registered address as a single string |
| `current_status` | `string \| null` | e.g. `"currently registered"`, `"liquidation"`, `"dissolved"` |
| `retrieved_at` | `string` | ISO 8601 timestamp of data retrieval |
| `native_company_number` | `string \| null` | Original German format, e.g. `"HRB 12345"` |
| `officers` | `array` | Array of officers with `name`, `position`, `start_date`, `end_date` |

## Example record (truncated)

```json
{
  "company_number": "D34033HRB34770",
  "name": "Siemens Aktiengesellschaft",
  "jurisdiction_code": "de_by",
  "registered_address": "Werner-von-Siemens-Strasse 1, 80333 Munchen",
  "current_status": "currently registered",
  "retrieved_at": "2023-11-15T10:22:33",
  "native_company_number": "HRB 6684",
  "officers": [
    {
      "name": "Dr. Roland Busch",
      "position": "Vorstand",
      "start_date": "2021-02-03",
      "end_date": null
    }
  ]
}
```

## Usage

```bash
# Search for companies by name (case-insensitive substring match)
npx tsx germany-offeneregister/download-and-parse.ts "Siemens" ./openregister.jsonl

# Search for a specific company
npx tsx germany-offeneregister/download-and-parse.ts "Deutsche Bank" /data/openregister.jsonl
```

## Known gotchas

- **No live API.** This is a static snapshot. You cannot query by registration number or get real-time updates. If you need live data, you must scrape handelsregister.de within its ~60 req/hr rate limit.
- **Large file.** The decompressed JSONL is ~8 GB. Do not load it into memory. The example script streams it line by line using Node.js `readline`.
- **No built-in bz2 in Node.js.** You must decompress the file before parsing. Use `bunzip2` (Linux/macOS) or 7-Zip (Windows).
- **Data freshness.** The dump is a periodic snapshot, not a live feed. Records may be weeks or months old depending on when the dump was generated.
- **Address quality varies.** Some records have `null` or empty addresses. The address is a single string, not structured fields.
- **Officer data may be incomplete.** Not all records have officer information, and historical officers may not have accurate start/end dates.
