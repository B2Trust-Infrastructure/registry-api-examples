# Contributing

We welcome contributions! Here's how to add a new registry example.

## Adding a New Registry

1. **Create a directory** named `{country}-{registry}` (lowercase, hyphenated)

2. **Add the required files:**
   - `README.md` — API docs, auth setup, rate limits, gotchas, ID format regex
   - `types.ts` — TypeScript interfaces for the raw API response
   - One or more example files (`search-by-name.ts`, `get-company.ts`, etc.)

3. **Follow these rules:**
   - Use native `fetch` only — no axios, got, or node-fetch
   - Full TypeScript types — no `any`
   - `strict: true` compatible
   - Each file must be self-contained and runnable: `npx tsx your-registry/example.ts "query"`
   - Error handling: distinguish network, timeout, HTTP, rate limit, and malformed response errors
   - Use `AbortController` with 10s default timeout
   - Environment variables for API keys with clear error messages if missing
   - Show the API's native response structure — don't normalize

4. **Update the root README.md** — add a row to the registry table

5. **Test your examples:**
   ```bash
   npx tsc --noEmit                           # Type check
   npx tsx your-registry/search-by-name.ts "test"  # Run
   ```

## Code Style

- Header comment on every file explaining what it does and how to run it
- JSDoc on non-obvious type fields
- Clean console output (use `console.table` where appropriate)
- Import the shared fetch wrapper from `../_shared/http.js`

## What Not To Include

- No API keys or credentials
- No caching or rate limiting logic — keep examples focused on the API call
- No build step — files run directly with `npx tsx`

## Questions?

Open an issue if you're unsure about anything.
