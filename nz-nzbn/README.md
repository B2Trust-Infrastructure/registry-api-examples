# New Zealand — NZBN (New Zealand Business Number)

Query the New Zealand Business Number registry maintained by the Ministry of Business, Innovation and Employment (MBIE).

## API details

| Item | Value |
|---|---|
| **Base URL** | `https://api.business.govt.nz/gateway/nzbn/v5/entities` |
| **Auth** | API key via `Ocp-Apim-Subscription-Key` header |
| **Registration** | https://api.business.govt.nz |
| **Rate limits** | Check the API portal for current limits |
| **Response format** | JSON |
| **Official docs** | https://api.business.govt.nz/api/explore-apis/by-category?category=nzbn |

## NZBN format

New Zealand Business Numbers are exactly **13 digits**.

```
Regex: /^\d{13}$/
Example: 9429041910573
```

## Authentication

The NZBN API uses Azure API Management. Authentication is via the `Ocp-Apim-Subscription-Key` HTTP header.

1. Go to https://api.business.govt.nz
2. Create an account
3. Subscribe to the NZBN API
4. Copy your subscription key
5. Set it as an environment variable:

```bash
export NZBN_API_KEY="your-subscription-key-here"
```

## Usage

```bash
# Search by entity name
npx tsx nz-nzbn/search-by-name.ts "Air New Zealand"

# Get an entity by NZBN
npx tsx nz-nzbn/get-entity.ts 9429041910573
```

## Response structure

### Search response

```json
{
  "items": [
    {
      "nzbn": "9429041910573",
      "entityName": "AIR NEW ZEALAND LIMITED",
      "entityTypeCode": "LTD",
      "entityTypeDescription": "NZ Limited Company",
      "entityStatusCode": "50",
      "entityStatusDescription": "Registered"
    }
  ],
  "totalItems": 5,
  "page": 1,
  "pageSize": 10
}
```

### Single entity response

```json
{
  "nzbn": "9429041910573",
  "entityName": "AIR NEW ZEALAND LIMITED",
  "entityTypeCode": "LTD",
  "entityTypeDescription": "NZ Limited Company",
  "entityStatusCode": "50",
  "entityStatusDescription": "Registered",
  "registrationDate": "2014-06-30",
  "tradingNames": [
    { "name": "Air New Zealand", "status": "current" }
  ],
  "addresses": [
    {
      "addressType": "REGISTERED",
      "address1": "185 Fanshawe Street",
      "city": "Auckland",
      "countryCode": "NZ",
      "postCode": "1010"
    }
  ],
  "industryCodes": [
    { "code": "I490000", "description": "Air and Space Transport" }
  ]
}
```

## Known gotchas

1. **`Ocp-Apim-Subscription-Key` header**: The API uses Azure API Management, so the auth header name is not a typical `Authorization` or `X-Api-Key`. It must be exactly `Ocp-Apim-Subscription-Key`.
2. **Entity types cover many structures**: Beyond standard companies, the API includes trusts, partnerships, incorporated societies, co-operatives, and more. Do not assume all entities are companies.
3. **Trading names differ from entity names**: The registered entity name (e.g. "AIR NEW ZEALAND LIMITED") may differ significantly from the trading name (e.g. "Air New Zealand"). Always check both.
4. **Status codes are numeric strings**: Status is returned as a string like `"50"` (Registered), not a descriptive enum. Use `entityStatusDescription` for display.
5. **Addresses have types**: An entity may have multiple addresses (REGISTERED, SERVICE, POSTAL). Filter by `addressType` and check `endDate` to find the current registered address.
6. **Search parameter name**: The search query parameter is `search-term` (with a hyphen), not `query` or `name`.
7. **Industry codes are ANZSIC**: New Zealand uses the Australian and New Zealand Standard Industrial Classification, not NACE or SIC.

## Entity status codes

| Code | Description |
|---|---|
| `50` | Registered |
| `70` | Removed |
| `80` | Struck Off / Dissolved |

## Common entity types

| Code | Description |
|---|---|
| `LTD` | NZ Limited Company |
| `ULTD` | NZ Unlimited Company |
| `ASIC` | Overseas ASIC Company |
| `COOP` | Co-operative Company |
| `LP` | Limited Partnership |
| `SOL` | Sole Trader |
| `PTNR` | Partnership |
| `TRST` | Trust |
| `CHAR` | Charitable Trust |
| `INC` | Incorporated Society |

## Example output (search)

```
Searching NZBN for: "Air New Zealand"
URL: https://api.business.govt.nz/gateway/nzbn/v5/entities?search-term=Air+New+Zealand&page-size=10

Total matches: 5 (showing first 5)

Displaying 5 result(s):

────────────────────────────────────────────────────────────────────────────────
  NZBN:          9429041910573
  Name:          AIR NEW ZEALAND LIMITED
  Entity type:   NZ Limited Company
  Status:        Registered
────────────────────────────────────────────────────────────────────────────────
  ...
```
