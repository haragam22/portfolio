import { z } from 'astro/zod';
import { isSafeExternal } from './links';

// Frontmatter of content/projects/*.md. Shared by the Astro collection and the unit tests.

const safeUrl = z.string().refine(isSafeExternal, { message: 'links must be https: or mailto:' });

export const projectSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1).max(60),
  side: z.enum(['build', 'break']),
  domain: z.enum(['builds', 'security-networks', 'legal-ai']),
  flagship: z.boolean(),
  status: z.string().min(1).max(40),
  period: z.string().min(1).max(60),
  role: z.string().min(1).max(120),
  oneLiner: z.string().min(10).max(200),
  tags: z.array(z.string().min(1).max(40)).max(12),
  award: z.string().max(160).optional(),
  // One measured figure, copied from this case study's Results section. Never invented.
  signal: z.string().max(90).optional(),
  // Flagship entries on /work: the problem in one line, and what the owner did (evidence in the write-up).
  problem: z.string().min(20).max(220).optional(),
  contribution: z.string().min(20).max(220).optional(),
  // What the demo link is, when "Live demo" would overstate it (Anchor's is a replay).
  demoLabel: z.string().max(30).optional(),
  links: z.object({ github: safeUrl.optional(), demo: safeUrl.optional() }).strict(),
  draft: z.boolean(),
});

export type Project = z.infer<typeof projectSchema>;
