import type { APIRoute } from 'astro';
import { recordFor } from '../lib/discovery';
import { getProjects } from '../lib/projects';
export const GET: APIRoute = async ({ site }) =>
  Response.json(
    (await getProjects()).map((p) => recordFor(p.data, site ?? new URL('https://www.haragam.dev'))),
  );
