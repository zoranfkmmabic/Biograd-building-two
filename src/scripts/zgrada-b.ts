// Zgrada B: jedan izbor stana (3D, pročelje, tablica, kartice, detalji, obrazac) i lijeno učitavanje 3D prikaza.
const section = document.getElementById('zgrada-b');

function init(sec: HTMLElement) {
  const rows = [...sec.querySelectorAll<HTMLElement>('tr[data-unit-row]')];
  const units: ZbUnit[] = rows.map((r) => ({
    id: r.dataset['unitRow'] ?? '',
    lv: Number(r.dataset['floor'] ?? 0),
    side: r.dataset['side'] ?? '',
    sold: r.dataset['status'] === 'prodano',
  }));
  const details = [...sec.querySelectorAll<HTMLElement>('[data-detail]')];
  const facadeUnits = [...sec.querySelectorAll<SVGElement>('#fac .unit')];
  const cards = [...sec.querySelectorAll<HTMLElement>('article.card[data-unit]')];
  const rowButtons = [...sec.querySelectorAll<HTMLElement>('button.rowbtn')];
  let cur = details.find((d) => !d.hidden)?.dataset['detail'] ?? units[0]?.id ?? '';

  function render() {
    for (const d of details) d.hidden = d.dataset['detail'] !== cur;
    for (const g of facadeUnits) {
      const on = g.dataset['pick'] === cur;
      g.classList.toggle('sel', on);
      g.setAttribute('aria-pressed', String(on));
    }
    for (const r of rows) r.classList.toggle('sel', r.dataset['unitRow'] === cur);
    for (const b of rowButtons) b.setAttribute('aria-pressed', String(b.dataset['pick'] === cur));
    for (const c of cards) c.classList.toggle('sel', c.dataset['unit'] === cur);
    // Obrazac: unaprijed odabrani slobodan stan
    const sel = document.getElementById('pick');
    if (sel instanceof HTMLSelectElement && [...sel.options].some((o) => o.value === cur)) sel.value = cur;
  }

  const bridge: ZbBridge = {
    U: units,
    cur: () => cur,
    onPick: null,
    pick(id: string) {
      if (!units.some((u) => u.id === id)) return;
      cur = id;
      render();
      bridge.onPick?.();
    },
  };
  window.ZB = bridge;

  sec.addEventListener('click', (e) => {
    const t = e.target as Element;
    const ask = t.closest<HTMLElement>('[data-ask]');
    if (ask) {
      bridge.pick(ask.dataset['ask'] ?? '');
      return;
    }
    const el = t.closest<HTMLElement>('[data-pick]');
    if (!el) return;
    bridge.pick(el.dataset['pick'] ?? '');
    if (el.matches('tr, button.rowbtn')) document.getElementById('det')?.scrollIntoView({ block: 'nearest' });
  });
  sec.addEventListener('keydown', (e) => {
    const g = (e.target as Element).closest<SVGElement>('#fac .unit');
    if (g && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      bridge.pick(g.dataset['pick'] ?? '');
      g.focus();
    }
  });
  render();

  // ---- 3D: učitaj tek kad je odjeljak blizu ekrana ----
  const SCRIPTS = ['/js/three.min.js', '/js/OrbitControls.js', '/js/RoomEnvironment.js', '/js/zgrada3d.js'];
  const load = (src: string) =>
    new Promise<void>((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error(src));
      document.head.appendChild(s);
    });
  const webgl = () => {
    try {
      const c = document.createElement('canvas');
      return Boolean(c.getContext('webgl2') ?? c.getContext('webgl'));
    } catch {
      return false;
    }
  };
  let started = false;
  async function start3d() {
    if (started) return;
    started = true;
    if (!webgl()) return; // ostaje statičko 2D pročelje
    try {
      for (const s of SCRIPTS) await load(s);
    } catch {
      return;
    }
    // Oznake stanova u 3D-u dostupne tipkovnicom
    sec.querySelectorAll<HTMLElement>('.tag3d.unit').forEach((t) => {
      t.setAttribute('role', 'button');
      t.setAttribute('tabindex', '0');
      t.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          t.click();
        }
      });
    });
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          void start3d();
        }
      },
      { rootMargin: '500px 0px' },
    );
    io.observe(sec);
  } else {
    void start3d();
  }
}

if (section) init(section);

export {};
