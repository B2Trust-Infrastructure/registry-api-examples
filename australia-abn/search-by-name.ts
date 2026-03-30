/**
 * Australia ABN Lookup -- Search businesses by name.
 *
 * Usage:
 *   ABN_LOOKUP_GUID=your_guid npx tsx australia-abn/search-by-name.ts "BHP"
 *
 * API: https://abr.business.gov.au/abrxmlsearch/AbrXmlSearch.asmx
 *
 * This is a SOAP/XML API. We construct the XML envelope manually and parse
 * the response without any SOAP library -- just native fetch and string parsing.
 *
 * SOAP primer for REST developers:
 *   - SOAP wraps every request in an XML "envelope" with a header and body
 *   - The HTTP method is always POST
 *   - The Content-Type is text/xml (not application/json)
 *   - A SOAPAction HTTP header identifies which operation to call
 *   - The response is also XML, wrapped in its own envelope
 */

import { fetchWithTimeout, HttpError, TimeoutError } from '../_shared/http.js';
import type { AbnNameSearchResult } from './types.js';

const API_URL = 'https://abr.business.gov.au/abrxmlsearch/AbrXmlSearch.asmx';
const SOAP_ACTION = 'http://abr.business.gov.au/ABRXMLSearch/SearchByNamev202001';

/**
 * Decode HTML entities that the ABR API embeds in its XML responses.
 *
 * The ABR SOAP response contains HTML-encoded characters inside XML CDATA
 * or text nodes. For example, "BHP & Co" appears as "BHP &amp;amp; Co"
 * in the raw response. This function reverses that encoding.
 */
function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

/**
 * Build the SOAP XML envelope for a name search.
 *
 * SOAP envelopes follow a strict structure:
 *   <Envelope>
 *     <Body>
 *       <OperationName>
 *         <parameters.../>
 *       </OperationName>
 *     </Body>
 *   </Envelope>
 *
 * The namespace URIs must match exactly what the WSDL specifies,
 * or the server will reject the request.
 */
function buildNameSearchEnvelope(name: string, guid: string, maxResults = 10): string {
  // XML-escape the search name to prevent injection
  const escapedName = name
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  return `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"
               xmlns:abr="http://abr.business.gov.au/ABRXMLSearch/">
  <soap:Body>
    <abr:SearchByNamev202001>
      <abr:externalNameSearch>
        <abr:authenticationGuid>${guid}</abr:authenticationGuid>
        <abr:name>${escapedName}</abr:name>
        <abr:filters>
          <abr:nameType>
            <abr:tradingName>Y</abr:tradingName>
            <abr:legalName>Y</abr:legalName>
          </abr:nameType>
          <abr:stateCode>
            <abr:QLD>Y</abr:QLD>
            <abr:NSW>Y</abr:NSW>
            <abr:VIC>Y</abr:VIC>
            <abr:SA>Y</abr:SA>
            <abr:WA>Y</abr:WA>
            <abr:TAS>Y</abr:TAS>
            <abr:ACT>Y</abr:ACT>
            <abr:NT>Y</abr:NT>
          </abr:stateCode>
        </abr:filters>
        <abr:maxSearchResults>${maxResults}</abr:maxSearchResults>
      </abr:externalNameSearch>
    </abr:SearchByNamev202001>
  </soap:Body>
</soap:Envelope>`;
}

/**
 * Extract a single XML element's text content by tag name.
 * Works on the innermost match (no nesting of same tag expected).
 */
