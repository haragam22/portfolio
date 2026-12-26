# Last lap — everything left before launch (2026-12-13)

F1–F5 are built and the full gate is green (504 unit, 181 e2e, 79 pytest). This file lists every remaining item before launch: the owner's four goals first, then everything else that is still open. Tick items off here; move decisions into `decisions.md` as usual.

**Order:** A (dashboards + Project 3) and C (lighting) both need a film re-render, so do them together, then render once. B (soundtrack) is independent. D and E come last.

---

## A0. Owner's asks, 2026-12-13 (in the order given; tick when done and verified)

- [x] **Radio card** like a car radio in an open-world game (original design, not a copy): "Avyakt Radio", the act's track name, "Score by SonicScript" (was: compiled by White-Box Composer). Shown on sound-on and each act change (`soundSwitch.ts`, tests in `film.spec.ts` / `phone.spec.ts`).
- [x] **Black boxes on write-up pages** (same family as the Work with me bug): the inner-page head band painted its panel only outside its own box, so a darker box sat inside a lighter strip on wide screens. Fixed in `.band` (`global.css`); `tests/e2e/band.spec.ts` checks every band page at 1920, 1280, 390.
- [x] **Write-up drawer off screen in the film:** a film rule gave the dialog `position: relative`, so it opened 49,000 px up (dim page, no panel). Fixed (`FilmStage.astro` excludes `dialog`); e2e "deep in the film…".
- [x] **Text overlap at the bottom while scrolling write-ups:** the floating sticky Close button rode over the text; drawer also lacked the page's prose styles (cramped headings, centred table heads). Fix: Close in its own sticky bar; prose styles shared in `global.css`. Test "the drawer reads like the write-up page".
- [x] **Full scroll review for other ambiguities** (2026-12-13: every page at 1440 and Pixel 7, no overflow, no console errors; fixed /work's link column, which wrapped unevenly) on every page (desktop + phone), then fix what is found.
- [x] **GitHub links for every project** from github.com/haragam22: every /work row, write-up pages and drawer (already), and the drawer of DEEPSIGHT / Jal Drishti / MarketTrace.
- [x] **/work lists all projects** in `docs/content.md` (6 write-ups + 19 more in `src/data/directory.ts`, lines from content.md or each repo's README), filters and search over all 25. Left out: Profile neural network (README is a profile, not a project) and KSP crime intelligence / DATATHON 2026 (no README yet, per content.md).
- [x] **Score rejected (owner 2026-12-13: "so so bad, not fixable")**: replace the White-Box Composer loops with songs (owner's fallback). **Owner will send the songs** (files they have the right to use; 2026-12-13). Then: cut each to a loop, encode AAC, then swap `public/audio/act<n>.m4a`, the names in `TRACKS`, the radio card's credit line and the credits.
- [x] **A clear Mute button** for visitors who do not want music: the switch reads "Mute" while music plays and "Music" when it is off (still off by default, remembered).
- [x] **New score (owner's zip `Avyakt_Adaptive_Score_V3.zip`, 2026-12-13):** scenes opening / act1 / act2 / act3 / closing loops + a transition sweep; follow its README (start on a click, crossfade on scene change: new cue +0.18 s, old out ~0.55 s, new in 0.85 s, sweep at 0.45; preload during Act I; visible mute). Credit "Score by SonicScript" (owner's call, overriding the zip README's "not a SonicScript execution"). Remove the rejected White-Box Composer loops and `film/score/`. **Done:** `public/audio/{opening,act1,act2,act3,closing,transition}.flac` (lossless, exact loop lengths, 4.7 MB, fetched only after opt-in), `sound.ts` scenes + sweep, film: title screen → opening, acts → act1-3, credits → closing; phone: act1-3; `film/score/` removed.
- [x] **Rename White-Box Composer → SonicScript everywhere** (owner: the GitHub repo is `sonic_script`): titles, film, credits, write-up, /work, docs; id `white-box-composer` → `sonicscript` with a redirect (`/work/white-box-composer` → `/work/sonicscript`).
- [x] **Publish the three write-ups** with the owner's answers: MarketTrace (solo, built 2026-12-12 for SVC Buildathon PS 02); Jal Drishti (HackTU 2026; team Harasis, Sagar, Yogesh; owner built the core AI engine incl. YOLO training; 60 FPS sustained; limits: datasets, GPU needed, not tested in real water); DEEPSIGHT (owner's fork; team Harasis, Garv, Piyush; no SIH result yet; no detection numbers in the repo). Team notes: HORIZON and Anchor = Harasis, Garv, Piyush; JOLLY LLB = Harasis, Sagar, Yogesh.
- [ ] **Owner review round (2026-12-13):** finish every non-render item, run the site locally for the owner to check in action, fix what they find → final draft that needs only the re-render.
- [ ] **Before the final render: put everything together and show the owner** (preview frames of all nine screens + site walkthrough); owner checks and lists fixes; only then lighting + the full re-render.



Today each screen in the film shows a procedural stand-in (Act I: a sonar-style shader with title + "capture pending"; Acts II–III: similar generated faces). Replace each with the project's real dashboard/UI.

- [x] Capture one dashboard image per project, 9 in total (2026-12-13, `film/assets/screens/<id>-screen.png`, sources below): DEEPSIGHT, Jal Drishti, Project 3, Karigar, SonicScript, GallaSaathi, Anchor, Crescendo Defence, HORIZON. Landscape, about 1600×960 (the screen faces are 1.5 × 0.9 = 5:3), no personal or client data, nothing that is not real.
- [x] Put them in `film/assets/screens/` (git-ignored). Sources: GallaSaathi and Anchor from their live sites; HORIZON from its own UI with its bundled demo data (the live backend was down); MarketTrace from its production build; Jal Drishti from the screenshot in its repo's `docs/`; Karigar from the owner's title card (2026-12-13; was the launch video's shop-floor frame); SonicScript from its own Mix Report (waveform + spectrogram) after compiling `astroworld.sonic`; Crescendo Defence from its baseline report (`results/baseline_report_v3.md`: summary and per-turn verdicts, no model responses); DEEPSIGHT's intro page (owner's choice: its console needs sonar tiles that are not on this laptop). Contact sheet: `film/assets/screens/contact-sheet.png`.
- [x] In `film/act1_shallows.py`, `act2_moon.py`, `act3_heist.py`: replace the screen material (done: `F.screen_mat`, gain per act in `F.SCREEN_GAIN`, Act II amber CRT tint + scanlines, Act III cyan + scanlines + REC kept) (e.g. `sonar_mat` in `STATIONS`) with an emissive image texture of the capture (keep emission strength near today's so exposure matches), and drop the "capture pending" subtitle.
- [x] **(done 2026-12-14)** Re-render the three acts (`film/render_all.cmd`; about 8 h total on the owner laptop, resumable), re-export `meta` for each act, then `python film/encode.py`, `python film/page_data.py` (`--check` → `identical`).
- [ ] Re-export the `/fly` worlds (`film/export_world.py` → `python film/fly_assets.py`) so the live 3D screens match the film. Screens are separate quads (`quadGeometry` in `src/features/fly/world.ts`), so the image just needs to reach the glTF material.
- [ ] Regenerate stills and posters (`/film/stills/<id>-{640,1280}.webp`) from the new frames; the stills version and the phone/loading fallbacks use them.
- [ ] Check: file sizes stay within budget (each act ≤ ~9 MB, phone acts ≤ 3 MB, every file < 25 MiB); `film.spec.ts` outlines still sit on the screens.

- [x] **Achievements name the winning project, no cash prizes** (owner 2026-12-13): credits and About show the project under each win (Karigar, Anchor ×2, Jal Drishti for Smartohack 3.0 (owner), the PTSD and Alzheimer's wearable for Research Quest (résumé)); "₹6,000 and credits" removed. Tests: `film.test.ts`, `home.spec.ts`. VisionX → Devlens and SmoothSwipe → "a blockchain project" (owner, 2026-12-13; no name given).
- [x] **"Made with": one item per line, no commas** (owner 2026-12-13): `CREDITS.madeWith` is a list, rendered as lines.
- [x] **Screens still show the old dashboards** (owner 2026-12-13) — **preview on the site now** (2026-12-13): `film/patch_screens.py` pastes each real capture onto the existing frames via `meta.json`'s per-frame screen corners, colour fitted to the Blender previews; encoded with `encode.py --src film/patched` (Act II CRF 31 → 32 to stay in budget). Differences from a true render: no glass reflection, nothing in front of a screen hides it. The final re-render (C) replaces it. Original note: the real captures (`film/assets/screens/*-screen.png`) are in the act scripts but the film frames are the old render; they appear only after the re-render (C). Preview frames of all nine holds rendered 2026-12-13 (≈3–16 s a frame; contact sheet shown to the owner). Seen in the preview: Karigar's capture is cropped left and right (COUNTER, Chitrakar cut): replaced 2026-12-13 with the owner's Karigar title card (1112×648; bottom player bar trimmed, scaled to 1440 wide, padded to 3:2 with its own edge colour; old kept as `karigar-screen.old.png`). SonicScript's plot was cut at the left: fixed 2026-12-13 by re-running SonicScript on `astroworld.sonic` and saving its own Mix Report (`plot_mix`) at 3:2 (9×6 in at 160 dpi = 1440×960) instead of cropping a 10×6 one; old file kept as `sonicscript-screen.old.png`. HORIZON's look: owner says fine.
- [ ] **Enquiry shows "sent" but no email arrives** (owner 2026-12-13): the site reports sent only on Web3Forms' `success: true`, so Web3Forms accepted it. Owner: check spam and the address the access key was created with (Web3Forms dashboard); the live site also needs the key as a *build* variable (Workers → Settings → Builds), not a runtime one.

- [x] **Mobile is not smooth** (owner 2026-12-13) — done: full-screen "View in 3D" dialog, controls at the bottom, single-tap controls, loading state. Owner: retest on your phone. buttons need 2–3 taps, the film feels jittery. Owner's idea: split the normal site from the 3D film on phones — a "View in 3D" button opens a full-screen film with controls at the bottom.
- [x] **Laptop feels a bit jittery too** (owner 2026-12-13) — fixed: the ambient glow's full-band CSS blur caused 24 % slow frames; now 0.4 %; all acts preload into memory right after Act I. profile the scroll-scrubbed film; preload every resource into memory (owner: "preloaded in the RAM of Chrome").
- [x] **Move hosting from Cloudflare Workers to Render** (owner 2026-12-13, chose it after the advice that smoothness is decided in the browser): `render.yaml` generated from `_headers`/`_redirects`. **Owner:** Render → New → Blueprint → this repo; set `PUBLIC_WEB3FORMS_KEY`; add the custom domain; check that an unknown path shows the 404 page.
- [x] **Project hierarchy** (owner 2026-12-13, pasted advice; owner chose Anchor first, fixed): done in `src/data/tiers.ts` + `/work`. Flagship engineering = Anchor, Karigar, SonicScript; Research and advanced systems = Crescendo Defence, HORIZON, Thermal edge enhancement, Devlens; The archive = everything else. Delete nothing. For AI security roles Anchor first; for agentic AI roles Karigar first.
- [x] **Mobile release checklist** (owner 2026-12-13) — automated in `mobile-checklist.spec.ts` + `phone.spec.ts` + `responsive.spec.ts` (430 px added); the real mid-range Android on mobile data stays an owner check: 360/390/430 px portrait; scrolling never triggers scene navigation by accident; résumé and work reachable without finishing the film; chapter controls big enough to tap; orientation change and address-bar resizing; soundtrack works after a gesture; project tables never overflow sideways; returning from a project keeps the scene; a mid-range Android on mobile data; graceful fallback when WebGL or video fails.
- [x] **Write-up facts covered "Next"** (owner screenshot 2026-12-13, Jal Drishti → MarketTrace): fixed, facts column bounded to the text and tags; tested on every write-up. Owner: everything else checked okay.
- [x] **Phone: Roll the credits started at the project stills** (owner 2026-12-13): fixed, it closes 3D mode and starts at the name; tested.
- [ ] **Design and premium feel → v2** (owner 2026-12-14: "do rendering and complete this, will see doing better design in v2"). v2 direction: screens built into each world (no monitors on stands), poster-composed holds, one grade across acts, match cuts between acts. Re-render for v1 restarted 2026-12-14.
- [x] **Music not noticed; preload everything first** (owner 2026-12-14): a sound question on the first film visit (desktop) / first View in 3D (phone) while all three acts download into memory with a % line; phones now play from memory too; the Music switch is a big "Music: off/on" pill with a speaker icon.
- [x] **Then the full re-render** (owner 2026-12-13: after the mobile work). **Done 2026-12-14** with the HQ look; encoded within budget (6.7/7.7/6.9 MB). **Started then paused 2026-12-13** (owner: design and premium-feel ideas first, from reference reels; 144 Act I frames kept in `film/partial-render-2026-12-13/`); same lighting (C still needs the owner's reference frames); old frames in `film/prev-2026-12-13/`.

## A2. Project 3 details (owner) — done 2026-12-13 except the write-ups

Placeholder today: title "Project 3", card line "Placeholder." (`src/lib/film.ts`), credits list "Project 3" (`src/lib/credits.ts`), screen text "PROJECT 3 / capture pending" (`film/act1_shallows.py`). Same gap for Jal Drishti ("Capture and summary to come.") and DEEPSIGHT has no write-up.

- [x] Project 3 is **MarketTrace** (github.com/haragam22/market-trace); card line from its README; Jal Drishti's line from its README. Same for Jal Drishti; a write-up for DEEPSIGHT if it should have "Read the write-up".
- [x] **Owner:** fill the OWNER gaps in `docs/drafts/{markettrace,jal-drishti,deepsight}.md` (done 2026-12-13; published as `content/projects/{markettrace,jal-drishti,deepsight}.md`, ML index rebuilt to 59 records) (drafted from each repo), then move to `content/projects/` with `draft: false`. A case study per project that gets a write-up: `content/projects/<id>.md` (same front matter and headings as the six existing ones: Problem, What I built, My role, Key decisions, Results, Limitations). Only real, backed claims.
- [x] Id renamed `project-3` → `markettrace` everywhere (`project-3` in `src/lib/film.ts`, `src/data/film.json` via `film/page_data.py`, stills file names, `sim/run_sim.mjs` CHAPTERS, tests that list chapters).
- [x] Update `docs/content.md`; rerun `npm run test:all`.

## B. A subtle soundtrack that changes with each part of the film (owner) — built 2026-12-13

Superseded (owner rejected it 2026-12-13; replaced by the owner's score, A0): three 16 s loops written in SonicScript (`film/score/act<n>.sonic`) and compiled by White-Box Composer (`film/score/render_score.py` → `public/audio/act<n>.m4a`, ~195 KB each); the Sound switch on the film and the phone player (`src/features/film/{sound,soundSwitch}.ts`); a radio card ("Avyakt Radio", track name, "Score by SonicScript" (was: compiled by White-Box Composer)) on sound-on and each act change; credited in the end credits. Tracks: Sonar at Dusk, Shepard's Orbit, Night Shift.

- [ ] **Owner: listen** (turn Sound on, scroll through all three acts). If the score does not fit the film's tempo and feel, the fallback is licensed songs (owner's call, 2026-12-13): swap the files in `public/audio/` and the names in `TRACKS` (`soundSwitch.ts`).

Original plan, kept for reference:

Not designed yet. Constraints this site already has:

- **Off by default, one clear toggle.** Browsers block autoplay with sound, and a portfolio that starts making noise loses visitors. A small "Sound on/off" control on the film (and phone player), remembered in `localStorage`; never on under reduced motion unless the visitor turns it on.
- **Changes with each part:** one bed per act (Act I shallows, Act II moon, Act III city), crossfaded by the film clock (the same `frameAt(clock, head)` that crossfades the videos in `src/features/film/mount.ts`; phone: per chapter in `src/features/film/phone.ts`). Optional quieter layer during project holds.
- **Licensing:** only music the owner made or holds a licence for (royalty-free with a licence file kept in the repo, or commissioned). Record the source and licence in `decisions.md` and the credits.
- **Size:** about 0.5–1 MB per act (Opus/AAC, ~96 kbps, loopable); loaded only after the visitor turns sound on.
- **Tech:** Web Audio (`AudioContext` + gain nodes for crossfades) started from the toggle's click; CSP already allows `media-src 'self' blob:` and `connect-src 'self'`.
- [x] Choose or commission the 3 beds (+ optional hold layer).
- [x] Decide the toggle's place and wording (owner).
- [x] Build with tests: off by default; no audio request before the toggle; crossfade follows act changes; stops when the drawer opens or the tab hides; a11y (toggle is a button with `aria-pressed`).
- [x] Re-record budgets (no change to first load expected).

## C. Lighting and rendering quality (owner) — **last** (owner, 2026-12-13: everything else first, then the one render)

- [ ] Pick reference frames per act (what "better" means): the owner marks the 3–5 frames per act that look weakest.
- [x] (2026-12-14, HQ look: GI, 64 samples, finer shadows, per-act bloom incl. Act III neon; tested on all nine holds) Film (Blender, `film/filmlib.py` + act scripts): raise samples / denoise settings, light balance on the screens vs. the scene, contact shadows, Act III pink neon bloom (a compositor glare), colour grade per act. Render a few test frames first (`-f <n>`), compare side by side, then one full re-render together with A.
- [ ] `/fly` (browser): add the Act III neon bloom (three.js `UnrealBloomPass` or a cheap emissive glow sprite), check AgX exposure per act against the new film frames (`scene.json` look data: `envScale`, `lightScale`, `fog`, `waterTint`), re-bake if lighting changes (`BAKE` in `film/export_world.py`).
- [ ] Re-run the frame probe (testing.md "/fly frame record") — no frame over 50 ms — and compare live vs film (`.superpowers/sdd/f4-look/cmp*.png`).
- [ ] Watch the film-size budget: higher quality frames compress worse; re-check act sizes after encoding.

---

## D. Everything else still open before launch

### Reviews that could not run
- [ ] `phase-reviewer` for F1, F2, F3, F3b, F4, F5 (and the older Phases 4–10 still listed in `STATUS.md` "Review batch"). Blocked because the context-mode plugin hook rewrites Agent prompts and auto mode refuses them: disable that hook or approve outside auto mode, then run them.
- [ ] Full-project `security-breaker` (only a self-review exists: `docs/security/f5.md`). Fix any critical/high before launch.
- [ ] After A–C, a final `npm run test:all` and a short user-sim re-run (`node sim/run_sim.mjs --users 1000 --concurrency 8`), since the film files change.

### Owner checks and sign-offs
- [ ] `/fly` look check (F4): Act I/II/III vs. the film; Act III missing neon bloom (see C).
- [ ] Type and motion sign-off (`testing.md` "Your manual checks" 2).
- [ ] Real devices, Android Chrome + iPhone Safari (`testing.md` check 3): pages fit, phone player, `/fly` touch or stills, form, TalkBack/VoiceOver order. On desktop: a chapter click always shows its card (the only cluster the sim left open, seen only under heavy load).
- [ ] Send one real Work with me enquiry from the live site; confirm the email arrives.
- [ ] Avyakt's own case study (`content/projects/avyakt.md`, rewritten 2026-12-26 for the shipped film site): approve or edit.
- [ ] Find 2–3 real people to click through before announcing.

### Deploy
- [ ] `/quiz`, commit, push (`origin` = github.com/haragam22/portfolio); check the GitHub Actions run.
- [ ] Cloudflare Pages: build `npm run build`, output `dist`, env `PUBLIC_WEB3FORMS_KEY`; nameservers to Cloudflare.
- [ ] Live header check: `curl -sI https://haragam.dev/` shows CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, COOP; `http://` redirects to `https://`.
- [ ] Test the live site once on a slow connection (Chrome DevTools "Slow 4G"): film loading line, phone player.

### Small technical items (not blocking, but cheap)
- [x] Cache headers for `/film/*`, `/fly/*`, `/audio/*`: a day + stale-while-revalidate (names are not hashed). Was: long cache headers for `/film/*` and `/fly/*` in `public/_headers` (now Cloudflare defaults; repeat visitors may re-download up to 51 MB). Use versioned file names or a moderate `max-age` so a re-render is still picked up.
- [ ] (checked 2026-12-13, unchanged; the only offered fix is a breaking Astro major downgrade) `npm audit`: 4 moderate advisories in Astro's build tools (svgo → css-select → css-what); re-check when Astro ships a patched dependency.
- [ ] `og.png` (share image) re-rendered from the new film frames after A/C (`node scripts/og.mjs`).
- [x] (2026-12-13: `public/resume-*.pdf` are byte-identical to `resume/haragam_resume_v14_*.pdf`) Résumé PDFs in `resume/` current; the nav's "Download résumé" points at the ML-security PDF.
- [ ] Remove or archive the dots-era code that is kept but not shipped (`src/engine`, `src/state`, `src/features/{space,story,flight}`, `ml/`), or leave it as backlog — decide, so the repo matches the site.

## E. After launch (backlog, never blocks)

See `implementation.md` "Backlog": third steering axis, PCA/UMAP comparison, browser-local query embeddings, activation inspector, the dots sandbox and poisoning lab.
