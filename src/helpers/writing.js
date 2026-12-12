// writing.js — standalone reading/lightbox view backed by one native <dialog>.
// Writing pieces carry an inert <template> with their rendered body; cartoons
// expose their image. Clicking either opens the content in the modal <dialog>
// — no separate URL, no routing, no extra pages (stays fully static and free to
// host). The browser provides the backdrop, Escape-to-close, and focus handling.

function slugify(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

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
    // Cartoon lightbox: show the clicked comic image larger in the dialog.
    const cartoon = e.target.closest('.cartoon-open');
    if (cartoon) {
      e.preventDefault();
      const img = cartoon.querySelector('img');
      if (!img) return;

      body.innerHTML = '';
      const figure = document.createElement('div');
      figure.className = 'reader-image';
      const full = document.createElement('img');
      full.src = img.currentSrc || img.src;
      full.alt = img.alt || '';
      figure.appendChild(full);
      body.appendChild(figure);

      if (path) {
        const slug = slugify(img.alt);
        path.textContent = slug ? `~/cartoons/${slug}` : '~/cartoons';
      }

      dlg.showModal();
      return;
    }

    // Writing reader: clone the piece's inert <template> body into the dialog.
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
