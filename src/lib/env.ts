// technical.md §5: a Cloudflare Pages build (CF_PAGES=1) must not ship without the form key.
export function assertFormKey(env: Record<string, string | undefined>): void {
  if (env.CF_PAGES !== '1') return;
  if (!env.PUBLIC_WEB3FORMS_KEY?.trim()) {
    throw new Error(
      'PUBLIC_WEB3FORMS_KEY is empty. Set it in Cloudflare Pages → Settings → Environment variables, then redeploy.',
    );
  }
}
