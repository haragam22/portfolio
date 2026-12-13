// Every other project on /work (docs/content.md: featured and supporting records), with its short
// description and links on github.com/haragam22. Projects with a full write-up live in
// content/projects/ instead. Descriptions come from content.md or the repo's own README; never
// add a claim that is not there. Excluded repos (content.md "Excluded") never go here.
import type { Domain } from '../lib/site';

export interface Listed {
  id: string;
  title: string;
  side: 'build' | 'break';
  domain: Domain;
  oneLiner: string;
  github: string;
  live?: string;
}

const GH = 'https://github.com/haragam22/';

export const LISTED: readonly Listed[] = [
  {
    id: 'dropdrive',
    title: 'DropDrive',
    side: 'build',
    domain: 'security-networks',
    github: GH + 'DropDrive',
    oneLiner:
      'Secure data-wiping desktop app with a native C++ addon: DoD 5220.22-M and NIST 800-88 wipes, tamper-evident wipe certificates.',
  },
  {
    id: 'netarchitect',
    title: 'NetArchitect',
    side: 'build',
    domain: 'security-networks',
    github: GH + 'cn-mini-project',
    oneLiner:
      'A junior network architect in your terminal: designs a network from a description, explains each decision and writes Cisco IOS configs.',
  },
  {
    id: 'promotionguard',
    title: 'PromotionGuard',
    side: 'build',
    domain: 'builds',
    github: GH + 'automate-india',
    oneLiner: 'Autonomous ML-model-promotion agent with guardrails: autonomous, until it should not be.',
  },
  {
    id: 'apiblueprint-pro',
    title: 'APIBlueprint Pro',
    side: 'build',
    domain: 'builds',
    github: GH + 'APIBLUEPRINT-PRO',
    live: 'https://apiblueprint-pro.vercel.app',
    oneLiner: 'Agents turn messy API docs into production-ready Python SDKs.',
  },
  {
    id: 'devlens',
    title: 'Devlens',
    side: 'build',
    domain: 'builds',
    github: GH + 'devlens',
    oneLiner:
      'AI onboarding navigator for codebases: deterministic Python AST parsing and visualisation, a digital senior mentor.',
  },
  {
    id: 'debatemind',
    title: 'DebateMind',
    side: 'build',
    domain: 'builds',
    github: GH + 'debatemind',
    oneLiner: 'Multi-agent debate arena where an RL-coached debater learns round by round, judged by an AI.',
  },
  {
    id: 'drivegpt',
    title: 'DriveGPT',
    side: 'build',
    domain: 'builds',
    github: GH + 'drivegpt',
    oneLiner: 'Multi-agent predictive maintenance for automotive makers.',
  },
  {
    id: 'carbon-impact',
    title: 'Carbon Impact',
    side: 'build',
    domain: 'builds',
    github: GH + 'carbon-tracker',
    live: 'https://carbon-tracker-pied.vercel.app',
    oneLiner: 'Hybrid 3D visualisation that turns daily activities into carbon feedback.',
  },
  {
    id: 'thermal-edge',
    title: 'Thermal edge enhancement',
    side: 'build',
    domain: 'builds',
    github: GH + 'EDGE_CORRECTOR_THERMAL',
    oneLiner:
      'DRDO (SSPL) internship: a residual U-Net with gated activation that cuts edge hallucination in thermal image enhancement.',
  },
  {
    id: 'clausecraft-ai',
    title: 'ClauseCraft AI',
    side: 'build',
    domain: 'legal-ai',
    github: GH + 'ClauseCraft-AI',
    oneLiner:
      'Multi-agent policy navigator: RAG and deterministic checks turn government schemes into plain guidance and form-filling help.',
  },
  {
    id: 'jolly-llb',
    title: 'JOLLY LLB',
    side: 'build',
    domain: 'legal-ai',
    github: GH + 'jolly-LLB',
    oneLiner:
      'Citizen advocate AI on the Zynd Protocol: policy simplification, deterministic eligibility and automated form filling.',
  },
  {
    id: 'isro-helpbot',
    title: 'ISRO HelpBot',
    side: 'build',
    domain: 'builds',
    github: GH + 'mosdac_bot',
    oneLiner:
      'Chatbot for the MOSDAC satellite data archive: scrapes the site, embeds it in ChromaDB and answers with an open-source LLM.',
  },
  {
    id: 'ghost-data',
    title: 'Ghost Data deletion audit',
    side: 'build',
    domain: 'builds',
    github: GH + 'hackerrank-orchestrate-october26',
    oneLiner:
      'HackerRank Orchestrate agent that checks whether deleted personal data really is gone, across every copy in the evidence.',
  },
  {
    id: 'evidence-review',
    title: 'Multi-modal evidence review',
    side: 'build',
    domain: 'builds',
    github: GH + 'hackerrank-orchestrate-june26',
    oneLiner:
      'Four-agent pipeline on Gemini 2.5 Flash that parses, validates and risk-scores insurance claims from text and images.',
  },
  {
    id: 'binance-testnet-bot',
    title: 'Binance testnet bot',
    side: 'build',
    domain: 'builds',
    github: GH + 'binance_testnet',
    oneLiner:
      'Python CLI that places market, limit and stop-limit orders on Binance Futures Testnet, with logging and input checks.',
  },
  {
    id: 'rv-sparse',
    title: 'RV-Sparse',
    side: 'build',
    domain: 'builds',
    github: GH + 'lfx-rv-sparse',
    oneLiner:
      'Sparse matrix-vector multiplication in C: compresses a dense matrix to CSR and multiplies (LFX challenge).',
  },
];
