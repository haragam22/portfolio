const providers: Record<string, string> = {
  'chatgpt.com': 'chatgpt',
  'chat.openai.com': 'chatgpt',
  'perplexity.ai': 'perplexity',
  'claude.ai': 'claude',
  'gemini.google.com': 'gemini',
  'copilot.microsoft.com': 'copilot',
  'google.com': 'google',
  'google.co.in': 'google',
  'bing.com': 'bing',
  'github.com': 'github',
  'linkedin.com': 'linkedin',
  'lnkd.in': 'linkedin',
};
export function source(ref: string, params: URLSearchParams) {
  const utm = params.get('utm_source')?.toLowerCase();
  const host = utm || (ref ? new URL(ref).hostname : '');
  if (!host) return 'direct';
  for (const [domain, label] of Object.entries(providers))
    if (host === label || host === domain || host.endsWith('.' + domain)) return label;
  return 'other';
}
export function clean(input: string) {
  const url = new URL(input, locationOrigin());
  return url.origin + url.pathname;
}
function locationOrigin() {
  return typeof location === 'undefined' ? 'https://www.haragam.dev' : location.origin;
}
export function once(output: (name: string, id: string) => void) {
  const seen = new Set<string>();
  return (name: string, id = '') => {
    const key = name + ':' + id;
    if (seen.has(key)) return;
    seen.add(key);
    output(name, id);
  };
}
export function observe(output: (name: string, id: string) => void) {
  const send = once(output);
  const path = new URL(
    document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ?? location.origin,
  ).pathname.replace(/\/$/, '');
  if (path === '/resume') send('resume_view');
  if (path.startsWith('/work/')) send('project_open', path.slice(6));
  if (path.startsWith('/writing/')) send('article_open', path.slice(9));
  const end = document.querySelector('[data-article-end]');
  if (end)
    new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) send('article_complete');
    }).observe(end);
  document.addEventListener('click', (e) => {
    const a = e.target instanceof Element ? e.target.closest('a') : null;
    if (!a) return;
    if (a.protocol === 'mailto:') send('email_click');
    else if (a.hasAttribute('data-demo')) send('live_demo_click', a.hostname);
    else if (a.hostname === 'github.com')
      send(
        a.pathname.split('/').filter(Boolean).length > 1 ? 'project_repository_click' : 'github_click',
        a.pathname,
      );
    else if (a.hostname.endsWith('.linkedin.com') || a.hostname === 'lnkd.in') send('linkedin_click');
    else if (a.origin === location.origin && /^\/resume-(mlsec|genai)\.pdf$/.test(a.pathname))
      send('resume_download', a.pathname);
    else if (a.pathname === '/work-with-me') send('contact_click');
    else if (a.hostname === 'medium.com') send('article_open', 'medium');
  });
  for (const name of ['film_start', 'film_complete', 'project_open'])
    document.addEventListener(name, (e) => send(name, (e as CustomEvent<string>).detail ?? ''));
  const levels = new Set([50, 75, 90]);
  function scroll() {
    const range = document.documentElement.scrollHeight - innerHeight;
    if (range <= 0) return;
    for (const n of levels)
      if (scrollY * 100 >= n * range) {
        send('scroll_' + n);
        levels.delete(n);
      }
    if (!levels.size) removeEventListener('scroll', scroll);
  }
  addEventListener('scroll', scroll, { passive: true });
}
