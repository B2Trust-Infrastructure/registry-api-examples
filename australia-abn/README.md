# Australia -- ABN Lookup (Australian Business Register)

The **Australian Business Register** (ABR) maintains the Australian Business Number (ABN) system. Every business operating in Australia must have an ABN. The ABR provides a free SOAP/XML API for looking up business details by ABN or name.

## API Details

| Field | Value |
|-------|-------|
| Base URL | `https://abr.business.gov.au/abrxmlsearch/AbrXmlSearch.asmx` |
| Auth | GUID (register free at [abr.business.gov.au](https://abr.business.gov.au/Tools/AbnLookup)) |
| Rate limits | Not officially documented |
| Response format | SOAP/XML |
| Coverage | All ABN-registered entities in Australia |
| Protocol | SOAP 1.1 over HTTP POST |

## Quick Start

```bash
# Search by business name
ABN_LOOKUP_GUID=your_guid npx tsx australia-abn/search-by-name.ts "BHP"

# Look up by ABN (11 digits)
ABN_LOOKUP_GUID=your_guid npx tsx australia-abn/search-by-abn.ts 51824753556
```

## How SOAP Works (for REST developers)

If you have only used REST/JSON APIs, SOAP will look unfamiliar. Here is what you need to know:

1. **Every request is an HTTP POST** with `Content-Type: text/xml`. There are no GET endpoints.
2. **The request body is an XML "envelope"** with a fixed structure: `<Envelope>` > `<Body>` > `<OperationName>` > parameters.
3. **A `SOAPAction` HTTP header** tells the server which operation you are calling. This is in addition to the URL (which is the same for all operations).
4. **The response is also XML**, wrapped in its own envelope. You must parse the XML to extract the data you need.
5. **Namespace URIs matter.** Every XML element belongs to a namespace (e.g., `http://abr.business.gov.au/ABRXMLSearch/`). If the namespace is wrong, the server rejects the request.

No SOAP library is needed. You can construct the XML string manually and send it with `fetch()`. That is exactly what these examples do.

## SOAP Operations

### SearchByNamev202001

Search for businesses by name. Returns a list of matching entities with ABN, name, and score.

**SOAPAction:** `http://abr.business.gov.au/ABRXMLSearch/SearchByNamev202001`

```xml
<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"
               xmlns:abr="http://abr.business.gov.au/ABRXMLSearch/">
  <soap:Body>
    <abr:SearchByNamev202001>
      <abr:externalNameSearch>
        <abr:authenticationGuid>YOUR_GUID_HERE</abr:authenticationGuid>
        <abr:name>BHP</abr:name>
        <abr:filters>
          <abr:nameType>
            <abr:tradingName>Y</abr:tradingName>
            <abr:legalName>Y</abr:legalName>
          </abr:nameType>
        </abr:filters>
        <abr:maxSearchResults>10</abr:maxSearchResults>
      </abr:externalNameSearch>
    </abr:SearchByNamev202001>
  </soap:Body>
</soap:Envelope>
```

### SearchByABNv202001

Look up a single business by its 11-digit ABN.

**SOAPAction:** `http://abr.business.gov.au/ABRXMLSearch/SearchByABNv202001`

```xml
<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"
               xmlns:abr="http://abr.business.gov.au/ABRXMLSearch/">
  <soap:Body>
    <abr:SearchByABNv202001>
      <abr:searchString>51824753556</abr:searchString>
      <abr:includeHistoricalDetails>N</abr:includeHistoricalDetails>
      <abr:authenticationGuid>YOUR_GUID_HERE</abr:authenticationGuid>
    </abr:SearchByABNv202001>
  </soap:Body>
</soap:Envelope>
```

## ABN Format

- **11 digits**, e.g. `51824753556`
- First two digits are a checksum
- Regex: `/^\d{11}$/`
- Often displayed with spaces for readability: `51 824 753 556`
- The examples strip spaces automatically before querying

## Known Gotchas

1. **This is a SOAP API, not REST.** You must send XML envelopes via POST. There are no JSON endpoints. The examples construct the XML manually with template strings -- no SOAP library is needed.

2. **HTML-encoded entities in the response.** Business names containing special characters (e.g., `&`, `<`, `>`) are HTML-encoded in the XML response. For example, `Smith & Sons` appears as `Smith &amp;amp; Sons` (double-encoded). You must decode HTML entities after parsing.

3. **GUID registration is free but not instant.** You register at [abr.business.gov.au/Tools/AbnLookup](https://abr.business.gov.au/Tools/AbnLookup) and receive a GUID. Approval usually takes a few minutes but can take longer.

4. **No official rate limit documentation.** The API does not publish rate limits, but aggressive polling will likely result in throttling or blocking. Use reasonable request intervals.

5. **Address data is limited.** The API returns only state and postcode for the main business address -- no street address, suburb, or building name.

6. **Individual/sole trader names may be suppressed.** For privacy, individual names may not be returned. Only the ABN and entity type will be available.

7. **Namespace URIs must be exact.** If you change the namespace URI in the SOAP envelope (even a trailing slash), the server will return a fault or empty response.

## Entity Type Codes

| Code | Description |
|------|-------------|
| IND | Individual/Sole Trader |
| PRV | Australian Private Company |
| PUB | Australian Public Company |
| TRT | Trust |
| PTR | Partnership |
| SGE | State Government Entity |
| CGE | Commonwealth Government Entity |
| LGE | Local Government Entity |
| COP | Co-operative |
| SAF | Super Fund |
| OIE | Other Incorporated Entity |
| UIE | Other Unincorporated Entity |

## Example Output

### Name search

```
Found 5 result(s) for "BHP":

  ABN:   51824753556
  Name:  BHP GROUP LIMITED
  Type:  Main
  Score: 100

  ABN:   45004028077
  Name:  BHP BILLITON FINANCE LIMITED
  Type:  Main
  Score: 76

  ...
```

### ABN lookup

```
ABN Lookup Result:

  ABN:         51824753556
  Status:      Active
  Entity:      Australian Public Company (PUB)
  Name:        BHP GROUP LIMITED
  Location:    VIC 3000
  GST:         Active (from 2000-07-01)
```

## Official Resources

- ABN Lookup web search: https://abr.business.gov.au/
- GUID registration: https://abr.business.gov.au/Tools/AbnLookup
- API documentation: https://abr.business.gov.au/Documentation/WebServiceResponse
- WSDL: https://abr.business.gov.au/abrxmlsearch/AbrXmlSearch.asmx?WSDL

## Files

| File | Purpose |
|------|---------|
| `types.ts` | TypeScript interfaces for parsed API responses |
| `search-by-name.ts` | Search businesses by name (SOAP name search) |
| `search-by-abn.ts` | Look up a single business by ABN (SOAP ABN lookup) |
