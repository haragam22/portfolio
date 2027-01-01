import type { APIRoute } from 'astro';
import { profile } from '../lib/discovery';
export const GET: APIRoute = ({ site }) => Response.json(profile(site ?? new URL('https://www.haragam.dev')));
