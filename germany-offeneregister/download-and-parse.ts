/**
 * Germany OffeneRegister — Download and parse bulk JSONL data
 *
 * The German Handelsregister (handelsregister.de) has no public API and
 * enforces a rate limit of ~60 requests/hour, making it unusable for
 * programmatic access. OffeneRegister.de (by Open Knowledge Foundation
 * Germany) provides the same data as a downloadable JSONL bulk dump.
 *
 * This script parses an already-decompressed .jsonl file line by line,
 * searching for companies matching a query string (case-insensitive
 * substring match on the company name).
 *
 * Data source: https://offeneregister.de
 * Download:    https://daten.offeneregister.de/openregister.jsonl.bz2
 * Decompress:  bunzip2 openregister.jsonl.bz2  (or 7-Zip on Windows)
 *
 * The file contains ~5.3 million records and is ~8 GB decompressed.
 * This script streams it line by line — it does NOT load the entire
 * file into memory.
 *
 * Usage:
 *   npx tsx germany-offeneregister/download-and-parse.ts "Siemens" path/to/openregister.jsonl
 *   npx tsx germany-offeneregister/download-and-parse.ts "Deutsche Bank" ./openregister.jsonl
 */

import { createReadStream } from 'node:fs';
import { access, constants } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import type { OffeneRegisterRecord } from './types.js';
import { parseRecord, extractRegisterType } from './types.js';

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

/** Maximum number of matching results to display. */
const MAX_RESULTS = 25;

/** How often to log progress (every N lines). */
const PROGRESS_INTERVAL = 500_000;

// ---------------------------------------------------------------------------
// JSONL streaming parser
// ---------------------------------------------------------------------------

async function searchJsonl(
  filePath: string,
  query: string
): Promise<void> {
  // Verify the file exists before opening a stream
  try {
    await access(filePath, constants.R_OK);
  } catch {
    console.error(`Error: File not found or not readable: ${filePath}`);
    console.error('');
    console.error('To get the data file:');
    console.error('  1. Download from https://daten.offeneregister.de/openregister.jsonl.bz2');
    console.error('  2. Decompress:   bunzip2 openregister.jsonl.bz2');
    console.error('  3. Run again:    npx tsx germany-offeneregister/download-and-parse.ts "query" openregister.jsonl');
    process.exit(1);
  }

  const queryLower = query.toLowerCase();
  const stream = createReadStream(filePath, { encoding: 'utf-8' });
  const rl = createInterface({ input: stream, crlfDelay: Infinity });

  let lineCount = 0;
  let matchCount = 0;
  let parseErrors = 0;
  const startTime = Date.now();

  console.log(`Searching for: "${query}"`);
  console.log(`File: ${filePath}`);
  console.log(`Max results: ${MAX_RESULTS}`);
  console.log('');

  for await (const line of rl) {
    lineCount++;

    // Progress reporting for large files
    if (lineCount % PROGRESS_INTERVAL === 0) {
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
      console.log(`  ... processed ${lineCount.toLocaleString()} lines (${elapsed}s, ${matchCount} matches so far)`);
    }

    // Skip empty lines
    if (!line.trim()) continue;

    // Parse the JSON line
    let record: OffeneRegisterRecord;
    try {
      record = JSON.parse(line) as OffeneRegisterRecord;
    } catch {
      parseErrors++;
      continue;
    }

    // Case-insensitive substring match on company name
    if (!record.name || !record.name.toLowerCase().includes(queryLower)) {
      continue;
    }

    matchCount++;
    const company = parseRecord(record);

    // Print match
    if (matchCount <= MAX_RESULTS) {
      console.log('─'.repeat(80));
      console.log(`  #${matchCount}`);
      console.log(`  Name:         ${company.name}`);
      console.log(`  Register:     ${company.nativeNumber ?? company.companyNumber}`);
      console.log(`  Type:         ${company.registerType ?? '—'}`);
      console.log(`  Jurisdiction: ${company.jurisdictionCode}`);
      console.log(`  Status:       ${company.status ?? '—'}`);
      console.log(`  Address:      ${company.address ?? '—'}`);
      console.log(`  Retrieved:    ${company.retrievedAt}`);

      if (company.currentOfficers.length > 0) {
        console.log(`  Officers:     ${company.currentOfficers.slice(0, 5).join(', ')}`);
        if (company.currentOfficers.length > 5) {
          console.log(`                ... and ${company.currentOfficers.length - 5} more`);
        }
      }
    }

    // Stop displaying after MAX_RESULTS but keep counting
    if (matchCount === MAX_RESULTS) {
      console.log('─'.repeat(80));
      console.log(`\n  (showing first ${MAX_RESULTS} results, continuing to count total matches...)\n`);
    }
  }

  // Final summary
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

  if (matchCount <= MAX_RESULTS && matchCount > 0) {
    console.log('─'.repeat(80));
  }

  console.log('');
  console.log(`Done in ${elapsed}s`);
  console.log(`  Lines processed:  ${lineCount.toLocaleString()}`);
  console.log(`  Total matches:    ${matchCount.toLocaleString()}`);
  console.log(`  Parse errors:     ${parseErrors.toLocaleString()}`);

  if (matchCount === 0) {
    console.log(`\nNo companies found matching "${query}".`);
  }
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

const query = process.argv[2];
const filePath = process.argv[3];

if (!query || !filePath) {
  console.error('Usage: npx tsx germany-offeneregister/download-and-parse.ts <search-query> <jsonl-file-path>');
  console.error('');
  console.error('Arguments:');
  console.error('  search-query     Company name substring to search for (case-insensitive)');
  console.error('  jsonl-file-path  Path to the decompressed openregister.jsonl file');
  console.error('');
  console.error('Examples:');
  console.error('  npx tsx germany-offeneregister/download-and-parse.ts "Siemens" ./openregister.jsonl');
  console.error('  npx tsx germany-offeneregister/download-and-parse.ts "Deutsche Bank" /data/openregister.jsonl');
  console.error('');
  console.error('To get the data file:');
  console.error('  1. Download from https://daten.offeneregister.de/openregister.jsonl.bz2');
  console.error('  2. Decompress:   bunzip2 openregister.jsonl.bz2');
  process.exit(1);
}

try {
  await searchJsonl(filePath, query);
} catch (error) {
  if (error instanceof Error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
  throw error;
}
