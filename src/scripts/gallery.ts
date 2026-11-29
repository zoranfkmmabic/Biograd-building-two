// Galerija: vodoravni carousel i pristupačan lightbox (Esc, strelice, swipe, zamka fokusa).
const gal = document.getElementById('gal');
const dlg = document.getElementById('lb');

if (gal) {
  const step = (dir: number) => {
    const f = gal.querySelector('figure');
    if (!f) return;
    gal.scrollBy({ left: dir * (f.getBoundingClientRect().width + 16), behavior: 'smooth' });
  };
  document.getElementById('gal-prev')?.addEventListener('click', () => step(-1));
  document.getElementById('gal-next')?.addEventListener('click', () => step(1));
  gal.addEventListener('keydown', (e) => {
    if (e.target !== gal) return;
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });
}

if (gal && dlg instanceof HTMLDialogElement) {
  const items = [...gal.querySelectorAll<HTMLButtonElement>('button.gal-open')];
  const img = document.getElementById('lb-img') as HTMLImageElement;
  const cap = document.getElementById('lb-cap') as HTMLElement;
  const closeBtn = document.getElementById('lb-close') as HTMLButtonElement;
  const prevBtn = document.getElementById('lb-prev') as HTMLButtonElement;
  const nextBtn = document.getElementById('lb-next') as HTMLButtonElement;
  let idx = 0;

  const show = (i: number) => {
    idx = (i + items.length) % items.length;
    const b = items[idx];
    if (!b) return;
    img.src = b.dataset['full'] ?? '';
    img.alt = b.dataset['alt'] ?? '';
    const credit = b.dataset['credit'];
    cap.textContent = `${idx + 1} / ${items.length} · ${b.dataset['type'] ?? ''} · ${b.dataset['cap'] ?? ''}${credit ? ` · Foto: ${credit}` : ''}`;
    // unaprijed učitaj susjedne
    for (const n of [idx - 1, idx + 1]) {
      const nb = items[(n + items.length) % items.length];
      if (nb?.dataset['full']) new Image().src = nb.dataset['full'];
    }
  };
  const open = (i: number) => {
    show(i);
    if (!dlg.open) dlg.showModal();
    closeBtn.focus();
  };
  items.forEach((b, i) => b.addEventListener('click', () => open(i)));
  closeBtn.addEventListener('click', () => dlg.close());
  prevBtn.addEventListener('click', () => show(idx - 1));
  nextBtn.addEventListener('click', () => show(idx + 1));
  dlg.addEventListener('click', (e) => {
    const t = e.target as Element;
    if (t === dlg || t.classList.contains('lb-inner')) dlg.close();
  });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(idx - 1);
    else if (e.key === 'ArrowRight') show(idx + 1);
    else if (e.key === 'Tab') {
      // zamka fokusa: Tab kruži unutar dijaloga
      if (e.shiftKey && document.activeElement === closeBtn) {
        e.preventDefault();
        nextBtn.focus();
      } else if (!e.shiftKey && document.activeElement === nextBtn) {
        e.preventDefault();
        closeBtn.focus();
      }
    }
  });
  // swipe
  let x0: number | null = null;
  img.addEventListener('pointerdown', (e) => {
    x0 = e.clientX;
  });
  img.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
  });
  img.addEventListener('pointercancel', () => {
    x0 = null;
  });
}

export {};
