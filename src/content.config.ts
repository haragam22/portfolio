import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { projectSchema } from './lib/projectSchema';

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './content/projects' }),
  schema: projectSchema,
});

import { z } from 'astro/zod';
const articles = defineCollection({
  loader: glob({ pattern: '*.md', base: './content/articles' }),
  schema: z
    .object({
      title: z.string().min(1),
      summary: z.string().min(20),
      draft: z.boolean().default(true),
      tags: z.array(z.string()),
      published: z.iso.date().optional(),
      updated: z.iso.date().optional(),
      references: z.array(z.url({ protocol: /^https$/ })).default([]),
    })
    .refine((a) => a.draft || (!!a.published && (!a.updated || a.updated >= a.published))),
});
export const collections = { projects, articles };
