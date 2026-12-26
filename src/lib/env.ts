// technical.md §5: a hosted build (Cloudflare Pages: CF_PAGES=1; Workers Builds: WORKERS_CI=1;
// Render: RENDER=true) must not ship without the form key.
export function assertFormKey(env: Record<string, string | undefined>): void {
  if (env.CF_PAGES !== '1' && env.WORKERS_CI !== '1' && env.RENDER !== 'true') return;
  if (!env.PUBLIC_WEB3FORMS_KEY?.trim()) {
    throw new Error(
      'PUBLIC_WEB3FORMS_KEY is empty. Set it in the build environment of the host (Render: Environment; Cloudflare Workers: Settings → Builds → Variables), then redeploy.',
    );
  }
}

/**
 * The address in canonical links, the sitemap and social previews. It must be one that resolves: a preview
 * image on a dead host shows nothing. SITE_URL wins (set it to https://haragam.me once the domain points
 * at the site); on Render the service's own address is used until then; elsewhere the planned domain.
 */
export function siteUrl(env: Record<string, string | undefined>): string {
  for (const v of [env.SITE_URL, env.RENDER_EXTERNAL_URL]) {
    const url = v?.trim();
    if (url) {
      if (!/^https:\/\/[a-z0-9.-]+\/?$/i.test(url)) throw new Error(`Not a site address: ${url}`);
      return url.replace(/\/$/, '');
    }
  }
  return 'https://haragam.me';
}
