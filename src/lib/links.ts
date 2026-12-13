// technical.md §7: external links are restricted to https: and mailto:.
export function isSafeExternal(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.protocol === 'mailto:') return u.pathname.includes('@');
    return u.protocol === 'https:' && u.hostname.length > 0;
  } catch {
    return false;
  }
}
