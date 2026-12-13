// technical.md §5: a Cloudflare build (Pages: CF_PAGES=1; Workers Builds: WORKERS_CI=1) must not
// ship without the form key.
export function assertFormKey(env: Record<string, string | undefined>): void {
  if (env.CF_PAGES !== '1' && env.WORKERS_CI !== '1') return;
  if (!env.PUBLIC_WEB3FORMS_KEY?.trim()) {
    throw new Error(
      'PUBLIC_WEB3FORMS_KEY is empty. Set it in Cloudflare (Workers: Settings → Builds → Variables; Pages: Settings → Environment variables), then redeploy.',
    );
  }
}
