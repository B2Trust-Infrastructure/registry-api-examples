/**
 * Australia ABN Lookup -- Get business details by ABN.
 *
 * Usage:
 *   ABN_LOOKUP_GUID=your_guid npx tsx australia-abn/search-by-abn.ts 51824753556
 *
 * API: https://abr.business.gov.au/abrxmlsearch/AbrXmlSearch.asmx
 *
 * This is a SOAP/XML API. We construct the XML envelope manually and parse
 * the response without any SOAP library -- just native fetch and string parsing.
 */

import { fetchWithTimeout, HttpError, TimeoutError } from '../_shared/http.js';
import type { AbnLookupResult } from './types.js';

const API_URL = 'https://abr.business.gov.au/abrxmlsearch/AbrXmlSearch.asmx';
const SOAP_ACTION = 'http://abr.business.gov.au/ABRXMLSearch/SearchByABNv202001';

/** Regex for a valid 11-digit ABN (spaces allowed, stripped before use). */
const ABN_REGEX = /^\d{11}$/;

/**
 * Decode HTML entities that the ABR API embeds in its XML responses.
 *
 * The ABR SOAP response double-encodes XML entities. For example, an
 * ampersand in a business name appears as "&amp;amp;" in the raw HTTP body.
 * We decode twice: once for the outer XML layer, once for the inner content.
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
 * Build the SOAP XML envelope for an ABN lookup.
 *
 * The SearchByABNv202001 operation takes a single ABN and returns the
 * full business record including entity type, status, name, and address.
 */
function buildAbnSearchEnvelope(abn: string, guid: string): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"
               xmlns:abr="http://abr.business.gov.au/ABRXMLSearch/">
  <soap:Body>
    <abr:SearchByABNv202001>
      <abr:searchString>${abn}</abr:searchString>
      <abr:includeHistoricalDetails>N</abr:includeHistoricalDetails>
      <abr:authenticationGuid>${guid}</abr:authenticationGuid>
    </abr:SearchByABNv202001>
  </soap:Body>
</soap:Envelope>`;
}

/**
 * Extract a single XML element's text content by tag name.
 */
function extractTag(xml: string, tag: string): string {
  const regex = new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`, 'i');
  const match = xml.match(regex);
  return match ? decodeHtmlEntities(match[1].trim()) : '';
}

/**
 * Extract a block of XML between opening and closing tags.
 */
function extractBlock(xml: string, tag: string): string {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i');
  const match = xml.match(regex);
  return match ? match[1] : '';
}

/**
 * Parse the SOAP response XML into a structured result.
 *
 * The response structure (after HTML-entity decoding) looks like:
 *   <ABRPayloadSearchResults>
 *     <response>
 *       <businessEntity202001>
 *         <ABN>
 *           <identifierValue>51824753556</identifierValue>
 *           <identifierStatus>Active</identifierStatus>
 *         </ABN>
 *         <entityStatus>
 *           <entityStatusCode>Active</entityStatusCode>
 *         </entityStatus>
 *         <entityType>
 *           <entityTypeCode>PUB</entityTypeCode>
 *           <entityDescription>Australian Public Company</entityDescription>
 *         </entityType>
 *         <mainName>
 *           <organisationName>BHP GROUP LIMITED</organisationName>
 *           <score>100</score>
 *         </mainName>
 *         <mainBusinessPhysicalAddress>
 *           <stateCode>VIC</stateCode>
 *           <postcode>3000</postcode>
 *         </mainBusinessPhysicalAddress>
 *       </businessEntity202001>
 *     </response>
 *   </ABRPayloadSearchResults>
 */
