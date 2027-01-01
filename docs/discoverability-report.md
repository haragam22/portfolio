# Discoverability report · 2027-01-01

See [release verification](release-readiness.md) for the subsequent renderer fix, final gate and exact crawl. The earlier timeout below is retained as baseline evidence.

The largest confirmed production problem is attribution to the old Vercel origin. The local build fixes it and preserves the film. The production analytics endpoint returned 404. Enabling the project in the dashboard and deploying the client are separate steps. No external changes, traffic gains or citations are claimed.

| Category | Before | After | Evidence | Status |
|---|---|---|---|---|
| SEO | 15 sitemap entries on Vercel hostname | 16 on www including /resume | Public GET and built sitemap | Verified locally, pending deployment |
| GEO | Static case studies, wildcard robots | Linked Person, website, page and work data, same crawler permissions | Base and project Markdown | Implemented locally, external indexing required |
| AEO | About, work and PDFs | HTML résumé, linked evidence, direct contact and project answers | Browser traversal with JS disabled | Verified locally |
| Agent access | No dedicated directory | Two JSON projections, llms.txt, RSS | discovery.spec.ts | Local, adoption unknown |
| Writing | Medium link | Draft-aware Markdown, RSS and related links | content/articles and writing route | Original experiment needs author evidence |
| Film appearance | Local existing dist at 390 and 1440 | Identical PNG hashes at both widths | before-390.png, after-390.png, before-1440.png, after-1440.png | Verified at initial viewport only |
| DOMContentLoaded | 474.1 / 315.3 ms | 494.0 / 505.1 ms | One Chromium load per width, 850px height | Slower sample, no causal inference |
| Lighthouse mobile | No comparable baseline | Performance 99, accessibility 100, SEO 100, LCP 1.78s, CLS 0.051 | Three local Chrome runs, medians, LCP 2.01/1.78/1.72s | Lab only, field INP and CWV require traffic |
| Analytics | No mount, production script 404 | Official SDK and plan-gated events | analytics.md | Dashboard access and traffic needed |
| Security | No public structured exports | Allowlisted static records, canonical path analytics and noindex alternate headers | security/discoverability.md | No critical or high findings in local review |

The initial Lighthouse trace failed. Three Chrome retries succeeded on the implementation build before the final tracking and demo-link corrections. The test server cannot measure host caching, firewall policy, search rendering or production analytics. Field results require sufficient eligible traffic. Existing videos, fonts, lazy renderer and poster quality remain unchanged. Data-saving browsers with the supported preference use desktop stills. No paid tools or new training permissions.

## Change map

- Astro configuration, .env.example, .Codex/test-command, package manifest and lock, public/_headers, generated Vercel and Render config, Apple icon.
- src/layouts/Base.astro, Footer, FlagshipFeature, film Writeups, drawer, mount and phone controllers. src/lib/discovery.ts, analytics.ts and articles.ts.
- About, work index/detail, sitemap, résumé, writing, feed, llms and JSON routes under src/pages. Content collection config, Avyakt demo and unpublished agent evaluation draft.
- Playwright config, discovery browser/unit suites, distribution and host assertions. Project docs, security review and screenshots under docs.

## Owner deployment checklist

1. Review the working tree separately from the pre-existing staged trailer changes. Confirm public claims, current internship availability and PDF contact details. Supply sanitized evidence before releasing any new article.
2. Require a clean full gate, 1,000 completed journeys and reviewer clearance. Rebuild production with the real public form key, correct origin and plan flags. Never deploy the test output.
3. Follow search-console-setup.md for ownership, domain redirects, sitemap and inspection. Follow analytics.md for the dashboard and test events. Verify the old host, 404, PDF MIME, caching, canonical, noindex, CSP, crawler logs and social previews. Run external schema checks after authorized deployment.
4. Week 1 record indexing coverage and referral baselines. Week 2 review non-brand queries and canonical exclusions. Week 3 compare case-study engagement and CV clicks by source. Day 30 review field data if available, broken links, AI referrals and observed citations separately. Compare equivalent windows and record low sample sizes.
5. Days 31–90 follow content-strategy.md and distribution-strategy.md. Prioritize reproducible evaluation and public artifacts. Review results monthly and retire stale claims.

## Earlier verification record (superseded by release-readiness.md)

The final serial gate passed lint, type checking, 588 unit tests and 291 of 292 Playwright tests. The single failure was tests/e2e/fly.spec.ts:18. The trace showed the world loaded, the next control was clicked and the drawer trigger took over 53 seconds to click under software WebGL. The 120-second timeout expired before drawer assertions finished, followed by a teardown timeout. The same test had timing issues in the previous project status. No time limits or assertions were relaxed. The downstream ML command ran independently and passed 93 tests.

The earlier concurrent run exposed a 22px footer link and missing Avyakt title token. Corrected both and added /resume to the existing nine-size responsive matrix. The serial run passed those checks, navigation, keyboard, videos, mobile and cross-browser checks. Discovery tests confirmed no-JS traversal, XML parsing, project graph and summary agreement, PDF download, data saver and local event queue behavior on a simulated production origin. Dashboard and third-party validators were not exercised. No published local article was supplied, so published article rendering needs a release fixture before the first post.

The initial phase review flagged a stale Render demo URL, missing demo tracking and test gaps. The reviewer confirmed the corrections. Release remains gated on full verification.

## Current verification

The initial timeout is resolved. See [release readiness](release-readiness.md) for the passing gate, the independent audit and the remaining directory coverage gaps. The [deployment checklist](post-deployment-checklist.md) separates checks requiring production and account access.
