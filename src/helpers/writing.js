// writing.js — standalone reading view for writing pieces.
// Each writing item carries an inert <template> with its rendered body. Clicking
// a piece clones that content into a native <dialog> shown as a modal — no
// separate URL, no routing, no extra pages (stays fully static and free to host).
// The browser provides the backdrop, Escape-to-close, and focus handling.

function readerDialog() {
  return document.querySelector('dialog.reader');
}

export function initWriting() {
  const dlg = readerDialog();
  if (!dlg || dlg.dataset.wired) return;
  dlg.dataset.wired = 'true';

  const body = dlg.querySelector('.reader-body');
  const path = dlg.querySelector('.reader-path');

  // Open: delegate so pieces rendered after load still work.
  document.addEventListener('click', (e) => {
    const open = e.target.closest('.writing-open');
    if (!open) return;
    e.preventDefault();

    const article = open.closest('.writing-item');
    const tpl = article && article.querySelector('.writing-content');
    if (!tpl) return;

    body.innerHTML = '';
    body.appendChild(tpl.content.cloneNode(true));

    const slug = tpl.getAttribute('data-slug');
    if (path) path.textContent = slug ? `~/writing/${slug}.md` : '~/writing';

    dlg.showModal();
  });

  // Close button.
  const closeBtn = dlg.querySelector('.reader-close');
  if (closeBtn) closeBtn.addEventListener('click', () => dlg.close());

  // Click on the backdrop (the dialog element itself, outside the card).
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });

  // Tidy up after any close (button, backdrop, or Escape).
  dlg.addEventListener('close', () => {
    body.innerHTML = '';
  });
}
