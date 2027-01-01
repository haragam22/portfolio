# Release verification · 2027-01-01

## Decision

Ready for owner-controlled release as of 2027-01-01. The independent phase reviewer passed Discoverability and Release verification. No deployment performed. [Post-deployment checklist](post-deployment-checklist.md).

## What happened in Chromium

The original /fly test timed out after 120 seconds in the suite and alone. Its trace showed the Next click starting about 17 seconds after navigation and the drawer click taking over 53 seconds. Cleanup also exceeded 120 seconds. Chromium logged ReadPixels stalls. That message alone cannot identify the cause. The unmodified test uses a real WebGL world and Playwright trace capture. It requests reduced motion, so camera transitions are cuts and stationary frames should look identical.

A separate real-browser probe used an 800×500 viewport, reduced motion and the second world with no Playwright trace or pixel reads. It wrapped the WebGL2 submission methods, forwarding the original calls unchanged. Chromium identified ANGLE Vulkan SwiftShader. The counter below is cumulative except for the delta.

| Probe | First sample | Four stationary frames later | Additional submissions |
|---|---:|---:|---:|
| Original | 974 | 1,326 | 352 |
| View invalidation | 94 | 94 | 0 |

The next project raised the new count to 215. The drawer held it at 215. A viewport change raised it to 335. Compare within-run deltas since load timing differs. The unchanged test then passed in 16.6 seconds in isolation. Its frame timing prerequisite also passed.

The application resubmitted a static scene on every display tick. Software rasterization amplified the cost. Redundant work reproduced without tracing, and isolated runs had failed, so neither concurrency nor tracing alone explains it. The updated renderer still samples controls each tick and submits on camera, projection, highlight, resize or context changes. It preserves antialiasing, display density, shadows, textures, water reflections, camera timing and the homepage film. No test flags, assertions or time limits were relaxed. Browser emulation does not establish real hardware frame rates.

## Independent inspection of generated output

[Exact browser-readable text](crawler-readable.txt) contains a canonical URL separator followed by body.innerText for each page in sitemap order. The separators are added for navigation. Chromium ran with page scripts disabled at 1440×900 and no external page requests. The audit reads rendered text and structured data independently. Closed disclosures and hidden interactive layers may have additional source text. This is a reproducible client observation, not a promise that any search engine extracts the same passages.

[Inventory](crawler-inventory.json) records titles, visible section headings, whole-body whitespace token counts including navigation, RSS links and directory-only projects. The verifier imports no site metadata or Astro collections. It enumerates dist, parses XML, follows internal links from home and checks the actual outputs served with public headers. The local server cannot reproduce Vercel edge rules, crawler verification, remote outages or indexing.

| Strategy | Observed output | Remaining boundary |
|---|---|---|
| SEO | 16 unique indexable HTML routes, all reachable from home. Sitemap equals built index pages. Direct 200s, www canonicals, matching OG URLs, unique titles, one h1. Unknown URL 404 and noindex. | Confirm production redirects and search-selected canonicals. |
| GEO | Wildcard allow and canonical sitemap in robots. Person and page graph on each route, owner profiles consistent, 10 project names, summaries and repositories checked against project records. | WAF access, schema eligibility and citations require external observation. |
| AEO | Without scripts, the homepage states identity, focus and B.Tech ’28 internship availability. About exposes SSPL role, dates, team scope, metrics, education, awards and skills. /resume exposes both PDF choices and project contributions. | Claims are the public site's own. No independent experimental replication. |
| Agent access | llms.txt lists case studies and the Medium article. profile.json and projects.json are readable with noindex headers. Public JSON and text use the expected MIME types. RSS parses with one external article. Both résumé PDFs have PDF headers and signatures. | No full-text article hosted here. External destinations and downstream model usage are unverified. |

## Project coverage and missing evidence

**Coverage is incomplete across the full directory.** All three flagship projects and three of five research-tier entries have dedicated pages. Ten of 26 projects have local case studies. Sixteen have directory entries only. Each dedicated page has a problem, implementation, individual contribution and technical decisions. All except GallaSaathi have a limitations section. DEEPSIGHT has no separate results section. Ask for evaluation data and known failure cases before extending either. The HTML résumé is a selected summary, not a transcript of both PDFs.

| Priority | Content gap | Evidence needed before expanding |
|---|---|---|
| 1 | Thermal edge enhancement and Devlens are research-tier entries without dedicated pages. The thermal work has a substantive About section. | For thermal work use only cleared public material, experimental setup, metric definitions and team boundaries. For Devlens provide a reproducible repo walkthrough, parser limitations and ownership. |
| 2 | Anchor explains activation probing and documents weak external transfer. Broader mechanistic interpretability experience is not established by that one probe. | Provide an original reproducible analysis, model and layer selection, held-out splits, ablations and failure cases. Avoid implying published research. |
| 3 | PromotionGuard, APIBlueprint Pro, DebateMind and ClauseCraft AI have short descriptions despite relevance to agent evaluation. | For each selected project confirm role, revision, anonymized input/output, evaluation protocol, guardrail failures and links. |
| 4 | DropDrive, NetArchitect, DriveGPT, Carbon Impact, JOLLY LLB, ISRO HelpBot, Ghost Data deletion audit, Multi-modal evidence review, Binance testnet bot and RV-Sparse are directory-only. | Confirm current maintenance, individual contribution and substantial evidence before adding standalone pages. |

The machine project list and Work ItemList describe only dedicated case studies. Agents needing every entry must also read /work. The owner’s original Medium article is linked, not republished. There is no indexed local article or public experiment notebook supplied in this release. See [content strategy](content-strategy.md).

## Analytics and verification scope

[Analytics definitions](analytics.md) separate acquisition evidence from actions. Search hosts are search candidates and can include non-organic visits. AI hosts are identifiable when preserved. No-referrer traffic is direct or unknown. Client events cannot identify verified crawlers, prove a visitor is human, prove citation, or confirm a completed download or contact delivery. Use verified host logs for crawler counts. The browser suite exercises opt-in events with an intercepted provider script. Local production defaults to pageviews only. Dashboard access, live ingestion and event plan eligibility remain unverified.

## Test architecture

The original 3D test was not edited. In the next full run it passed in 17.1 seconds, but an unrelated mobile test failed. That trace showed loading feedback in the DOM 51 ms after tap return while the Playwright polling call was still locating the element. Measure the same transition from the earlier touchstart timestamp in the page, with a hard 500 ms deadline, initial idle check and unchanged DEEPSIGHT playback assertion. This separates app response from automation transport latency. The revised throttled check passed, including playback, in 38.7 seconds. The full test duration includes transferring and playing media.

## Final evidence

The serial npm run test:all gate passed with lint and type checks clean, 598 unit tests across 33 files, 292 Playwright tests and 93 Python tests. Zero skipped. The original fly.spec.ts:18 passed in 16.0 seconds. A separate default production build after the gate generated 17 HTML pages including the 404. The independent crawler passed on all 16 indexable routes. Its heading list excludes closed or empty UI and the complete visible transcript is linked above. The repeat GPU probe recorded 94 → 94 → 215 → 215 → 335. The fresh recruitment simulation completed 1,000 sessions with zero failures and p95 815 ms. This local journey timing is not a field web vital.

Local evidence under test-results/discovery-logs includes final-gate.log, production.log, crawl.log, draw.log and release-sim.log. Reproduction instructions are in testing.md. The security recheck found no open critical, high or medium findings.
