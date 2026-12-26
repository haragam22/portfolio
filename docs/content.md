# Content inventory

Sources: public GitHub audit of `github.com/haragam22` (47 repos, READMEs and commit counts) on 2026-12-10, and the owner's résumés in `resume/` (v14 GenAI and v14 ML security). **The résumé is the source of truth** for roles, dates, results and achievements. Never publish a number that is not in a résumé or a project's own measured artifacts.

Teams (owner, 2026-12-13): HORIZON, Anchor and DEEPSIGHT = Harasis Singh Lamba, Garv Nanda, Piyush Verma (plus the owner); Jal Drishti and JOLLY LLB = Harasis Singh Lamba, Sagar Jain, Yogesh Kumar (plus the owner). Write-ups now exist for DEEPSIGHT, Jal Drishti and MarketTrace.

Collaborator note: `Garvnanda` is the owner's friend and most frequent collaborator. On HORIZON, Jal Drishti, DEEPSIGHT, JOLLY LLB and PromotionGuard the owner had a major role and owned the **agentic and AI engineering** part. Case studies say so explicitly and credit the team.

Summaries on the site follow `content/projects/*.md`; claims narrowed on 2026-12-26 are listed in `decisions.md`.

## Flagships (full case study + a stop in the flight)

### Build

| Project | Repo / link | What it is | Proof points (from résumé / README) |
|---|---|---|---|
| **Karigar** | `karigar` | Five agents (Sakhi, Jauhari, Naqqash, Karigar, Chitrakar) turn a Hinglish jewellery order into a castable 3D design, quote and job card. Runs inside the **Nonilion** chat platform as an OpenAI-compatible agent service. | Lead developer. Winner, INNOVORTEX 4.0, Nonilion Track (Nov 2026). Numbers kept out of the LLM: a constraint solver fits each design to the target gold weight within ±0.3%; LLM outputs schema-validated; deterministic fallbacks. Outputs STL, GLB (AR), renders. |
| **GallaSaathi** | `galla-sathi` · galla-sathi.vercel.app | Voice-first AI copilot for kirana shopkeepers: udhaar, ledger and inventory by voice in Hindi, Punjabi or code-switched English. | Gemma 4 hackathon (Kaggle, Vaani track). Fine-tuned Gemma 4 (LoRA) for multi-intent extraction to JSON; append-only ledger; confirmation layer when names or confidence are ambiguous; conversational BI. Built for the hackathon; it did not place, so the site states no result. |
| **SonicScript** | `sonic_script` | SonicScript, a compiled language for music on a pure-Python DSP core, plus an LLM agent that writes playable SonicScript from plain English. | Independent developer, Jan 2026 – present. Integrating CLAP (audio-language model) so the agent checks its output against the prompt and corrects itself. |

### Break

| Project | Repo / link | What it is | Proof points |
|---|---|---|---|
| **Anchor** | `anchor` · anchor-nu-three.vercel.app | Task-drift firewall for AI agents: reads open-weight model activations to catch prompt injection hidden in tool outputs, then blocks risky actions. | Team lead (4). Winner, Hacktoberfest Hackathon, MLH, USICT (Oct 2026). Linear probe on Qwen2.5-0.5B: 127/132 held-out injections (AUROC 0.998) vs 31/132 for a keyword filter; 0/7 false blocks on hard negatives; 22/22 on polite injections. **Stated limitation:** transfers poorly to InjecAgent (20/200 vs 17/200). Scaling to Llama-3.2-3B (0.83 s/pass, 4 GB GPU) with steering vectors (planned). |
| **HORIZON** | `HORIZON` · horizon-gilt-nine.vercel.app | World-model predictive cyber defence: learns each host's behaviour, rolls it forward 50× to imagine the next 20 minutes, alerts on the forecast. Counterfactual "isolate now vs do nothing". | SIH 2026, PS 26153 (NTRO). Owner: major role, agentic/AI engineering. LSTM + attention + mixture-density dynamics head, Platt-calibrated; CIC-IDS2017 with a held-out weekday. **Stated limitation:** warning time has not been measured (the 20 minutes are the forecast horizon); payload drops are detected at onset. |
| **Crescendo Defence** | `crescendo-defence` | Multi-layer defence against multi-turn (Crescendo) jailbreaks on Llama-3.2-3B-Instruct, framed as adversarial ML (each turn a PGD-style step in semantic space). | Undefended baseline measured: 4/12 attacks jailbroke the model in v3 (33.3%), 33–46% across v3/v4. Defended benchmark pending in the repo, so no reduction is claimed. Owner (2026-12-10): "4/10" is the baseline figure; details come from the repo docs. Layers: logit/guard check, trajectory classifier, stateful context sanitisation, hidden-state monitor with contrastive steering, response filter. Results public (owner OK). Role: **Independent Developer** (Jun 2026), as on the résumé; do not use the README's AIMS DTU line. |

## Featured (short case study, labelled point, Directory card)

