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
