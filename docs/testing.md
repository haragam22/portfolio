# Testing

**Status:** planned. Commands are filled in during Phase 1.

## Automated

| Area | Tool | Checks |
|---|---|---|
| ML artifacts | pytest | Reproducible hash, finite vectors, dimensions, non-zero norms, stable IDs, schema |
| Semantic engine | Vitest | Normalisation, cosine, steering, tie-breaking, parent aggregation, Python parity |
| State + URL | Vitest | Reducer transitions, URL round-trip, allowlist, clamping, fuzzed invalid input |
| Prompt | Vitest | Allowlist, typed args, malformed input, injection rendered as text, parity with buttons |
| Lab | Vitest + pytest | Clean/poisoned/defended metrics equal offline references; exact reset; no mutation |
| Story | Playwright | Each leg sets its state; timed run (identity ≤10 s, Defend ≤~74 s); pause on input; leg deep links; back |
| Flight | Vitest + Playwright | Spline finite and bounded; keys ignored while typing; Esc releases; rankings unchanged |
| UI / a11y | Playwright + axe | Directory without WebGL, keyboard-only, focus restore, reduced motion, mobile 2D |
| Network | Playwright | No requests to unknown hosts; no requests from lab actions; form is the only write and targets only `api.web3forms.com` |
| Work with me form | Vitest + Playwright | Validation, honeypot, minimum fill time, sending/sent/error states (service mocked); "sent" only on success response |
| Smoothness | Playwright trace | Frame times during a full autopilot run; no frame > 50 ms after scene load |
| Deployment | CI + Playwright | Build, deep-link refresh, headers/CSP present |

## Manual checks (each release)

- Watch the full autopilot once on desktop and once on a phone without touching anything.
- Send one real Work with me enquiry and confirm it arrives by email.
- Keyboard-only: reach Résumé, Work with me, a case study, the lab switch, and exit free flight with Esc.
- OS reduced-motion on: no flight, content still complete.
- Disable WebGL (browser flag): Directory appears with everything reachable.
- Lighthouse on `/` and `/work`; record device, network and scores here.

## Phase verification

Every phase: test gate green → `phase-reviewer` confirms the gate → `security-breaker` where the phase is marked 🔒.
