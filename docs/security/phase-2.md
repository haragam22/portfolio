# Security review: Phase 2 (2026-12-10)

Reviewer: `security-breaker` agent. Scope: prompt bar, Directory URL state, Work with me form, content rendering, CSP and headers, the e2e static server, secrets, phone-number privacy.

**Result: 0 critical, 0 high.** Five medium/low findings:

| # | Severity | Finding | Status |
|---|---|---|---|
| F1 | medium | With JS off or the form script blocked, submitting put name, email, phone and description into the URL (GET) and dropped the enquiry. | **Fixed.** The form has `method="post"` and ships with the button disabled; only the script enables it (`tests/e2e/hire.spec.ts`: "without JavaScript…", "if the form script fails to load…"). |
| F2 | medium | A malformed URL (`/%E0%A4%A`) crashed `scripts/serve-dist.mjs` (test-only server). | **Fixed.** Decoding is guarded, NUL is rejected, the handler catches errors (`tests/unit/serveDist.test.ts`). |
| F3 | medium | `npm audit`: 4 moderate in css-what via svgo via astro (build-time only, no visitor input reaches it). | **Accepted.** Re-check every phase; do not `npm audit fix --force`. |
| F4 | low | Validation accepted zero-width/NUL-only text, bidi overrides, phone `------`, emails with `,` or quotes. | **Fixed.** Control and format characters are stripped before checks, phone needs ≥6 digits, email rejects separators and quotes (`tests/unit/hire.test.ts`). |
| F5 | low | Honeypot and the 3 s timer run in the browser; the Web3Forms key is public by design, so a script can POST directly. | **Accepted and documented** (`technical.md` §6.4). Owner can enable Web3Forms' domain restriction or captcha if spam appears. |

Tried and held: path traversal on the test server, prompt-bar injection and navigation, Directory URL injection and length limits, prototype keys in form fields, non-boolean `success`, CSP (no inline scripts, handlers or `javascript:` URLs; no violations), external links, secrets in `dist/` (only the public form key), phone number (only inside the résumé PDFs).
