/* Interaktivni 3D prikaz projekta (ilustrativni, nije u mjerilu), modeliran prema fotografijama zgrade A:
   topla bež žbuka, tamni antracit pojas, kutne lođe s tamnim staklenim ogradama, rolete, plitki četverostrešni
   krov s dubokim bijelim strehama, kameni zid od vapnenca, travnjak, masline i palma.
   Zgrada A (završena) je ispred, zgrada B (nova) odmah iza nje s ulazom s istoka.
   "Po etažama": katovi zgrade B se razmaknu, krov se podigne, stanovi su obojeni prema statusu.
   Realističniji izgled: sve teksture su proceduralne (canvas), bez vanjskih slika. Raspored je nepromijenjen. */
(function () {
  const host = document.getElementById('v3d');
  if (!host || !window.THREE || !window.ZB || !THREE.OrbitControls) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch (e) { return; }
  document.getElementById('fallback').hidden = true;
  host.hidden = false;
  const T = THREE, ZB = window.ZB;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, innerWidth) < 768;
  const lowQ = small || devicePixelRatio < 1.25;                     // manja sjena i manje lišća na slabijim uređajima
  const stage = host.querySelector('.stage');
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.physicallyCorrectLights = true;
  stage.appendChild(renderer.domElement);
  const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(32, 1, 0.5, 4000);
  cam.position.set(50, 15, 52);
  const ctl = new T.OrbitControls(cam, renderer.domElement);
  ctl.target.set(0, 5.5, 9);
  ctl.enableDamping = true;
  ctl.maxPolarAngle = Math.PI * 0.485;
  ctl.minDistance = 24; ctl.maxDistance = 110;
  ctl.enablePan = false;
  ctl.autoRotate = !reduce; ctl.autoRotateSpeed = 0.45;
  renderer.domElement.addEventListener('pointerdown', () => { ctl.autoRotate = false; });

  // nebo: kupola s prijelazom od duboke plave do blage izmaglice na horizontu i toplim sjajem sunca
  const sunDir = new T.Vector3();
  sunDir.setFromSphericalCoords(1, T.MathUtils.degToRad(90 - 38), T.MathUtils.degToRad(200));
  const HAZE = 0xc6d9ea;
  {
    const sky = new T.Mesh(new T.SphereGeometry(1800, 32, 16), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false, toneMapped: false,
      uniforms: { sunDir: { value: sunDir.clone() }, hor: { value: new T.Color(HAZE) }, mid: { value: new T.Color(0x5a97d8) }, zen: { value: new T.Color(0x1650a6) } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform vec3 sunDir, hor, mid, zen; varying vec3 vW; void main(){ vec3 d = normalize(vW); float h = max(d.y, 0.0);' +
        ' vec3 c = mix(hor, mid, smoothstep(0.0, 0.22, h)); c = mix(c, zen, smoothstep(0.18, 0.85, h));' +
        ' float s = max(dot(d, normalize(sunDir)), 0.0); c += vec3(1.0, 0.78, 0.5) * (pow(s, 6.0) * 0.16 + pow(s, 90.0) * 0.45);' +
        ' gl_FragColor = vec4(c, 1.0); }'
    }));
    sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
    scene.fog = new T.Fog(HAZE, 85, 330);
  }
  if (T.RoomEnvironment) {
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture;
  }
  scene.add(new T.HemisphereLight(0xb4d3ff, 0x7b7f4a, 0.95));         // nebesko plavo punilo + topli odsjaj trave
  const sun = new T.DirectionalLight(0xffe4bd, 5.8);                  // toplo kasnopopodnevno sunce
  sun.target.position.set(-4, 0, 16); scene.add(sun.target);
  sun.position.copy(sun.target.position).addScaledVector(sunDir, 80);
  sun.castShadow = true;
  const SM = lowQ ? 1024 : 2048;
  sun.shadow.mapSize.set(SM, SM);
  sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -31, right: 31, top: 31, bottom: -31, near: 20, far: 150 });
  scene.add(sun);

  // ---------- proceduralne teksture ----------
  const canvasTex = (w, h, draw, rx, ry, srgb) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx || 1, ry || 1);
    if (srgb !== false) t.encoding = T.sRGBEncoding; t.anisotropy = ANISO; return t;
  };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const wrapPts = (w, h) => [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]];
  const blotches = (g, w, h, n, r0, r1, cl, cd, a0, a1) => {           // mekane mrlje koje se glatko ponavljaju
    for (let i = 0; i < n; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = rnd(r0, r1), a = rnd(a0, a1), c = Math.random() > 0.5 ? cl : cd;
      wrapPts(w, h).forEach(([dx, dy]) => {
        const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r);
      });
    }
  };
  const speckle = (g, w, h, base, n, amp, sz) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const v = (Math.random() - 0.5) * amp;
      g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(60,45,30,${-v})`;
      g.fillRect(Math.random() * w, Math.random() * h, sz, sz);
    }
  };
  // fina žbuka: sitno zrno, jamice, blage mrlje boje (tile ~4 m)
  const stuccoDraw = (base, lightRGB, darkRGB) => (g, w, h) => {
    speckle(g, w, h, base, 26000, 0.12, 1.6);
    blotches(g, w, h, 55, 40, 150, lightRGB, darkRGB, 0.02, 0.06);
    for (let i = 0; i < 3500; i++) { g.fillStyle = `rgba(70,55,40,${rnd(0.08, 0.2)})`; g.fillRect(Math.random() * w, Math.random() * h, rnd(1, 2.4), rnd(1, 2)); }
  };
  const stuccoT = canvasTex(512, 512, stuccoDraw('#f3ecde', '255,250,238', '150,125,95'));
  const stuccoWT = canvasTex(512, 512, stuccoDraw('#f4f1ea', '255,255,255', '140,130,115'));
  const stripeT = canvasTex(512, 512, stuccoDraw('#686c70', '170,175,180', '20,22,25'));
  // travnjak kao na fotografijama: sočna zelena trava, mekane mrlje, tisuće vlati; ista slika je i bump
  const drawGrass = (g, w, h, base, hueA, hueB, sat, lMin, lMax, soil) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 140, 30, 120, '200,230,120', '20,50,10', 0.08, 0.18);
    if (soil) for (let i = 0; i < 900; i++) {
      g.fillStyle = `hsla(${25 + Math.random() * 15},35%,${45 + Math.random() * 20}%,0.5)`;
      g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 2 + Math.random() * 3);
    }
    g.lineCap = 'round';
    for (let i = 0; i < 60000; i++) {
      const x = Math.random() * w, y = Math.random() * h, len = 2 + Math.random() * 5, ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
      g.strokeStyle = `hsla(${hueA + Math.random() * (hueB - hueA)},${sat}%,${lMin + Math.random() * (lMax - lMin)}%,0.7)`;
      g.lineWidth = 0.6 + Math.random() * 0.8;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); g.stroke();
    }
  };
  const grassT = canvasTex(1024, 1024, (g, w, h) => drawGrass(g, w, h, '#4c8a26', 78, 102, 62, 26, 52, false), 36, 36);
  const dryT = canvasTex(1024, 1024, (g, w, h) => drawGrass(g, w, h, '#5f6e32', 55, 90, 40, 24, 48, true), 22, 22);
  // opločnik kao na fotografiji parkinga: plavosiva mješavina pravokutnih kocki u vezu, fuge svjetlije (tile 2,4 m)
  const paveT = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#7d8083'; g.fillRect(0, 0, w, h);
    const u = w / 24; let y = 0;
    while (y < 24) {
      const rh = Math.random() < 0.5 ? 2 : 1; let x = -Math.floor(Math.random() * 3);
      const hh = Math.min(rh, 24 - y);
      while (x < 24) {
        const cw = [1, 2, 2, 3][Math.floor(Math.random() * 4)], l = 30 + Math.random() * 20, hue = 205 + Math.random() * 20;
        g.fillStyle = `hsl(${hue},${6 + Math.random() * 8}%,${l}%)`;
        g.fillRect(x * u + 1.5, y * u + 1.5, cw * u - 3, hh * u - 3);
        for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${rnd(0.03, 0.09)})`; g.fillRect(x * u + 2 + Math.random() * (cw * u - 5), y * u + 2 + Math.random() * (hh * u - 5), 2, 2); }
        x += cw;
      }
      y += hh;
    }
  });
  const asphaltT = canvasTex(256, 256, (g, w, h) => {
    speckle(g, w, h, '#3d4043', 14000, 0.28, 1.5);
    blotches(g, w, h, 25, 30, 90, '120,120,120', '10,10,10', 0.04, 0.1);
  });
  // vapnenac: redovi klesanih blokova s mortom, svaki blok svoje nijanse (tile 2 x 1 m)
  const stoneDraw = (g, w, h) => {
    g.fillStyle = '#9d9380'; g.fillRect(0, 0, w, h);
    const rows = 4, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh; let x = -Math.random() * 60; const ws = [];
      let tot = 0; while (tot < w) { const b = 110 + Math.random() * 110; ws.push(b); tot += b; }
      const k = (w + 0) / tot; let xx = 0;
      ws.forEach(b => {
        const bw = b * k, l = 68 + Math.random() * 12, hh = rh - 5;
        g.fillStyle = `hsl(${36 + Math.random() * 8},${22 + Math.random() * 12}%,${l}%)`; g.fillRect(xx + 2, y + 2.5, bw - 4, hh);
        const gr = g.createLinearGradient(0, y, 0, y + rh);
        gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(0.15, 'rgba(255,255,255,0)'); gr.addColorStop(0.8, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(70,55,35,0.28)');
        g.fillStyle = gr; g.fillRect(xx + 2, y + 2.5, bw - 4, hh);
        for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '90,70,45' : '255,250,235'},${rnd(0.08, 0.2)})`; g.fillRect(xx + 3 + Math.random() * (bw - 7), y + 3 + Math.random() * (hh - 2), rnd(1, 3), rnd(1, 2)); }
        xx += bw;
      });
    }
  };
  const stoneT = canvasTex(512, 256, stoneDraw);
  const slabT = canvasTex(256, 256, (g, w, h) => {                    // svijetle betonske ploče 60 x 60 cm
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      g.fillStyle = `hsl(36,${9 + Math.random() * 6}%,${80 + Math.random() * 6}%)`; g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124);
    }
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '80,70,60'},${rnd(0.04, 0.1)})`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
    g.fillStyle = 'rgba(110,100,88,0.75)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); g.fillRect(0, 126, w, 4); g.fillRect(126, 0, 4, h);
  });
  // crveni kupa kanalica: stupci pokrivnih i žljebnih crijepova, svaki crijep drugačiji; bump za dubinu
  const roofDraw = height => (g, w, h) => {
    const cols = 8, rows = 5, cw = w / cols, rh = h / rows;
    g.fillStyle = height ? '#303030' : '#8c3a22'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = c * cw, y = r * rh, cover = c % 2 === 1, l = 36 + Math.random() * 12 + (cover ? 4 : -2), hue = 11 + Math.random() * 10;
      const gr = g.createLinearGradient(x, 0, x + cw, 0);
      if (height) {
        gr.addColorStop(0, cover ? '#505050' : '#242424'); gr.addColorStop(0.5, cover ? '#f0f0f0' : '#5a5a5a'); gr.addColorStop(1, cover ? '#505050' : '#242424');
      } else {
        gr.addColorStop(0, `hsl(${hue},58%,${l - 14}%)`); gr.addColorStop(0.5, `hsl(${hue},${cover ? 66 : 56}%,${l + (cover ? 9 : 1)}%)`); gr.addColorStop(1, `hsl(${hue},58%,${l - 16}%)`);
      }
      g.fillStyle = gr; g.fillRect(x + 1, y, cw - 2, rh);
      if (!height) {
        if (Math.random() < 0.18) { g.fillStyle = `rgba(210,190,160,${rnd(0.08, 0.2)})`; g.fillRect(x + 4, y + rnd(0, rh * 0.5), cw - 8, rnd(10, 30)); }   // vremenski tragovi
        if (Math.random() < 0.08) { g.fillStyle = 'rgba(60,70,40,0.18)'; g.fillRect(x + 3, y + rnd(0, rh * 0.6), cw - 6, rnd(8, 24)); }
      }
      const sh = g.createLinearGradient(0, y + rh * 0.62, 0, y + rh);                // sjena donjeg preklopa
      sh.addColorStop(0, 'rgba(30,8,4,0)'); sh.addColorStop(1, height ? 'rgba(0,0,0,0.9)' : 'rgba(30,8,4,0.6)');
      g.fillStyle = sh; g.fillRect(x, y + rh * 0.62, cw, rh * 0.38);
    }
  };
  const tileT = canvasTex(512, 512, roofDraw(false), 34, 7);
  const tileB = canvasTex(512, 512, roofDraw(true), 34, 7, false);
  const shutterT = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#6f7477'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) { g.fillStyle = '#565b5e'; g.fillRect(0, y, w, 1.5); g.fillStyle = '#8f9497'; g.fillRect(0, y + 1.5, w, 1.5); g.fillStyle = '#7c8184'; g.fillRect(0, y + 3, w, 3); }
  });
  const glassT = canvasTex(32, 128, (g, w, h) => {                    // odraz neba u staklu: svjetliji gore, tamno dolje
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#6c8aa3'); gr.addColorStop(0.35, '#38505f'); gr.addColorStop(1, '#16212a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const foliageDraw = (base, hA, hB, lMin, lMax, sat) => (g, w, h) => {   // busenasta lisnata masa
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) {
      const x = Math.random() * w, y = Math.random() * h;
      g.fillStyle = `hsla(${hA + Math.random() * (hB - hA)},${sat}%,${lMin + Math.random() * (lMax - lMin)}%,0.65)`;
      g.beginPath(); g.ellipse(x, y, rnd(1.5, 4), rnd(3, 7), rnd(-0.4, 0.4), 0, 6.3); g.fill();
    }
  };
  const bushT = canvasTex(256, 256, foliageDraw('#4d7a24', 78, 104, 22, 46, 50), 2, 1);
  const cypT = canvasTex(256, 256, (g, w, h) => {
    foliageDraw('#2e4a22', 85, 110, 14, 30, 38)(g, w, h);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(10,25,10,${rnd(0.1, 0.25)})`; g.fillRect(Math.random() * w, 0, rnd(1, 3), h); }
  }, 3, 2);
  const lavT = canvasTex(128, 128, foliageDraw('#76876a', 80, 100, 38, 58, 12), 2, 1);
  const palmTrunkT = canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#8c7650'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 11) {
      g.strokeStyle = 'rgba(50,35,18,0.65)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, y + rnd(0, 3)); g.lineTo(w, y + rnd(0, 3)); g.stroke();
      g.strokeStyle = 'rgba(190,165,115,0.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, y + 4); g.lineTo(w, y + 4); g.stroke();
    }
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(40,28,15,${rnd(0.1, 0.3)})`; g.fillRect(Math.random() * w, Math.random() * h, 2, rnd(3, 9)); }
  }, 2, 1);
  // RGBA tekstura bez crnih rubova: prozirni pikseli dobiju boju lista, pa mipmape na daljini ne tamne
  const solid = (c, fill) => {
    const w = c.width, h = c.height, src = c.getContext('2d').getImageData(0, 0, w, h).data, out = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = ((h - 1 - y) * w + x) * 4, j = (y * w + x) * 4, a = src[j + 3];
      out[i] = a > 40 ? src[j] : fill[0]; out[i + 1] = a > 40 ? src[j + 1] : fill[1]; out[i + 2] = a > 40 ? src[j + 2] : fill[2]; out[i + 3] = a;
    }
    const t = new T.DataTexture(out, w, h, T.RGBAFormat); t.encoding = T.sRGBEncoding; t.generateMipmaps = true;
    t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = ANISO; t.needsUpdate = true; return t;
  };
  const frondC = canvasTex(192, 512, (g, w, h) => {                   // perasti list palme
    g.clearRect(0, 0, w, h); g.lineCap = 'round';
    const cx = w / 2;
    g.strokeStyle = '#5c7c33'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, h); g.lineTo(cx, 6); g.stroke();
    for (let y = h - 50; y > 8; y -= 4.2) {
      const t = (h - y) / h, Ln = (0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, t * 1.05))) * 92 + 8;
      [-1, 1].forEach(sd => {
        g.strokeStyle = `hsl(${rnd(84, 98)},${rnd(40, 52)}%,${rnd(26, 40)}%)`; g.lineWidth = rnd(2.2, 3.6);
        g.beginPath(); g.moveTo(cx, y); g.quadraticCurveTo(cx + sd * Ln * 0.6, y - Ln * 0.25, cx + sd * Ln * 0.92, y + Ln * 0.18 - Ln * 0.45); g.stroke();
      });
    }
  });
  const frondT = solid(frondC.image, [96, 128, 56]);
  const barkDraw = height => (g, w, h) => {                           // uzdužne pukotine kore, tile se glatko ponavlja po širini
    g.fillStyle = height ? '#9a9a9a' : '#8a8072'; g.fillRect(0, 0, w, h); g.lineCap = 'round';
    if (!height) blotches(g, w, h, 30, 30, 80, '170,160,140', '40,34,28', 0.06, 0.14);
    const n = 30;
    for (let i = 0; i < n; i++) {
      const x0 = (i + Math.random() * 0.6) / n * w, ph = Math.random() * 6, am = rnd(2, 6);
      for (let seg = 0; seg < 3; seg++) {
        const y0 = Math.random() * h, len = rnd(h * 0.25, h * 0.7);
        [0, w, -w].forEach(dx => {
          g.strokeStyle = height ? 'rgba(20,20,20,0.9)' : `rgba(44,38,31,${rnd(0.4, 0.7)})`; g.lineWidth = rnd(1.6, 3.6);
          g.beginPath();
          for (let y = 0; y <= len; y += 8) { const px = x0 + dx + Math.sin(y * 0.03 + ph) * am; y === 0 ? g.moveTo(px, y0 + y) : g.lineTo(px, y0 + y); }
          g.stroke();
          g.strokeStyle = height ? 'rgba(235,235,235,0.7)' : 'rgba(176,167,150,0.4)'; g.lineWidth = 1.4;
          g.beginPath();
          for (let y = 0; y <= len; y += 8) { const px = x0 + dx + 4 + Math.sin(y * 0.03 + ph) * am; y === 0 ? g.moveTo(px, y0 + y) : g.lineTo(px, y0 + y); }
          g.stroke();
        });
      }
    }
  };
  const barkT = canvasTex(256, 256, barkDraw(false), 2, 1.5);
  const barkB = canvasTex(256, 256, barkDraw(true), 2, 1.5, false);
  // lišće masline: sitni uski listovi, lice sivozeleno (#7d8a68), naličje srebrnasto (#9aa58a / #b5bda5)
  const leafTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); g.lineCap = 'round';
    const leafAt = (x, y, ang, L, Wd) => {
      const r = Math.random(), col = r < 0.4 ? [88, 13, 47] : r < 0.75 ? [82, 14, 59] : [76, 16, 70];
      g.save(); g.translate(x, y); g.rotate(ang);
      g.fillStyle = `hsl(${col[0] + rnd(-5, 5)},${col[1]}%,${col[2] + rnd(-6, 6)}%)`;
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.5, -Wd, L, 0); g.quadraticCurveTo(L * 0.5, Wd, 0, 0); g.fill();
      g.strokeStyle = 'rgba(235,238,215,0.35)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(0, 0); g.lineTo(L * 0.9, 0); g.stroke();
      g.restore();
    };
    for (let k = 0; k < 4; k++) {
      let x = 128 + rnd(-30, 30), y = 252, ang = -Math.PI / 2 + rnd(-0.55, 0.55);
      const len = rnd(130, 200), steps = 11;
      for (let i = 0; i < steps; i++) {
        const nx = x + Math.cos(ang) * len / steps, ny = y + Math.sin(ang) * len / steps;
        g.strokeStyle = '#5c5445'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
        if (i > 1) [-1, 1].forEach(sd => leafAt(nx, ny, ang + sd * rnd(0.6, 1.15), rnd(26, 40), rnd(3.2, 5)));
        x = nx; y = ny; ang += rnd(-0.12, 0.12);
      }
      leafAt(x, y, ang, rnd(26, 38), 4.2);
    }
    return solid(c, [128, 140, 106]);
  })();
  // meke sjene (lažna ambijentalna okluzija): točke, trake uz zid, pravokutnik oko zgrade
  const blobTex = canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.35, 'rgba(0,0,0,0.62)'); gr.addColorStop(0.7, 'rgba(0,0,0,0.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const stripTex = canvasTex(8, 64, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.35, 'rgba(0,0,0,0.75)'); gr.addColorStop(0.65, 'rgba(0,0,0,0.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const bw0 = 16 + 5, bh0 = 11 + 5 + 1.4;                             // ploha sjene oko zgrade
  const rectTex = canvasTex(256, 256, (g, w, h) => {
    g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 30; g.shadowOffsetX = 2000;
    g.fillStyle = '#000'; g.fillRect(2.5 / bw0 * w - 2000, 2.5 / bh0 * h, 16 / bw0 * w, 12.4 / bh0 * h);
  });
  [blobTex, stripTex, rectTex].forEach(t => { t.wrapS = t.wrapT = T.ClampToEdgeWrapping; });

  // ---------- materijali ----------
  const M = (o) => new T.MeshStandardMaterial(Object.assign({ roughness: 0.9, envMapIntensity: 0.5 }, o));
  // prljavština pri tlu (tamnije do ~1 m visine) na fasadama; makro varijacije boje na travi
  const vWP = (s, frag) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <map_fragment>', '#include <map_fragment>\n' + frag);
  };
  const dirtHook = s => vWP(s, 'float dk = 1.0 - 0.3 * (1.0 - smoothstep(0.0, 1.2, vWP.y)) * (0.75 + 0.25 * sin(vWP.x * 7.0 + vWP.z * 5.0)); diffuseColor.rgb *= dk * mix(vec3(1.0), vec3(0.93, 0.9, 0.84), 1.0 - smoothstep(0.0, 0.7, vWP.y));');
  const grassHook = s => vWP(s, 'float n1 = sin(vWP.x * 0.21 + 1.7) * sin(vWP.z * 0.19) + sin(vWP.x * 0.07 - vWP.z * 0.11) * 1.2 + sin(vWP.x * 0.43 + vWP.z * 0.37) * 0.4; diffuseColor.rgb *= (1.0 + n1 * 0.08) * vec3(0.93, 0.95, 0.9); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.1, 1.0, 0.78), smoothstep(0.6, 1.8, n1) * 0.5);');
  const withTile = (m, tu, tv) => { m.userData.tile = [tu, tv]; return m; };
  const mat = {
    wall: withTile(M({ map: stuccoT, bumpMap: stuccoT, bumpScale: 0.12 }), 4, 4),
    stripe: withTile(M({ map: stripeT, bumpMap: stripeT, bumpScale: 0.12 }), 4, 4),
    white: withTile(M({ map: stuccoWT, bumpMap: stuccoWT, bumpScale: 0.1, roughness: 0.8 }), 4, 4),
    frame: M({ color: 0x2f3437, roughness: 0.42, metalness: 0.65, envMapIntensity: 0.9 }),
    glassWin: withTile(new T.MeshPhysicalMaterial({ color: 0xffffff, map: glassT, roughness: 0.05, metalness: 0.2, envMapIntensity: 1.7 }), 3, 2.4),
    rail: new T.MeshPhysicalMaterial({ color: 0x31505f, roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.6, envMapIntensity: 1.8, side: T.DoubleSide, depthWrite: false }),
    shutter: withTile(M({ map: shutterT, roughness: 0.55, metalness: 0.35 }), 0.5, 0.5),
    roof: M({ map: tileT, bumpMap: tileB, bumpScale: 2.2, roughness: 0.72, envMapIntensity: 0.3 }),
    ac: M({ color: 0xf2f2ef, roughness: 0.45 }),
    lav: M({ map: lavT, color: 0xffffff, roughness: 0.9, envMapIntensity: 0.2 }),
    line: M({ color: 0xf2f2f2, roughness: 0.65 }),
    gutter: M({ color: 0x2a2c2e, roughness: 0.45, metalness: 0.6, envMapIntensity: 0.8 }),
    grass: M({ map: grassT, bumpMap: grassT, bumpScale: 0.035, roughness: 0.95 }),
    dry: M({ map: dryT, bumpMap: dryT, bumpScale: 0.04, roughness: 1 }),
    pave: withTile(M({ map: paveT, bumpMap: paveT, bumpScale: 0.4, roughness: 0.8 }), 2.4, 2.4),
    asphalt: withTile(M({ map: asphaltT, bumpMap: asphaltT, bumpScale: 0.5, roughness: 0.95 }), 3, 3),
    stone: withTile(M({ map: stoneT, bumpMap: stoneT, bumpScale: 1.2, roughness: 0.92 }), 2, 1),
    tiles: withTile(M({ map: slabT, bumpMap: slabT, bumpScale: 0.3, roughness: 0.6 }), 1.2, 1.2),
    lamp: new T.MeshBasicMaterial({ color: 0xfff4d6 }),
    door: M({ color: 0x33383b, roughness: 0.4, metalness: 0.5 }),
  };
  mat.wall.onBeforeCompile = mat.stripe.onBeforeCompile = mat.white.onBeforeCompile = dirtHook;
  mat.grass.onBeforeCompile = mat.dry.onBeforeCompile = grassHook;
  // UV kutije u metrima, da tekstura ima stvarno mjerilo na svakoj plohi
  const boxUV = (geo, w, h, d, tile) => {
    const uv = geo.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
      const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tile[0], uv.getY(i) * dims[f][1] / tile[1]);
    }
  };
  const box = (w, h, d, m, x, y, z, parent, cast = true) => {
    const geo = new T.BoxGeometry(w, h, d);
    if (m.userData.tile) boxUV(geo, w, h, d, m.userData.tile);
    const b = new T.Mesh(geo, m);
    b.position.set(x, y, z); b.castShadow = cast; b.receiveShadow = true;
    (parent || scene).add(b); return b;
  };

  // ---------- meke sjene na tlu (dekorativno, ne mijenja raspored) ----------
  const decalMat = (map, op) => new T.MeshBasicMaterial({ map, transparent: true, opacity: op, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const DY = 0.09;
  const stripDecal = (cx, cz, len, alongX) => {
    const m = new T.Mesh(new T.PlaneGeometry(len + 0.9, 1.9), decalMat(stripTex, 0.5));
    m.rotation.set(-Math.PI / 2, 0, alongX ? 0 : Math.PI / 2); m.position.set(cx, DY, cz); m.userData.deco = true; m.renderOrder = 1; scene.add(m);
  };
  const blobsDense = [], blobsSoft = [];                               // [x, z, promjer]

  // teren
  const ground = new T.Mesh(new T.PlaneGeometry(400, 400), mat.grass);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // sjever svake zgrade (gdje su klime): cesta 3 m, zatim 12 parkirnih mjesta, zatim kameni zid
  const RS = 3, PD = 5, PW = 2.3, PX0 = -13.7, D0 = 11 / 2;          // D0 = pola dubine zgrade
  const XW = -14, XE = PX0 + 12 * PW + 0.3, ZS = 41;                 // zapadni, istočni i južni zid parcele
  const lot = faceZ => {                                             // faceZ = sjeverno pročelje zgrade
    const PZ = faceZ - RS - PD / 2, WZ = faceZ - RS - PD - 0.3;
    box(XE - XW + 4, 0.06, RS, mat.asphalt, (XW + XE + 4) / 2, 0.03, faceZ - RS / 2, scene, false); // cesta, izlaz na istok
    box(12 * PW, 0.06, PD, mat.pave, PX0 + 6 * PW, 0.035, PZ, scene, false);
    for (let k = 0; k <= 12; k++) box(0.12, 0.02, PD - 0.3, mat.line, PX0 + k * PW, 0.075, PZ - 0.15, scene, false);
    box(XE - XW + 0.6, 1.15, 0.6, mat.stone, (XW + XE) / 2, 0.58, WZ); // zid iza parkinga
    stripDecal((XW + XE) / 2, WZ, XE - XW + 0.6, true);
    return { road: [faceZ - RS, faceZ], wall: WZ };
  };
  const lotB = lot(-D0), lotA = lot(24 - D0);
  const WZ = lotB.wall;                                              // najsjeverniji zid parcele
  // kameni zid od vapnenca uz rub parcele (kao na fotografiji)
  const wallZ = (x, z0, z1) => { box(0.6, 1.15, z1 - z0, mat.stone, x, 0.58, (z0 + z1) / 2); stripDecal(x, (z0 + z1) / 2, z1 - z0, false); };
  wallZ(XW, WZ, ZS);
  box(XE - XW + 0.6, 1.15, 0.6, mat.stone, (XW + XE) / 2, 0.58, ZS);
  stripDecal((XW + XE) / 2, ZS, XE - XW + 0.6, true);
  // istočni zid, isti kao okolo, s prolazima samo za dvije ceste
  wallZ(XE, WZ, lotB.road[0]); wallZ(XE, lotB.road[1], lotA.road[0]); wallZ(XE, lotA.road[1], ZS);

  // ---------- vegetacija ----------
  const leaf = (c, extra) => M(Object.assign({ color: c, roughness: 0.85, envMapIntensity: 0.2 }, extra));
  const bushM = leaf(0xffffff, { map: bushT, bumpMap: bushT, bumpScale: 1.5 });
  const cypressM = leaf(0xffffff, { map: cypT, bumpMap: cypT, bumpScale: 2 });
  // lagani vjetar: njihanje listova proporcionalno visini lista na pločici (isključeno uz reduced motion)
  const windU = { value: 0 };
  const windHook = amp => s => {
    s.uniforms.uTime = windU;
    // mipmapirani alfa kanal bi izbrisao sitno lišće na daljini: prag alfe se spušta s udaljenošću
    s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', 'float aT = mix(0.5, 0.1, smoothstep(22.0, 70.0, length(vViewPosition))); if (diffuseColor.a < aT) discard;');
    s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      vec3 wp = instanceMatrix[3].xyz;
      #else
      vec3 wp = vec3(0.0);
      #endif
      float ph = uTime * 1.5 + wp.x * 0.35 + wp.z * 0.28 + wp.y * 0.5;
      transformed.x += (sin(ph) + 0.5 * sin(ph * 2.3 + wp.z)) * ${amp} * uv.y;
      transformed.z += cos(ph * 0.9 + 1.0) * ${amp} * 0.7 * uv.y;`);
  };
  // neravnomjerna površina grma/lavande: pomak vrhova po šumu; normale ostaju glatke
  const lump = (geo, amp, f) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = Math.sin(x * f + 1.3) * Math.sin(y * f * 1.1 + 0.7) * Math.sin(z * f * 0.9 + 2.1) + 0.5 * Math.sin((x + z) * f * 2.3);
      const k = 1 + amp * n; p.setXYZ(i, x * k, y * k, z * k);
    }
  };
  const blob = (r, m, x, y, z, sy = 0.85) => {
    const geo = new T.IcosahedronGeometry(r, 2); lump(geo, 0.12, 4 / r);
    const s = new T.Mesh(geo, m); s.position.set(x, y, z); s.scale.y = sy; s.castShadow = true; s.receiveShadow = true; scene.add(s); return s;
  };

  // ---- masline: kvrgavo uvijeno deblo koje se dijeli u krive grane, otvorena prozirna krošnja od sitnih čuperaka lišća ----
  const mul32 = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const barkM = M({ map: barkT, bumpMap: barkB, bumpScale: 1.4, roughness: 1, envMapIntensity: 0.15, color: 0xe6dccf });
  const leafM = M({ map: leafTex, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.7, envMapIntensity: 0.55 });
  leafM.onBeforeCompile = windHook('0.07');
  const leafDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: leafTex, alphaTest: 0.35 });
  const leafGeo = new T.PlaneGeometry(1, 1); leafGeo.translate(0, 0.5, 0);
  const tubeGeo = (curve, segs, rs, radFn) => {                       // cijev uz krivulju s promjenjivim, rebrastim presjekom
    const fr = curve.computeFrenetFrames(segs, false), pos = [], uvs = [], idx = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, P = curve.getPointAt(t), N = fr.normals[i], B = fr.binormals[i];
      for (let j = 0; j <= rs; j++) {
        const th = j / rs * Math.PI * 2, r = radFn(t, th), c = Math.cos(th), s = Math.sin(th);
        pos.push(P.x + (N.x * c + B.x * s) * r, P.y + (N.y * c + B.y * s) * r, P.z + (N.z * c + B.z * s) * r);
        uvs.push(j / rs, t * curve.getLength() * 0.5);
      }
    }
    for (let i = 0; i < segs; i++) for (let j = 0; j < rs; j++) {
      const a = i * (rs + 1) + j, b = a + rs + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const barkParts = [], cards = [], treeLog = [];
  const oliveTree = (x, z, s = 1) => {
    const R = mul32(Math.floor(x * 977 + z * 131) + 12345), sr = (a, b) => a + R() * (b - a);
    const W3 = v => new T.Vector3(x + v.x * s, v.y * s, z + v.z * s);
    const rv = k => new T.Vector3(sr(-1, 1) * k, sr(-0.6, 0.6) * k, sr(-1, 1) * k);
    const top = sr(1.1, 1.4), lx = sr(-0.15, 0.15), lz = sr(-0.15, 0.15), ph = sr(0, 6.28);
    // deblo: S-zavoj i spiralna uvijenost, proširenje pri tlu, žljebovi i kvrge
    const tp = [];
    for (let k = 0; k <= 6; k++) {
      const t = k / 6, a = t * 6.5 + ph;
      tp.push(W3(new T.Vector3(lx * t + 0.075 * Math.sin(a) * Math.min(1, t * 3), top * t, lz * t + 0.075 * Math.cos(a) * Math.min(1, t * 3))));
    }
    const trunk = new T.CatmullRomCurve3(tp), kn = [sr(0.2, 0.4), sr(0.5, 0.8)];
    const ph1 = sr(0, 6.28), ph2 = sr(0, 6.28);
    const bumps = (t, th, r0) => 1 + 0.1 * Math.sin(4 * th + t * 6 + ph1) + 0.07 * Math.sin(7 * th - t * 9 + ph2) + kn.reduce((q, c) => q + 0.14 * Math.exp(-Math.pow((t - c) / 0.07, 2)) * (0.6 + 0.4 * Math.sin(3 * th + c * 10)), 0);
    barkParts.push(tubeGeo(trunk, 16, 10, (t, th) => s * (0.2 + 0.07 * (1 - t)) * bumps(t, th) * (1 + 0.55 * Math.exp(-t / 0.1))));
    const anchors = [];
    const branch = (p, d, len, r0, r1, depth, rs) => {
      const n = depth === 0 ? 5 : 3, pts = [p.clone()], dirs = [d.clone()];
      let cur = p.clone(), dir = d.clone();
      for (let k = 1; k <= n; k++) {
        dir.add(rv(depth === 0 ? 0.45 : 0.55)); dir.y += depth === 0 ? -0.09 : (depth === 1 ? -0.03 : -0.06); dir.normalize();
        cur = cur.clone().addScaledVector(dir, len / n); pts.push(cur.clone()); dirs.push(dir.clone());
      }
      const kp = sr(0, 6.28), cv = new T.CatmullRomCurve3(pts.map(W3));
      barkParts.push(tubeGeo(cv, n * 3, rs, (t, th) => s * (r0 + (r1 - r0) * Math.pow(t, 0.8)) * (1 + 0.14 * Math.sin(3 * th + t * 8 + kp) + 0.1 * Math.sin(t * 17 + kp * 2))));
      const kids = (at, cnt, l0, l1, side) => {
        for (let q = 0; q < cnt; q++) {
          const dd = dirs[at].clone().add(rv(0.85)); dd.y += 0.15; dd.normalize();
          const sd = new T.Vector3().crossVectors(dirs[at], new T.Vector3(0, 1, 0)).normalize().multiplyScalar(side * (q ? -1 : 1) * 0.7);
          dd.add(sd).normalize();
          branch(pts[at], dd, sr(l0, l1), r1 * 1.25, r1 * 0.5, depth + 1, 4);
        }
      };
      if (depth === 0) { kids(2, 1, 0.8, 1.3, 1); kids(3, 1, 0.7, 1.1, -1); kids(n, 3, 0.8, 1.2, 1); }
      else if (depth === 1) { kids(2, 1, 0.45, 0.8, 1); kids(n, 2, 0.5, 0.85, 1); }
      for (let k = 1; k <= n; k++) if (depth >= 1) anchors.push({ p: pts[k], d: dirs[k], dep: depth });
    };
    const nL = 4 + (R() < 0.4 ? 1 : 0);
    for (let i = 0; i < nL; i++) {
      const a = i / nL * Math.PI * 2 + sr(-0.4, 0.4), pit = i === 0 ? 1.15 : sr(0.7, 1.05), tf = i === 0 ? 1 : sr(0.6, 0.95);
      const bp = trunk.getPointAt(tf); const lp = new T.Vector3((bp.x - x) / s, bp.y / s, (bp.z - z) / s);
      branch(lp, new T.Vector3(Math.cos(a) * Math.cos(pit), Math.sin(pit), Math.sin(a) * Math.cos(pit)), sr(2.1, 2.6), 0.14, 0.055, 0, 7);
    }
    // čuperci lišća oko vrhova grana; unutrašnjost je tamnija i rjeđa, rubovi svjetliji i prozračniji
    const q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), c0 = new T.Vector3(0, top + 1.2, 0);
    anchors.forEach(an => {
      const cnt = (an.dep === 1 ? 3 : 2) + (s < 0.8 ? 1 : 0);
      for (let k = 0; k < cnt; k++) {
        if (lowQ && R() < 0.35) continue;
        const dd = an.d.clone().add(rv(0.7)); dd.y -= 0.15; dd.normalize();
        q.setFromUnitVectors(up, dd);
        q.multiply(new T.Quaternion().setFromAxisAngle(up, sr(0, 6.28)));
        const pos = an.p.clone().add(rv(0.22));
        const dist = pos.distanceTo(c0), sh = 0.6 + 0.4 * Math.min(1, dist / 2.0);
        cards.push({ p: W3(pos), q: q.clone(), sc: s * sr(0.8, 1.2) * (s < 0.8 ? 1.3 : 1), sh: sh * sr(0.88, 1.0), tint: sr(-0.05, 0.05) });
      }
    });
    treeLog.push([x, z, s]); blobsDense.push([x, z, 1.5 * s]); blobsSoft.push([x, z, 4.6 * s]);
  };
  const finalizeOlives = () => {
    // jedna spojena mreža za sve kore i jedan InstancedMesh za sve listove (malo poziva crtanja)
    let nv = 0, ni = 0; barkParts.forEach(g => { nv += g.attributes.position.count; ni += g.index.count; });
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new Uint32Array(ni);
    let vo = 0, io = 0;
    barkParts.forEach(g => {
      P.set(g.attributes.position.array, vo * 3); N.set(g.attributes.normal.array, vo * 3); U.set(g.attributes.uv.array, vo * 2);
      for (let i = 0; i < g.index.count; i++) I[io + i] = g.index.array[i] + vo;
      vo += g.attributes.position.count; io += g.index.count; g.dispose();
    });
    const bg = new T.BufferGeometry();
    bg.setAttribute('position', new T.BufferAttribute(P, 3)); bg.setAttribute('normal', new T.BufferAttribute(N, 3)); bg.setAttribute('uv', new T.BufferAttribute(U, 2)); bg.setIndex(new T.BufferAttribute(I, 1));
    const bm = new T.Mesh(bg, barkM); bm.castShadow = bm.receiveShadow = true; bm.frustumCulled = false; bm.userData.tree = true; scene.add(bm);
    const im = new T.InstancedMesh(leafGeo, leafM, cards.length);
    im.customDepthMaterial = leafDepth; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.userData.tree = true;
    const mtx = new T.Matrix4(), col = new T.Color(), sc = new T.Vector3();
    cards.forEach((c, i) => {
      sc.set(c.sc, c.sc, c.sc); mtx.compose(c.p, c.q, sc); im.setMatrixAt(i, mtx);
      im.setColorAt(i, col.setRGB(c.sh * (1 + c.tint), c.sh, c.sh * (1 - c.tint)));
    });
    scene.add(im);
  };
  const olive = (x, z, s = 1) => oliveTree(x, z, 0.6 * s);          // mlade masline u vrtu

  // ---- palma: prstenasto deblo i perasti listovi (jedan InstancedMesh po palmi) ----
  const palmTrunkM = M({ map: palmTrunkT, bumpMap: palmTrunkT, bumpScale: 2, roughness: 1 });
  const palmFrondM = M({ map: frondT, alphaTest: 0.4, side: T.DoubleSide, roughness: 0.6, envMapIntensity: 0.5 });
  palmFrondM.onBeforeCompile = windHook('0.05');
  const palmDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: frondT, alphaTest: 0.4 });
  const fg = new T.PlaneGeometry(0.9, 2.4, 2, 8);
  fg.translate(0, 1.2, 0);
  { const pos = fg.attributes.position; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); pos.setZ(i, -0.12 * y * y); } fg.computeVertexNormals(); }
  const palm = (x, z) => {
    const t = new T.Mesh(new T.CylinderGeometry(0.28, 0.42, 1.4, 10), palmTrunkM);
    t.position.set(x, 0.7, z); t.castShadow = true; t.receiveShadow = true; scene.add(t);
    const im = new T.InstancedMesh(fg, palmFrondM, 16), d = new T.Object3D(), col = new T.Color();
    for (let i = 0; i < 16; i++) {
      d.position.set(x, 1.35, z); d.rotation.set(0, i / 16 * Math.PI * 2, 0); d.rotateX(0.75 + (i % 2) * 0.35); d.updateMatrix();
      im.setMatrixAt(i, d.matrix); im.setColorAt(i, col.setScalar(0.82 + (i % 3) * 0.1));
    }
    im.customDepthMaterial = palmDepth; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
    blobsDense.push([x, z, 1.4]); blobsSoft.push([x, z, 4]);
  };
  const bush = (x, z, r = 0.6) => { blob(r, bushM, x, r * 0.7, z); blob(r * 0.7, bushM, x + r * 0.6, r * 0.6, z + 0.2); blobsDense.push([x, z, r * 3.4]); };
  // čempres: isti stožac, ali s kolumnarnom, nepravilnom siluetom i busenastom teksturom
  const cypGeo = (() => {
    const g = new T.ConeGeometry(0.45, 3.4, 12, 10), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), tt = (y + 1.7) / 3.4;
      const r = Math.hypot(x, z); if (r < 1e-4) continue;
      const full = 0.62 * (1 - tt) + 0.38 * (1 - tt * tt * tt), cone = 1 - tt;
      const k = (full / Math.max(cone, 1e-3)) * (1 + 0.1 * Math.sin(Math.atan2(z, x) * 5 + y * 3.2) * Math.sin(y * 2.3 + 1));
      p.setXYZ(i, x * Math.min(k, 1.5), y, z * Math.min(k, 1.5));
    }
    return g;
  })();
  const cypress = (x, z) => { const c = new T.Mesh(cypGeo, cypressM); c.position.set(x, 1.7, z); c.castShadow = true; c.receiveShadow = true; scene.add(c); blobsDense.push([x, z, 1.7]); };

  // maslinik iza zapadnog zida: dva reda stabala starih oko 15 godina (razmak ~6 m), na travnato-zemljanom tlu
  {
    const floor = new T.Mesh(new T.PlaneGeometry(18, 66), mat.dry);
    floor.rotation.x = -Math.PI / 2; floor.position.set(XW - 0.3 - 9, 0.012, (WZ + ZS) / 2); floor.receiveShadow = true; scene.add(floor);
    [XW - 4.5, XW - 10.5].forEach((rx, r) => {
      for (let z = WZ + 3 + r * 3; z < ZS - 1; z += 6) oliveTree(rx + rnd(-0.4, 0.4), z + rnd(-0.5, 0.5), rnd(0.92, 1.1));
    });
  }
  // zgrada (ista za A i B)
  const W = 16, D = 11, H = 3, N = 3.4; // N = dubina kutne lođe
  const LE = 5.2, LWst = 3.6;           // širina lođe: jugoistok (široka), jugozapad (uža)
  function windowAt(parent, x, y, z, w, h, axis, shutterPart = 0.45) {
    const g = new T.Group(); g.position.set(x, y, z); parent.add(g);
    box(...(axis === 'z' ? [w, h, 0.12] : [0.12, h, w]), mat.frame, 0, 0, 0, g, false);
    box(...(axis === 'z' ? [w - 0.14, h - 0.14, 0.14] : [0.14, h - 0.14, w - 0.14]), mat.glassWin, 0, 0, 0, g, false);
    const sh = h * shutterPart;
    box(...(axis === 'z' ? [w - 0.1, sh, 0.16] : [0.16, sh, w - 0.1]), mat.shutter, 0, h / 2 - sh / 2 - 0.05, 0, g, false);
    return g;
  }
  const bldDecals = [];
  function building(isB) {
    const root = new T.Group(); scene.add(root);
    const floors = [], units = {};
    for (let lv = 0; lv < 3; lv++) {
      const g = new T.Group(); g.userData.base = lv * H; g.position.y = lv * H; root.add(g); floors.push(g);
      const shell = new T.Group(); g.add(shell); g.userData.shell = shell;
      const cy = H / 2;
      // zidovi s izrezanim kutnim lođama: široka na jugoistoku, uža na jugozapadu (prema fotografiji)
      const LWo = s => s > 0 ? LE : LWst;
      box(W - LE - LWst, H, D, mat.wall, (LWst - LE) / 2, cy, 0, shell);
      box(LWst, H, D - N, mat.wall, -W / 2 + LWst / 2, cy, -N / 2, shell);
      box(LE, H, D - N, mat.wall, W / 2 - LE / 2, cy, -N / 2, shell);
      // tamni antracit pojas
      box(0.05, H, 2.6, mat.stripe, -W / 2 - 0.03, cy, -1.4, shell);          // zapad: središnji tamni pojas
      box(6.6, H, 0.05, mat.stripe, 0, cy, -D / 2 - 0.03, shell);           // sjever: široka tamna ploha
      box(0.05, H, 1.6, mat.stripe, W / 2 + 0.03, cy, -1.0, shell);           // istok: tamni pojas (jug ga nema)
      // prozori s roletama
      const wy = lv === 0 ? 1.25 : 1.5, wh = lv === 0 ? 2.1 : 1.6;
      // jug: dva stupca velikih prozora između lođa (u prizemlju visoka vrata-prozori)
      [-W / 2 + LWst + 2.4, -W / 2 + LWst + 4.8].forEach(x => windowAt(shell, x, lv === 0 ? 1.2 : 1.45, D / 2 + 0.02, 1.4, lv === 0 ? 2.3 : 1.9, 'z', lv === 0 ? 0.95 : 0.45));
      // sjever: po dva prozora u tamnoj plohi
      if (lv > 0) [-1.9, 1.9].forEach(x => windowAt(shell, x, 1.55, -D / 2 - 0.04, 0.75, 0.75, 'z', 0.2));
      else windowAt(shell, 1.9, 1.55, -D / 2 - 0.04, 0.75, 0.75, 'z', 0.2);
      // zapad: prozori s roletama u bijelom dijelu, mali prozor u tamnom pojasu
      windowAt(shell, -W / 2 - 0.02, wy, 2.2, 1.2, wh, 'x', 0.55);
      windowAt(shell, -W / 2 - 0.04, 1.6, -1.4, 0.6, 0.85, 'x', 0.15);
      windowAt(shell, -W / 2 - 0.02, lv === 0 ? 1.1 : 1.5, -3.9, 1.0, lv === 0 ? 2.2 : 1.3, 'x', 0.7);
      // istok (prema fotografiji, od juga prema sjeveru): visoki uski prozor (u prizemlju vrata),
      // tamni pojas s malim prozorom, široki prozor, pa puni zid do sjevernog ugla
      if (!(isB && lv === 0)) windowAt(shell, W / 2 + 0.02, lv === 0 ? 1.15 : 1.4, 0.9, 0.9, lv === 0 ? 2.2 : 1.9, 'x', lv === 0 ? 0.95 : 0.5);
      windowAt(shell, W / 2 + 0.04, 1.6, -1.0, 0.6, 0.85, 'x', 0.15);
      windowAt(shell, W / 2 + 0.02, lv === 0 ? 1.55 : 1.5, -3.3, 1.2, lv === 0 ? 1.3 : 1.7, 'x', 0.5);
      // velike staklene stijene prema lođama
      [-1, 1].forEach(s => {
        const LW = LWo(s);
        windowAt(shell, s * (W / 2 - LW) - s * 0.02, 1.25, D / 2 - N + 1.6, 2.2, 2.3, 'x', 0.15);
        windowAt(shell, s * (W / 2 - LW / 2), 1.25, D / 2 - N - 0.02, Math.min(2.4, LW - 0.8), 2.3, 'z', 0.15);
      });
      // kutne lođe na jugu: ploča izlazi samo prema jugu, a bočno završava u ravnini s pročeljem
      [-1, 1].forEach(s => {
        const P = 1.4, LX = LWo(s), LZ = N + P, cx = s * (W / 2 - LX / 2), cz = D / 2 - N + LZ / 2;
        // na katovima debela bijela ploča (oko 0,9 m) ispod staklene ograde, kao na fotografiji
        if (lv > 0) box(LX, 0.9, LZ, mat.white, cx, -0.11, cz, g); else box(LX, 0.34, LZ, mat.white, cx, 0.17, cz, g);
        if (lv > 0) {
          // tamno staklo bez okvira, sjedi na ploči i spaja se sa zidovima:
          // sprijeda cijelom širinom, na vanjskom boku cijelom dubinom (od kraja bočnog zida),
          // a na unutarnjem boku od južnog pročelja do prednjeg ruba
          const gy = 0.34 + 0.5, gt = 0.34 + 1.0, e = 0.06, zf = D / 2 + P - e;
          const xo = s * (W / 2 - e), xi = s * (W / 2 - LX + e), z0 = D / 2 - N;
          const pane = (x0, z0_, x1, z1) => {
            const len = Math.hypot(x1 - x0, z1 - z0_), alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0_);
            box(alongX ? len : 0.025, 1.0, alongX ? 0.025 : len, mat.rail, (x0 + x1) / 2, gy, (z0_ + z1) / 2, g, false);
            box(alongX ? len + 0.03 : 0.045, 0.035, alongX ? 0.045 : len + 0.03, mat.frame, (x0 + x1) / 2, gt, (z0_ + z1) / 2, g, false);
          };
          pane(xi, zf, xo, zf);          // prednje staklo
          pane(xo, z0, xo, zf);          // vanjski bok, od zida do prednjeg ruba
          pane(xi, D / 2, xi, zf);       // unutarnji bok, od pročelja do prednjeg ruba
        } else {
          box(LX + 1.2, 0.04, LZ + 1.2, mat.tiles, cx + s * 0.6, 0.36, cz + 0.6, g, false);
        }
        const lamp = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 0.02, 16), mat.lamp);
        lamp.position.set(cx, H - 0.05, cz - 0.4); g.add(lamp);
      });
      // stanovi (vidljivi u presjeku)
      if (isB) ['zapad', 'istok'].forEach(side => {
        const u = ZB.U.find(v => v.lv === lv && v.side === side);
        const m = new T.Mesh(new T.BoxGeometry(W / 2 - 0.4, H - 0.6, D - 0.5),
          new T.MeshStandardMaterial({ color: 0x17b0a7, roughness: 0.6, envMapIntensity: 0.3 }));
        m.position.set((side === 'zapad' ? -1 : 1) * W / 4, H / 2, 0);
        m.castShadow = true; m.visible = false; m.userData.id = u.id; g.add(m); units[u.id] = m;
      });
    }
    // krov: duboka bijela streha, tamni oluk, plitki četverostrešni krov
    const roofG = new T.Group(); roofG.userData.base = 3 * H; roofG.position.y = 3 * H; root.add(roofG);
    box(W + 2.6, 0.42, D + 2.6, mat.white, 0, 0.21, 0, roofG);
    box(W + 2.75, 0.16, 0.08, mat.gutter, 0, 0.36, (D + 2.7) / 2, roofG);
    box(W + 2.75, 0.16, 0.08, mat.gutter, 0, 0.36, -(D + 2.7) / 2, roofG);
    box(0.08, 0.16, D + 2.75, mat.gutter, (W + 2.7) / 2, 0.36, 0, roofG);
    box(0.08, 0.16, D + 2.75, mat.gutter, -(W + 2.7) / 2, 0.36, 0, roofG);
    // krovište pokriva cijelu ploču do vanjskog ruba strehe (nagib isti kao prije: 2.3 / (D+2.5)/2)
    const RH = 2.3 * (D + 2.6) / (D + 2.5), RHX = (W + 2.6) / 2, RHZ = (D + 2.6) / 2;
    const roofGeo = new T.ConeGeometry(1, RH, 4, 1); roofGeo.rotateY(Math.PI / 4);
    const roof = new T.Mesh(roofGeo, mat.roof);
    roof.scale.set(RHX / Math.SQRT1_2, 1, RHZ / Math.SQRT1_2);
    roof.position.y = 0.42 + RH / 2; roof.castShadow = true; roof.receiveShadow = true; roofG.add(roof);
    // tri dimnjaka sa šeširićem (visina prati površinu krova)
    [[-3.4, -1.2], [0.8, 0.6], [4.2, -0.8]].forEach(([x, z]) => {
      const ry = 0.42 + RH * (1 - Math.max((Math.abs(x) - 0.35) / RHX, (Math.abs(z) - 0.35) / RHZ, 0));
      const top = ry + 0.95, bot = 0.4;
      box(0.7, top - bot, 0.7, mat.white, x, (top + bot) / 2, z, roofG);
      box(0.95, 0.12, 0.95, mat.gutter, x, top + 0.06, z, roofG);
      box(0.5, 0.22, 0.5, mat.white, x, top + 0.23, z, roofG);
    });
    // olučne vertikale na uglovima
    [[-W / 2 - 0.08, D / 2 - N - 0.1], [-W / 2 - 0.08, -D / 2 + 0.1], [W / 2 + 0.08, -D / 2 + 0.1], [W / 2 + 0.08, D / 2 - N - 0.1], [-W / 2 + LWst + 0.1, D / 2 + 0.1]].forEach(([x, z]) => {
      const pipe = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 9.3, 8), mat.gutter);
      pipe.position.set(x, 4.65, z); pipe.castShadow = true; root.add(pipe);
    });
    // sjever: tamna nadstrešnica sa 6 klima jedinica iznad ulaza u prizemlju
    box(6.2, 0.14, 1.2, mat.gutter, 0, 2.7, -D / 2 - 0.6, root);
    for (let i = 0; i < 6; i++) {
      const x = -2.5 + i;
      box(0.82, 0.55, 0.32, mat.ac, x, 3.06, -D / 2 - 0.5, root);
      const fan = new T.Mesh(new T.CircleGeometry(0.19, 16), mat.gutter);
      fan.position.set(x + 0.13, 3.06, -D / 2 - 0.67); fan.rotation.y = Math.PI; root.add(fan);
    }
    if (!isB) { box(1.1, 2.3, 0.1, mat.door, -1.2, 1.15, -D / 2 - 0.06, root); box(1.4, 0.1, 0.06, mat.frame, -1.2, 2.35, -D / 2 - 0.08, root); }
    return { root, floors, roofG, units };
  }

  const A = building(false); A.root.position.z = 24;
  const B = building(true);
  // meka sjena oko podnožja obje zgrade
  [0, 24].forEach(zz => {
    const m = new T.Mesh(new T.PlaneGeometry(bw0, bh0), decalMat(rectTex, 0.55));
    m.rotation.x = -Math.PI / 2; m.position.set(0, DY, zz + 0.7); m.userData.deco = true; m.renderOrder = 1; scene.add(m); bldDecals.push({ m, isA: zz > 0 });
  });
  // ulaz u zgradu B s istoka
  box(0.12, 2.4, 1.2, mat.door, W / 2 + 0.06, 1.2, 0.9);
  box(2.2, 0.18, 2.2, mat.white, W / 2 + 1.1, 2.75, 0.9);
  box(2.4, 0.12, 2.6, mat.tiles, W / 2 + 1.2, 0.06, 0.9, scene, false);
  const marker = new T.Object3D(); marker.position.set(W / 2 + 2.2, 3.6, 0.9); scene.add(marker);

  // lavanda uz zapadno pročelje zgrade A: zbijena zelenosiva busenasta humka s ljubičastim vrhovima cvata
  const spikeG = new T.ConeGeometry(0.012, 0.22, 4); spikeG.translate(0, 0.11, 0);
  const spikeM = M({ color: 0xffffff, roughness: 0.7, envMapIntensity: 0.2 });
  const spikes = [];
  for (let k = 0; k < 9; k++) {
    const r = 0.3 + Math.random() * 0.1, zz = 24 + 5.4 - k * 0.7;
    blob(r, mat.lav, -8.45, 0.25, zz, 0.7); blobsDense.push([-8.45, zz, r * 3]);
    const R = mul32(k * 37 + 5);
    for (let i = 0; i < 46; i++) {
      const a = R() * 6.28, rr = Math.sqrt(R()) * r * 0.95, hy = 0.25 + Math.sqrt(Math.max(0, 1 - rr * rr / (r * r))) * r * 0.7 - 0.04;
      spikes.push([-8.45 + Math.cos(a) * rr, hy, zz + Math.sin(a) * rr, (R() - 0.5) * 0.6, a, (R() - 0.5) * 0.6, 0.8 + R() * 0.7, R()]);
    }
  }
  {
    const im = new T.InstancedMesh(spikeG, spikeM, spikes.length), d = new T.Object3D(), col = new T.Color();
    spikes.forEach((s, i) => {
      d.position.set(s[0], s[1], s[2]); d.rotation.set(s[3], s[4], s[5]); d.scale.set(1, s[6], 1); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
      im.setColorAt(i, col.setHSL(0.73 + s[7] * 0.06, 0.38 + s[7] * 0.2, 0.46 + s[7] * 0.14));
    });
    im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  }

  // vegetacija oko zgrada
  olive(-12, 36, 1.1); olive(11.5, 26, 1); olive(-11, 0, 0.9); olive(11.5, -1, 0.9);
  finalizeOlives();
  palm(-4, 39); palm(-10.5, 7.5);
  bush(5, 31.5, 0.7); bush(-2, 31.3, 0.5); bush(9.6, 30.5, 0.55); bush(9.6, 6, 0.55);
  [-9, -4, 1, 6].forEach(x => cypress(x, WZ - 1.2));                 // čempresi iza zida
  box(6.6, 0.1, 3.6, mat.tiles, -8.6, 0.03, 31, scene, false);
  const pool = new T.Mesh(new T.BoxGeometry(6, 0.1, 3), new T.MeshPhysicalMaterial({ color: 0x35bfd6, roughness: 0.06, metalness: 0.0, envMapIntensity: 1.5 }));
  pool.position.set(-8.6, 0.06, 31); scene.add(pool);

  // sve okrugle meke sjene u dva InstancedMesha (ispod stabala, grmova, palmi, lavande)
  [[blobsDense, 0.5], [blobsSoft, 0.2]].forEach(([list, op]) => {
    const g = new T.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
    const im = new T.InstancedMesh(g, decalMat(blobTex, op), list.length), d = new T.Object3D();
    list.forEach(([x, z, dm], i) => { d.position.set(x, DY, z); d.scale.set(dm, 1, dm); d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
    im.frustumCulled = false; im.renderOrder = 1; im.userData.deco = true; scene.add(im);
  });

  // HTML oznake
  const tags = [];
  const tag = (txt, cls, obj, off) => {
    const d = document.createElement('div'); d.className = 'tag3d ' + cls; d.textContent = txt; stage.appendChild(d);
    tags.push({ d, obj, off: off || new T.Vector3() }); return d;
  };
  tag('Ulaz · K. Ćosića 1', 'enter', marker);
  tag('Zgrada A · završena', 'ghost', A.roofG, new T.Vector3(0, 2.6, 0));
  tag('Zgrada B · nova', 'enter', B.roofG, new T.Vector3(0, 2.6, 0));
  const uTags = {};
  Object.keys(B.units).forEach(id => { uTags[id] = tag(id, 'unit', B.units[id], new T.Vector3(0, 0.3, 0)); });

  const statusCol = id => ZB.U.find(v => v.id === id).sold ? 0xd2453b : 0x17b0a7;
  let exploded = 0, target = location.hash === '#etaze' ? 1 : 0;
  const btns = host.querySelectorAll('[data-mode]');
  const setMode = cut => { target = cut ? 1 : 0; btns.forEach(x => x.setAttribute('aria-pressed', String((x.dataset.mode === 'cut') === cut))); };
  btns.forEach(b => b.addEventListener('click', () => { setMode(b.dataset.mode === 'cut'); ctl.autoRotate = false; }));
  const refresh = () => {
    Object.entries(B.units).forEach(([id, m]) => {
      m.material.color.setHex(statusCol(id));
      const sel = id === ZB.cur();
      m.material.emissive.setHex(sel ? 0x3a3a3a : 0);
      m.scale.setScalar(sel ? 1.04 : 1);
      uTags[id].classList.toggle('sel', sel);
      uTags[id].textContent = id + (ZB.U.find(v => v.id === id).sold ? ' · prodano' : '');
    });
  };
  ZB.onPick = refresh; refresh();

  const ray = new T.Raycaster(), p = new T.Vector2();
  let down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    if (exploded < 0.5) { setMode(true); return; }
    const r = renderer.domElement.getBoundingClientRect();
    p.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(p, cam);
    const hit = ray.intersectObjects(Object.values(B.units))[0];
    if (hit) ZB.pick(hit.object.userData.id);
  });
  Object.values(uTags).forEach(d => d.addEventListener('click', () => ZB.pick(d.textContent.split(' ')[0])));

  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h;
    cam.fov = w < 520 ? 40 : 32; cam.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(size); ro.observe(stage); size();

  // zgrada A postaje prozirna u prikazu po etažama
  const aMats = new Set();
  A.root.traverse(o => { if (o.isMesh) { const hk = o.material.onBeforeCompile; o.material = o.material.clone(); o.material.onBeforeCompile = hk; aMats.add(o.material); } });
  aMats.forEach(m => { m.userData.op = m.opacity; });
  bldDecals.forEach(b => { if (b.isA) b.m.userData.op = b.m.material.opacity; });

  const v = new T.Vector3();
  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(stage);
  const clock = new T.Clock();
  (function loop() {
    requestAnimationFrame(loop);
    if (!visible) return;
    if (!reduce) windU.value = clock.getElapsedTime();
    exploded += (target - exploded) * (reduce ? 1 : 0.08);
    B.floors.forEach((g, i) => {
      g.position.y = g.userData.base + exploded * i * 2.8;
      g.userData.shell.visible = exploded < 0.35;
    });
    Object.values(B.units).forEach(m => { m.visible = exploded >= 0.35; });
    B.roofG.position.y = B.roofG.userData.base + exploded * 9.5;
    aMats.forEach(m => { m.transparent = m.userData.op < 1 || exploded > 0.02; m.opacity = m.userData.op * (1 - exploded * 0.85); m.depthWrite = exploded < 0.5; });
    bldDecals.forEach(b => { if (b.isA) b.m.material.opacity = b.m.userData.op * (1 - exploded * 0.9); });
    ctl.update();
    renderer.render(scene, cam);
    const w = stage.clientWidth, h = stage.clientHeight;
    tags.forEach(t => {
      t.obj.getWorldPosition(v); v.add(t.off).project(cam);
      const on = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && (t.d.classList.contains('unit') ? exploded > 0.5 : true);
      t.d.style.display = on ? '' : 'none';
      t.d.style.transform = `translate(-50%,-50%) translate(${(v.x + 1) / 2 * w}px,${(1 - v.y) / 2 * h}px)`;
    });
  })();
})();