function parseAbnSearchResponse(xml: string): AbnLookupResult {
  const decoded = decodeHtmlEntities(xml);

  // Check for API-level errors (e.g., invalid GUID, ABN not found)
  const exceptionMatch = decoded.match(
    /<exception>[\s\S]*?<exceptionDescription>([^<]+)<\/exceptionDescription>[\s\S]*?<\/exception>/i
  );
  if (exceptionMatch) {
    throw new Error(`ABR API error: ${exceptionMatch[1].trim()}`);
  }

  // Extract ABN details
  const abnBlock = extractBlock(decoded, 'ABN');
  const abn = extractTag(abnBlock, 'identifierValue');
  const abnStatus = extractTag(abnBlock, 'identifierStatus');
  const abnStatusEffectiveFrom = extractTag(abnBlock, 'replacedFrom') || extractTag(decoded, 'abnStatusEffectiveFrom');

  if (!abn) {
    throw new Error('ABN not found in response. The ABN may be invalid.');
  }

  // Extract entity status
  const entityStatusBlock = extractBlock(decoded, 'entityStatus');
  const entityStatusCode = extractTag(entityStatusBlock, 'entityStatusCode');
  const entityStatus = entityStatusCode || abnStatus;

  // Extract entity type
  const entityTypeBlock = extractBlock(decoded, 'entityType');
  const entityTypeCode = extractTag(entityTypeBlock, 'entityTypeCode');
  const entityDescription = extractTag(entityTypeBlock, 'entityDescription');

  // Extract main name
  const mainNameBlock = extractBlock(decoded, 'mainName');
  const organisationName = extractTag(mainNameBlock, 'organisationName');
  const scoreStr = extractTag(mainNameBlock, 'score');
  const score = scoreStr ? parseInt(scoreStr, 10) : 0;

  // Extract address
  const addressBlock = extractBlock(decoded, 'mainBusinessPhysicalAddress');
  const stateCode = extractTag(addressBlock, 'stateCode');
  const postcode = extractTag(addressBlock, 'postcode');

  // Extract GST status (optional)
  const gstBlock = extractBlock(decoded, 'goodsAndServicesTax');
  const gstStatus = gstBlock ? extractTag(gstBlock, 'status') || extractTag(gstBlock, 'effectiveFrom') : undefined;
  const gstEffectiveFrom = gstBlock ? extractTag(gstBlock, 'effectiveFrom') : undefined;

  const result: AbnLookupResult = {
    abn,
    abnStatus,
    abnStatusEffectiveFrom,
    entityStatus,
    entityStatusCode,
    entityType: {
      entityTypeCode,
      entityDescription,
    },
    mainName: {
      organisationName,
      score,
    },
    mainBusinessPhysicalAddress: {
      stateCode,
      postcode,
    },
  };

  if (gstStatus && gstEffectiveFrom) {
    result.goodsAndServicesTax = {
      status: gstStatus,
      effectiveFrom: gstEffectiveFrom,
    };
  }

  return result;
}

/**
 * Look up a business by its Australian Business Number.
 *
 * @param abn - 11-digit ABN (spaces are stripped automatically)
 * @param guid - ABR authentication GUID
 */
export async function searchByAbn(
  abn: string,
  guid: string
): Promise<AbnLookupResult> {
  // Strip spaces from ABN (users often enter "51 824 753 556")
  const cleanAbn = abn.replace(/\s/g, '');

  if (!ABN_REGEX.test(cleanAbn)) {
    throw new Error(
      `Invalid ABN format: "${abn}". ABN must be exactly 11 digits.`
    );
  }

  const envelope = buildAbnSearchEnvelope(cleanAbn, guid);

  const response = await fetchWithTimeout(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/xml; charset=utf-8',
      SOAPAction: SOAP_ACTION,
    },
    body: envelope,
  });

  const xml = await response.text();
  return parseAbnSearchResponse(xml);
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const abnInput = process.argv[2];
  if (!abnInput) {
    console.error('Usage: npx tsx australia-abn/search-by-abn.ts <ABN>');
    console.error('Example: npx tsx australia-abn/search-by-abn.ts 51824753556');
    process.exit(1);
  }

  const guid = process.env.ABN_LOOKUP_GUID;
  if (!guid) {
    console.error(
      'Error: Missing ABN_LOOKUP_GUID environment variable.\n\n' +
        'Register for a free GUID at:\n' +
        '  https://abr.business.gov.au/Tools/AbnLookup\n\n' +
        'Then run:\n' +
        '  ABN_LOOKUP_GUID=your_guid npx tsx australia-abn/search-by-abn.ts 51824753556'
    );
    process.exit(1);
  }

  try {
    const result = await searchByAbn(abnInput, guid);

    console.log(`ABN Lookup Result:\n`);
    console.log(`  ABN:         ${result.abn}`);
    console.log(`  Status:      ${result.abnStatus}`);
    if (result.abnStatusEffectiveFrom) {
      console.log(`  Effective:   ${result.abnStatusEffectiveFrom}`);
    }
    console.log(`  Entity:      ${result.entityType.entityDescription} (${result.entityType.entityTypeCode})`);
    console.log(`  Name:        ${result.mainName.organisationName}`);
    console.log(`  Location:    ${result.mainBusinessPhysicalAddress.stateCode} ${result.mainBusinessPhysicalAddress.postcode}`);

    if (result.goodsAndServicesTax) {
      console.log(`  GST:         ${result.goodsAndServicesTax.status} (from ${result.goodsAndServicesTax.effectiveFrom})`);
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
