// Nacrti zgrade B: povećanje crteža u dijalogu (Esc ili klik izvan zatvara).
const dlg = document.getElementById('dr-lb');
if (dlg instanceof HTMLDialogElement) {
  const img = document.getElementById('dr-img') as HTMLImageElement;
  const cap = document.getElementById('dr-cap') as HTMLElement;
  const closeBtn = document.getElementById('dr-close') as HTMLButtonElement;
  for (const b of document.querySelectorAll<HTMLButtonElement>('button.dr-open')) {
    b.addEventListener('click', () => {
      img.src = b.dataset['full'] ?? '';
      img.alt = b.dataset['alt'] ?? '';
      cap.textContent = b.dataset['cap'] ?? '';
      dlg.showModal();
      closeBtn.focus();
    });
  }
  closeBtn.addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => {
    const t = e.target as Element;
    if (t === dlg || t.classList.contains('lb-inner')) dlg.close();
  });
}
export {};
