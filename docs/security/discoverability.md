# SECURITY REVIEW - Discoverability, 2027-01-01

Blocking (critical/high) 0 · Backlog (medium/low) 0

## F1 [medium, resolved] Arbitrary missing paths can enter analytics

- Where observed in initial implementation at src/layouts/Base.astro line 98 and src/lib/analytics.ts lines 25 and 41–43.
- Reproduce locally with Node 24 from the project root.

```powershell
node --experimental-strip-types --input-type=module -e "import {clean,observe} from './src/lib/analytics.ts';globalThis.location=new URL('https://www.haragam.dev/work/example%40example.org?test=secret'); globalThis.document={querySelector:()=>null,addEventListener:()=>{}};globalThis.addEventListener=()=>{};console.log(clean(location.href));observe(console.log)"
```

- Observed the encoded email in the cleaned URL and project_open target. Base also wraps the 404 page. No provider request was sent during review.
- Expected a missing page to produce no project activity and no unrecognized path in analytics.
- Impact includes inadvertent disclosure of private path values and false engagement if tracking is enabled.
- Exclude 404 from analytics and derive the path from the built page.

## Tried, not broken

- JSON-LD serialization round-tripped a closing script tag with no literal opening angle bracket in the serialized data.
- Public profile keys omitted email. Project record projection omitted an extra private input field.
- URL cleaning removed the query string.

Scope was local source and in-memory checks only. No external or dashboard checks.

Remediation 2027-01-01. Base requires indexable metadata and uses the built canonical URL. Observer derives its path from the same canonical. The initial reproduction is historical.

Release recheck confirmed F1 resolved. No open critical, high or medium findings. The idle probe logs the renderer locally. No telemetry was added to /fly. Live provider behavior was outside the review.
