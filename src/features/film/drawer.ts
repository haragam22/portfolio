/** The write-up drawer: opens a project's build-time template in the dialog, returns focus on close. */
export interface Drawer {
  open(id: string, opener: HTMLElement): void;
  /** True while the drawer is open: the film holds its frame (the page under it may jump). */
  isOpen(): boolean;
}

export function mountDrawer(): Drawer | null {
  const dialog = document.querySelector<HTMLDialogElement>('dialog[data-drawer]');
  const body = dialog?.querySelector<HTMLElement>('[data-drawer-body]');
  const close = dialog?.querySelector<HTMLButtonElement>('[data-drawer-close]');
  if (!dialog || !body || !close) return null;
  let opener: HTMLElement | null = null;
  let y = 0;

  close.addEventListener('click', () => dialog.close());
  // Chromium scrolls the page to the top when the modal takes focus, sometimes a frame later;
  // hold the page where the visitor left it for as long as the drawer is open.
  addEventListener(
    'scroll',
    () => {
      if (dialog.open && Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: 'instant' });
    },
    { passive: true },
  );
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: 'instant' });
    opener?.focus({ preventScroll: true });
    opener = null;
  });

  return {
    isOpen: () => dialog.open,
    open(id, from) {
      const tpl = document.querySelector<HTMLTemplateElement>(`template[data-writeup="${CSS.escape(id)}"]`);
      if (!tpl) return;
      document.dispatchEvent(new CustomEvent('project_open', { detail: id }));
      body.replaceChildren(tpl.content.cloneNode(true));
      body.querySelector('[data-drawer-title]')?.setAttribute('id', 'drawer-title');
      opener = from;
      y = scrollY;
      dialog.showModal();
      close.focus({ preventScroll: true });
      body.scrollTop = 0;
      dialog.scrollTop = 0;
    },
  };
}
