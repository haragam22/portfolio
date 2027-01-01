# Owner checklist after an authorized release

No steps here have been performed on external accounts. Use [search setup](search-console-setup.md) and [analytics](analytics.md) for account details.

## Before switching traffic

- [ ] Confirm the reviewed revision, approved public PDF contact details, internship availability and production domain. Set SITE_URL to https://www.haragam.dev or leave it absent. Keep form credentials in the build environment. Never promote Playwright dist.
- [ ] Verify the production environment is not preview. Use only owner-issued verification meta values. Enable Web Analytics only under the existing approved plan. Set PUBLIC_ANALYTICS_EVENTS=true only if supported. Identify the last working deployment for rollback.

## First 15 minutes

- [ ] Fetch https://haragam.dev/ and https://www.haragam.dev/work/ with redirects visible. Expect permanent redirects to www root and /work respectively. Confirm /space → /fly and /work/white-box-composer → /work/sonicscript. Check the old Render and Vercel domains for competing 200s.
- [ ] GET /, /about, /work, /resume, /work-with-me, /fly and all ten case studies. Require 200, no challenge, no noindex and matching final canonical. Check a missing path returns 404 with noindex. Test a UTM variant and confirm clean canonical.
- [ ] Inspect /robots.txt and /sitemap.xml. Require the www sitemap and all 16 URLs, no preview hosts or documents. Compare /profile.json, /projects.json, /llms.txt and /feed.xml against the inventory. Verify JSON, text and XML MIME types and noindex on both JSON files and the Markdown directory.
- [ ] Disable JS. Compare About, Work and résumé against crawler-readable.txt. Verify each PDF downloads. Re-enable JS and check mobile stills, sound consent, chapter changes, 3D Next, drawer, Escape and restored focus. Check real phone and desktop for a blank canvas after idle and resize.
- [ ] If production exposes private data, blocks the portfolio, breaks primary navigation or serves a wrong canonical host, stop promotion and return to the last approved deployment under owner control.

## First day

- [ ] Check OG preview and image, Schema.org validator and Google Rich Results Test on About and a representative case study. Save actual findings. No eligible result is guaranteed.
- [ ] Inspect Vercel Network and Firewall logs for denied verified bots. Check one successful insights script and one view per page, no 404 tracking and no console CSP errors. Test a labeled LinkedIn visit, résumé click and project link. Compare dashboard counts after ingestion. Keep synthetic traffic separate.
- [ ] Verify domain ownership, submit the canonical sitemap in Google and Bing and inspect sample live URLs. Record status, last crawl, user-declared and selected canonical.

## Days 7, 14 and 30

- [ ] Day 7 inspect indexed routes, duplicate host selection, blocked assets and crawl errors. Recheck referral sources and event volume.
- [ ] Day 14 compare landing pages, non-brand queries, case-study engagement and PDF click intent. Record observed AI citations separately with dates and links.
- [ ] Day 30 compare like-for-like windows. Report unknown referral share and field LCP, INP and CLS only with enough real visits. Prioritize the evidence gaps in release-readiness.md.
