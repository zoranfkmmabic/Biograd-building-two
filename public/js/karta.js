/* Karta "Od Zemlje do vašeg stana": MapLibre GL JS (globe) + OpenFreeMap liberty. Učitava se tek blizu viewporta. */
(function () {
  'use strict';
  // TODO (vlasnik): potvrditi točnu lokaciju parcele. Ovo je trenutno sredina ulice Put Grande iz OpenStreetMapa.
  const PLOT = { lat: 43.93569, lon: 15.45867, label: 'Zgrada B · Krešimira Ćosića 1' };
  // Koordinate dobivene iz Nominatima (OpenStreetMap), tvrdo kodirane.
  const PLACES = [
    { name: 'Plaža Soline', lat: 43.9300754, lon: 15.4511292 },
    { name: 'Centar Biograda (riva)', lat: 43.9365925, lon: 15.4419852 },
    { name: 'Dalmaland aquapark', lat: 43.9305016, lon: 15.4800589 },
    { name: 'Marina Kornati', lat: 43.9418249, lon: 15.4428703 }
  ];
  const GLOBE = { center: [15, 48], zoom: 1.3, pitch: 0, bearing: 0 };
  const LIB = 'https://unpkg.com/maplibre-gl@5.6.0/dist/maplibre-gl';
  const STYLE = 'https://tiles.openfreemap.org/styles/liberty';

  const root = document.getElementById('karta');
  if (!root) return;
  const box = root.querySelector('.karta-map');
  const btnPlay = root.querySelector('[data-karta-play]');
  const btnMap = root.querySelector('[data-karta-mode="map"]');
  const btnSat = root.querySelector('[data-karta-mode="sat"]');
  const hint = root.querySelector('.karta-hint');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let map = null, started = false, timer = null, sat = false, okStyle = false;

  function fail() {
    if (okStyle) return;
    root.classList.add('karta-fail');
    box.hidden = true;
    root.querySelectorAll('.karta-ctl').forEach(function (e) { e.hidden = true; });
  }
  function webgl() {
    try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
  }
  function loadLib() {
    return new Promise(function (res, rej) {
      if (window.maplibregl) return res();
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = LIB + '.css'; document.head.appendChild(l);
      const s = document.createElement('script'); s.src = LIB + '.js'; s.async = true;
      s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
  }
  function el(cls, html) { const d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; return d; }

  function addMarkers() {
    const pin = el('karta-pin', '<span class="karta-pin-label"></span><svg viewBox="0 0 32 42" width="34" height="44" aria-hidden="true"><path d="M16 1C8 1 2 7 2 15c0 10 14 26 14 26s14-16 14-26C30 7 24 1 16 1z" fill="#17b0a7" stroke="#fff" stroke-width="2.5"/><circle cx="16" cy="15" r="5.5" fill="#fff"/></svg>');
    pin.querySelector('.karta-pin-label').textContent = PLOT.label;
    pin.setAttribute('role', 'img'); pin.setAttribute('aria-label', 'Oznaka: ' + PLOT.label + ' (okvirna lokacija)');
    new maplibregl.Marker({ element: pin, anchor: 'bottom' }).setLngLat([PLOT.lon, PLOT.lat]).addTo(map);
    PLACES.forEach(function (p) {
      const e = el('karta-dot', '<i></i><span></span>');
      e.querySelector('span').textContent = p.name;
      e.setAttribute('role', 'img'); e.setAttribute('aria-label', p.name);
      new maplibregl.Marker({ element: e, anchor: 'left' }).setLngLat([p.lon, p.lat]).addTo(map);
    });
    const upd = function () { box.classList.toggle('karta-far', map.getZoom() < 13.5); };
    map.on('zoom', upd); upd();
  }

  function addSat() {
    if (map.getSource('esri')) return;
    map.addSource('esri', {
      type: 'raster', tileSize: 256, maxzoom: 17,
      tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
      attribution: 'Esri, Maxar, Earthstar Geographics'
    });
    let before; (map.getStyle().layers || []).some(function (l) { if (l.type === 'symbol') { before = l.id; return true; } });
    map.addLayer({ id: 'esri-sat', type: 'raster', source: 'esri', minzoom: 12,
      layout: { visibility: sat ? 'visible' : 'none' },
      paint: { 'raster-opacity': ['interpolate', ['linear'], ['zoom'], 12, 0, 12.6, 1] } }, before);
  }
  // U satelitskom prikazu sakrij vektorske ispune/linije/zgrade (ostaju oznake) kad je satelit dovoljno vidljiv.
  let vecHidden = false;
  function applySat() {
    if (!map || !map.isStyleLoaded()) return;
    const hide = sat && map.getZoom() >= 12.6;
    if (hide === vecHidden) return;
    vecHidden = hide;
    (map.getStyle().layers || []).forEach(function (l) {
      if (l.id === 'esri-sat' || l.type === 'symbol' || l.type === 'raster') return;
      map.setLayoutProperty(l.id, 'visibility', hide ? 'none' : 'visible');
    });
  }
  function setMode(s) {
    sat = s;
    if (map && map.getLayer('esri-sat')) map.setLayoutProperty('esri-sat', 'visibility', s ? 'visible' : 'none');
    applySat();
    btnMap.setAttribute('aria-pressed', String(!s)); btnSat.setAttribute('aria-pressed', String(s));
  }

  function fly() {
    if (!map) return;
    clearTimeout(timer);
    const target = { center: [PLOT.lon, PLOT.lat], zoom: 17.5, pitch: 55, bearing: -25 };
    if (reduce) { map.jumpTo(target); return; }
    timer = setTimeout(function () { map.flyTo(Object.assign({ duration: 9000, curve: 1.6 }, target)); }, 800);
  }
  function replay() {
    if (!map) return;
    clearTimeout(timer); map.stop();
    map.jumpTo(GLOBE);
    fly();
  }

  async function start() {
    if (started) return; started = true;
    if (!webgl()) return fail();
    try { await loadLib(); } catch (e) { return fail(); }
    try {
      const coarse = matchMedia('(pointer: coarse)').matches;
      map = new maplibregl.Map({
        container: box, style: STYLE, center: GLOBE.center, zoom: GLOBE.zoom, minZoom: 0.8, maxPitch: 70,
        attributionControl: false, cooperativeGestures: coarse,
        locale: { 'CooperativeGesturesHandler.WindowsHelpText': 'Za zumiranje koristite Ctrl + kotačić miša', 'CooperativeGesturesHandler.MacHelpText': 'Za zumiranje koristite ⌘ + kotačić miša', 'CooperativeGesturesHandler.MobileHelpText': 'Pomičite kartu s dva prsta' }
      });
      map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
      map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
      map.on('error', function () { if (!okStyle) fail(); });
      map.on('style.load', function () {
        okStyle = true;
        map.setProjection({ type: 'globe' });
        addSat();
        vecHidden = false;
      });
      map.on('zoom', applySat);
      map.once('load', function () { addMarkers(); fly(); });
      if (!coarse) {
        map.scrollZoom.disable();
        const on = function () { map.scrollZoom.enable(); hint.hidden = true; };
        box.addEventListener('pointerdown', on, { once: true });
        box.addEventListener('focusin', on, { once: true });
      } else { hint.hidden = true; }
      map.on('movestart', function (e) { if (e.originalEvent) clearTimeout(timer); });
    } catch (e) { fail(); }
  }

  btnPlay.addEventListener('click', function () { if (!started) start(); else replay(); });
  btnMap.addEventListener('click', function () { setMode(false); });
  btnSat.addEventListener('click', function () { setMode(true); });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(function (en) {
      if (en.some(function (x) { return x.isIntersecting; })) { io.disconnect(); start(); }
    }, { rootMargin: '300px 0px' });
    io.observe(root);
  } else { start(); }
})();
