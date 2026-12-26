// Public facts about the owner, from resume/ (docs/content.md "About"). The phone number
// lives only inside the résumé PDFs and must never appear here.

export const OWNER = 'Har Agam Deep Singh';
export const SITE_NAME = 'Avyakt';
export const HEADLINE = ['I build AI agents.', 'Then I make them hard to break.'] as const;

// Recruitment lines on the title card, the sound question and Contact. Change availability here only.
export const CAREER = 'B.Tech CSE ’28 · Open to AI/ML internships';
export const SPECIALISATION = 'Agentic AI · ML Security · Mechanistic Interpretability';
export const SELECTED_WORK = '/work#tier-flagship';

export const CONTACT = {
  email: 'haragam.22@gmail.com',
  linkedin: 'https://www.linkedin.com/in/haragam-deep-singh',
  linkedinLabel: 'in/haragam-deep-singh',
  github: 'https://github.com/haragam22',
  githubLabel: 'github.com/haragam22',
} as const;

export const RESUME = {
  genai: '/resume-genai.pdf',
  mlsec: '/resume-mlsec.pdf',
} as const;

export const DOMAINS = {
  builds: 'Products',
  'security-networks': 'Security and networks',
  'legal-ai': 'Legal AI',
} as const;
export type Domain = keyof typeof DOMAINS;
export const DOMAIN_IDS = Object.keys(DOMAINS) as Domain[];
