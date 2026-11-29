// Zajednička sučelja: tema, mobilni izbornik, otkrivanje elemenata pri skrolanju.
const root = document.documentElement;

const themeBtn = document.getElementById('themebtn');
if (themeBtn) {
  const sync = () => themeBtn.setAttribute('aria-pressed', String(root.getAttribute('data-theme') === 'dark'));
  sync();
  themeBtn.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try {
      localStorage.setItem('theme', next);
    } catch {
      /* pohrana nije dostupna: tema vrijedi samo za ovaj posjet */
    }
    sync();
  });
}

const menuBtn = document.getElementById('menubtn');
const menu = document.getElementById('mmenu');
if (menuBtn && menu) {
  const setOpen = (open: boolean) => {
    menu.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  };
  menuBtn.addEventListener('click', () => setOpen(!menu.classList.contains('open')));
  menu.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a.l')) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('open')) {
      setOpen(false);
      menuBtn.focus();
    }
  });
}

const targets = document.querySelectorAll<HTMLElement>('[data-reveal]');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
  );
  targets.forEach((t) => io.observe(t));
} else {
  targets.forEach((t) => t.classList.add('in'));
}

export {};