function extractTag(xml: string, tag: string): string {
  const regex = new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`, 'i');
  const match = xml.match(regex);
  return match ? decodeHtmlEntities(match[1].trim()) : '';
}

/**
 * Parse the SOAP response XML into an array of search results.
 *
 * The response structure looks like:
 *   <SearchByNamev202001Result>
 *     <searchResultsList>
 *       <searchResultsRecord>
 *         <ABN>...</ABN>
 *         <name>...</name>
 *         <nameType>...</nameType>
 *         <score>...</score>
 *       </searchResultsRecord>
 *       ...
 *     </searchResultsList>
 *   </SearchByNamev202001Result>
 */
function parseNameSearchResponse(xml: string): AbnNameSearchResult[] {
  const decoded = decodeHtmlEntities(xml);

  // Check for API-level errors (e.g., invalid GUID)
  const exceptionMatch = decoded.match(
    /<exception>[\s\S]*?<exceptionDescription>([^<]+)<\/exceptionDescription>[\s\S]*?<\/exception>/i
  );
  if (exceptionMatch) {
    throw new Error(`ABR API error: ${exceptionMatch[1].trim()}`);
  }

  const results: AbnNameSearchResult[] = [];

  // Split on each searchResultsRecord block
  const recordRegex = /<searchResultsRecord>([\s\S]*?)<\/searchResultsRecord>/gi;
  let recordMatch: RegExpExecArray | null;

  while ((recordMatch = recordRegex.exec(decoded)) !== null) {
    const block = recordMatch[1];

    // Extract ABN -- may be nested in an <ABN> wrapper with <identifierValue>
    let abn = extractTag(block, 'identifierValue');
    if (!abn) {
      abn = extractTag(block, 'ABN');
    }

    // Extract name -- may be in <organisationName> or <fullName>
    let name = extractTag(block, 'organisationName');
    if (!name) {
      name = extractTag(block, 'fullName');
    }

    const nameType = extractTag(block, 'nameType') || 'Main';
    const scoreStr = extractTag(block, 'score');
    const score = scoreStr ? parseInt(scoreStr, 10) : 0;

    if (abn) {
      results.push({ abn, name, nameType, score });
    }
  }

  return results;
}

/**
 * Search the Australian Business Register by business name.
 *
 * @param name - Business name to search for
 * @param guid - ABR authentication GUID
 * @param maxResults - Maximum results to return (default: 10)
 */
export async function searchByName(
  name: string,
  guid: string,
  maxResults = 10
): Promise<AbnNameSearchResult[]> {
  const envelope = buildNameSearchEnvelope(name, guid, maxResults);

  const response = await fetchWithTimeout(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/xml; charset=utf-8',
      SOAPAction: SOAP_ACTION,
    },
    body: envelope,
  });

  const xml = await response.text();
  return parseNameSearchResponse(xml);
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const query = process.argv[2];
  if (!query) {
    console.error('Usage: npx tsx australia-abn/search-by-name.ts "<business name>"');
    process.exit(1);
  }

  const guid = process.env.ABN_LOOKUP_GUID;
  if (!guid) {
    console.error(
      'Error: Missing ABN_LOOKUP_GUID environment variable.\n\n' +
        'Register for a free GUID at:\n' +
        '  https://abr.business.gov.au/Tools/AbnLookup\n\n' +
        'Then run:\n' +
        '  ABN_LOOKUP_GUID=your_guid npx tsx australia-abn/search-by-name.ts "BHP"'
    );
    process.exit(1);
  }

  try {
    const results = await searchByName(query, guid);

    if (results.length === 0) {
      console.log(`No results found for "${query}".`);
      return;
    }

    console.log(`Found ${results.length} result(s) for "${query}":\n`);

    for (const result of results) {
      console.log(`  ABN:   ${result.abn}`);
      console.log(`  Name:  ${result.name}`);
      console.log(`  Type:  ${result.nameType}`);
      console.log(`  Score: ${result.score}`);
      console.log();
    }
  } catch (error) {
    if (error instanceof HttpError) {
      console.error(`API error: HTTP ${error.status} ${error.statusText}`);
      if (error.status === 403) {
        console.error('Invalid GUID or access denied. Check your ABN_LOOKUP_GUID.');
      }
    } else if (error instanceof TimeoutError) {
      console.error(`Request timed out after ${error.timeoutMs}ms.`);
    } else if (error instanceof Error) {
      console.error(`Error: ${error.message}`);
    } else {
      console.error('Unexpected error:', error);
    }
    process.exit(1);
  }
}

main();