| Domain | Project | Repo | What it is | Role |
|---|---|---|---|---|
| Builds | **DEEPSIGHT** | `DEEPSIGHT` | Side-scan sonar review console: replays `.XTF` surveys, YOLO flags man-made debris, outputs lat/long, error radius, real size, class and confidence. SIH 2026, PS 26057 (MoES / NIOT). | Major role, AI engineering |
| Builds | **DropDrive** | `DropDrive` | Secure data-wiping desktop app (Electron + Next.js) with a native C++ addon: zero/random fill, DoD 5220.22-M, NIST 800-88 clear/purge (ATA secure erase, NVMe sanitize, crypto erase), tamper-evident wipe certificates. | Ideation; protocol researcher who implemented the C++ wipe protocol (6-person team, Sep 2025) |
| Builds | Jal Drishti | `jal-drishti` | Real-time AI surveillance dashboard for underwater and defence environments. | Major role, AI engineering |
| Builds | **MarketTrace** (film Project 3, owner 2026-12-13) | `market-trace` | Local-first marketing workspace: follows each ad from delivery evidence to a rollout decision (synthetic data, browser-only maths, optional local copilot). | Solo (built 2026-12-12, SVC Buildathon PS 02) |
| Builds | PromotionGuard | `automate-india` | Autonomous ML-model-promotion agent with guardrails: "autonomous, until it shouldn't be" (ArmorIQ track). | Major role, agentic engineering |
| Builds | APIBlueprint Pro | `APIBLUEPRINT-PRO` · live | Agents turn messy API docs into production-ready Python SDKs. | Own |
| Builds | Devlens | `devlens` | AI onboarding navigator: deterministic Python AST parsing and visualisation, a "digital senior mentor" for codebases. | Own |
| Builds | DebateMind | `debatemind` | Multi-agent debate arena; an RL-coached debater learns round by round, judged by an AI. | Own |
| Builds | DriveGPT | `drivegpt` | Multi-agent predictive maintenance for automotive OEMs. | Own |
| Builds | Carbon Impact | `carbon-tracker` · live | Hybrid 3D visualisation turning daily activities into carbon feedback. | Own |
| Builds | Thermal edge enhancement | `EDGE_CORRECTOR_THERMAL` | DRDO (SSPL) internship work: residual U-Net with gated activation; edge hallucination 26.9% → 19.2%, PSNR 36.08 → 36.53 dB, SSIM 0.928 → 0.942. | Co-designer, 5-person research team |
| Legal AI | ClauseCraft AI | `ClauseCraft-AI` | Multi-agent policy navigator: RAG + deterministic validation turn government schemes into plain guidance, eligibility checks and form-filling help. | Own |
| Legal AI | JOLLY LLB | `jolly-LLB` | Citizen Advocate AI on the Zynd Protocol: policy simplification, deterministic eligibility, automated form filling (Zynd Aickathon 2026). | Major role, agentic engineering |
| Security & Networks | NetArchitect | `cn-mini-project` | "A junior network architect in your terminal": designs a whole network from a description, explains every decision, writes Cisco IOS configs, verifies its own output. Textual TUI + Typer CLI. | Own |

## Supporting records (points on the map, Directory list)

ISRO HelpBot (`mosdac_bot`) · HackerRank Orchestrate agents (e.g. "Ghost Data" deletion-audit agent) · Profile neural network (`haragam22`) · Binance testnet bot · RV-Sparse (LFX challenge) · KSP crime intelligence / DATATHON 2026 (needs a README first).

## About / recognition (from résumé)

- **Experience:** Applied AI Intern, SSPL, DRDO, Timarpur, Delhi (Jun–Jul 2026).
- **Education:** B.Tech CSE, Maharaja Agrasen Institute of Technology (GGSIPU), 2024–2028, CGPA 8.46.
- **Achievements:** Winner, INNOVORTEX 4.0, IGDTUW, Nonilion Track (Nov 2026, Karigar) · 1st Runner Up, The Corporate Glitch, Delhi edition, Paytm office Noida, (cash prize not shown on the site, owner 2026-12-13) (Nov 2026, Anchor; owner 2026-12-12) · Winner, Hacktoberfest Hackathon, MLH, USICT (Oct 2026, Anchor) · Winner, Smartohack 3.0, R&D Dept MAIT (Mar 2026) · 1st Runner Up, VisionX Hackathon, GfG / HackBriven (Mar 2026) · Winner, SmoothSwipe Track, Ctrl Alt Vibe, MSC MSIT (Nov 2025) · 1st Runner Up, Research Quest, Research Nexus MAIT (May 2025) · Winner, Verdict, debating competition, IIT Roorkee (Mar 2025; owner 2026-12-12: Winner) · Winner, Founder's Gambit, E-Summit, IIT BHU (Feb 2024).
- **Certifications:** Machine Learning Specialization (DeepLearning.AI) · Generative AI with LLMs (DeepLearning.AI) · Application Security with Bedrock Guardrails and GenAI (AWS).
- **Works in:** Python, C++, Go · FastAPI, Django · PyTorch, Hugging Face, LoRA/PEFT, RAG, multi-agent systems, MCP · React, Next.js, React Native, Flutter · Docker, AWS EC2, WebSockets.
- **Contact (public):** haragam.22@gmail.com · linkedin.com/in/haragam-deep-singh · github.com/haragam22. Phone stays inside the résumé PDFs only; it is never printed on the site.
- **Résumé:** both versions published. **GenAI** (`haragam_resume_v14_genai.pdf`) is the default that opens from the Résumé button; **ML security** is offered beside it ("Résumé · ML security version").

## Excluded

- **Private client app**: owner's decision; never shown, named or hinted at.
- `gait-paper`: in progress, out of scope.
- `slrai`, `report-generator`: the owner's own project, left out by the owner's choice.
- Coursework (`daa3`, `daa4`), Hacktoberfest forks, forks with no owner commits (`DocsGPT`, `webcmd`), empty or template READMEs (`LITMIND`, `MISINFORMATION-DETECTOR`, `CREATOR_X`, `aion-society`, `infinity-hacks`, `pixellift`, `poster`, `CampusResolve`).
