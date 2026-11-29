// Karta "Od Zemlje do vašeg stana": MapLibre GL (globus) + OpenFreeMap "liberty".
// Biblioteka se učitava dinamičkim importom tek kad je karta blizu ekrana. Nema satelitskog sloja (DECISIONS #24).
import type { Map as MlMap } from 'maplibre-gl';

interface KartaData {
  plot: { lat: number; lon: number; label: string; confirmed: boolean };
  buildingA: { lat: number; lon: number; label: string };
  places: { name: string; lat: number; lon: number }[];
}

const STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const GLOBE = { center: [15, 48] as [number, number], zoom: 1.3, pitch: 0, bearing: 0 };

const root = document.getElementById('karta');
const dataEl = document.getElementById('karta-data');

if (root && dataEl) {
  const data = JSON.parse(dataEl.textContent ?? '{}') as KartaData;
  const box = root.querySelector<HTMLElement>('.karta-map');
  const play = root.querySelector<HTMLButtonElement>('[data-karta-play]');
  const hint = root.querySelector<HTMLElement>('.karta-hint');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;
  let map: MlMap | null = null;
  let started = false;
  let okStyle = false;
  let timer: number | undefined;

  const fail = () => {
    if (okStyle) return;
    root.classList.add('karta-fail');
    if (box) box.hidden = true;
    root.querySelectorAll<HTMLElement>('.karta-ctl').forEach((e) => (e.hidden = true));
  };
  const webgl = () => {
    try {
      const c = document.createElement('canvas');
      return Boolean(c.getContext('webgl2') ?? c.getContext('webgl'));
    } catch {
      return false;
    }
  };
  const el = (cls: string, html: string) => {
    const d = document.createElement('div');
    d.className = cls;
    d.innerHTML = html; // statični predložak; tekst se postavlja kroz textContent
    return d;
  };

  const target = { center: [data.plot.lon, data.plot.lat] as [number, number], zoom: 17.5, pitch: 55, bearing: -25 };
  const fly = () => {
    if (!map) return;
    window.clearTimeout(timer);
    if (reduce) {
      map.jumpTo(target);
      return;
    }
    timer = window.setTimeout(() => map?.flyTo({ ...target, duration: 9000, curve: 1.6 }), 800);
  };
  const replay = () => {
    if (!map) return;
    window.clearTimeout(timer);
    map.stop();
    map.jumpTo(GLOBE);
    fly();
  };

  async function start() {
    if (started || !box) return;
    started = true;
    if (!webgl()) return fail();
    let ml: typeof import('maplibre-gl');
    try {
      const [mod] = await Promise.all([import('maplibre-gl'), import('maplibre-gl/dist/maplibre-gl.css')]);
      ml = mod;
    } catch {
      return fail();
    }
    try {
      const m = new ml.Map({
        container: box,
        style: STYLE,
        center: GLOBE.center,
        zoom: GLOBE.zoom,
        minZoom: 0.8,
        maxPitch: 70,
        attributionControl: false,
        cooperativeGestures: true,
        locale: {
          'CooperativeGesturesHandler.WindowsHelpText': 'Za zumiranje koristite Ctrl + kotačić miša',
          'CooperativeGesturesHandler.MacHelpText': 'Za zumiranje koristite ⌘ + kotačić miša',
          'CooperativeGesturesHandler.MobileHelpText': 'Pomičite kartu s dva prsta',
        },
      });
      map = m;
      m.addControl(new ml.NavigationControl({ visualizePitch: true }), 'top-right');
      m.addControl(new ml.AttributionControl({ compact: true }), 'bottom-right');
      m.on('error', () => {
        if (!okStyle) fail();
      });
      m.on('style.load', () => {
        okStyle = true;
        m.setProjection({ type: 'globe' });
      });
      m.once('load', () => {
        // glavni žig: zgrada B
        const pin = el(
          'karta-pin',
          '<span class="karta-pin-label"></span><svg viewBox="0 0 32 42" width="34" height="44" aria-hidden="true"><path d="M16 1C8 1 2 7 2 15c0 10 14 26 14 26s14-16 14-26C30 7 24 1 16 1z" fill="#17b0a7" stroke="#fff" stroke-width="2.5"/><circle cx="16" cy="15" r="5.5" fill="#fff"/></svg>',
        );
        const label = pin.querySelector('.karta-pin-label');
        if (label) label.textContent = data.plot.label;
        pin.setAttribute('role', 'img');
        pin.setAttribute('aria-label', `Oznaka: ${data.plot.label}${data.plot.confirmed ? '' : ' (okvirna lokacija)'}`);
        new ml.Marker({ element: pin, anchor: 'bottom' }).setLngLat([data.plot.lon, data.plot.lat]).addTo(m);

        const dot = (name: string, lat: number, lon: number, extra = '') => {
          const e = el(`karta-dot ${extra}`.trim(), '<i></i><span></span>');
          const s = e.querySelector('span');
          if (s) s.textContent = name;
          e.setAttribute('role', 'img');
          e.setAttribute('aria-label', name);
          new ml.Marker({ element: e, anchor: 'left' }).setLngLat([lon, lat]).addTo(m);
        };
        dot(data.buildingA.label, data.buildingA.lat, data.buildingA.lon, 'karta-dot-a');
        data.places.forEach((p) => dot(p.name, p.lat, p.lon));
        const upd = () => box.classList.toggle('karta-far', m.getZoom() < 13.5);
        m.on('zoom', upd);
        upd();
        fly();
      });
      m.on('movestart', (e) => {
        if ((e as { originalEvent?: unknown }).originalEvent) window.clearTimeout(timer);
      });
      if (hint) {
        hint.textContent = coarse ? 'Pomičite kartu s dva prsta' : 'Za zumiranje kotačićem držite Ctrl';
        const hide = () => {
          hint.hidden = true;
        };
        box.addEventListener('pointerdown', hide, { once: true });
        box.addEventListener('focusin', hide, { once: true });
      }
    } catch {
      fail();
    }
  }

  play?.addEventListener('click', () => {
    if (!started) void start();
    else replay();
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (en) => {
        if (en.some((x) => x.isIntersecting)) {
          io.disconnect();
          void start();
        }
      },
      { rootMargin: '300px 0px' },
    );
    io.observe(root);
  } else {
    void start();
  }
}

export {};
