/**
 * The résumé selector is a native <details>, so it opens and lists both PDFs without scripting.
 * This adds what the element lacks: Escape closes it and returns focus, and so does leaving it.
 */
export function mountNav(root: Document = document): void {
  const menu = root.querySelector<HTMLDetailsElement>('details[data-resume]');
  const trigger = menu?.querySelector<HTMLElement>('summary');
  if (!menu || !trigger) return;
  menu.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !menu.open) return;
    e.preventDefault();
    menu.open = false;
    trigger.focus();
  });
  menu.addEventListener('focusout', (e) => {
    if (e.relatedTarget instanceof Node && !menu.contains(e.relatedTarget)) menu.open = false;
  });
  root.addEventListener('pointerdown', (e) => {
    if (menu.open && e.target instanceof Node && !menu.contains(e.target)) menu.open = false;
  });
}
