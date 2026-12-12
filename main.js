/* حومة سيتي16 — اللعبة: شخصيات، كاميرا، صوت، واجهة */
(() => {
  const T = THREE, CC = window.CC;
  const $ = (s) => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const rnd = CC.mulberry32(77);
  const R = (a, b) => a + (b - a) * rnd();
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
  const TWO_PI = Math.PI * 2;
  const angDiff = (a, b) => { let d = (b - a) % TWO_PI; if (d > Math.PI) d -= TWO_PI; if (d < -Math.PI) d += TWO_PI; return d; };

  /* ---------- شاشة الانتظار ---------- */
  const prog = { target: 0, shown: 0 };
  const TIPS = [
    'القصبة: أزقة ضيقة وبيوت بيضاء تطل على خليج الجزائر',
    'اسحب بالماوس أو بإصبعك لتدوير الكاميرا 360 درجة',
    'اقترب من أحمد وسيرين قرب نافورة الساحة',
    'ابحث عن السباط: الممرات المسقوفة فوق الأزقة',
    'اضغط Shift للجري داخل الحومة',
    'في الساحة الشمالية إطلالة على البحر وشمس العصر',
  ];
  let tipI = 0;
  const tipTimer = setInterval(() => { tipI = (tipI + 1) % TIPS.length; const t = $('#tip'); if (t) { t.classList.remove('in'); void t.offsetWidth; t.textContent = TIPS[tipI]; t.classList.add('in'); } }, 3200);
  $('#tip').textContent = TIPS[0];
  const setP = (p, msg) => { prog.target = Math.max(prog.target, p); if (msg) $('#status').textContent = msg; };
  (function animP() {
    prog.shown += (prog.target - prog.shown) * 0.06 + 0.0006;
    prog.shown = Math.min(prog.shown, prog.target);
    const pc = Math.round(prog.shown * 100);
    $('#fill').style.width = pc + '%'; $('#pct').textContent = pc + '%';
    if (!window.__bootDone || prog.shown < 0.995) requestAnimationFrame(animP);
  })();

  async function boot() {
    let renderer;
    try {
      renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch (e) { $('#status').textContent = 'متصفحك لا يدعم WebGL، جرّب متصفحًا آخر'; return; }
    const lowEnd = isTouch || (navigator.hardwareConcurrency || 8) <= 4;
    let pixelRatio = Math.min(window.devicePixelRatio || 1, lowEnd ? 1.25 : 1.6);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(innerWidth, innerHeight);
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.22;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    CC.ANISO = Math.min(renderer.capabilities.getMaxAnisotropy(), lowEnd ? 4 : 8);
    $('#stage').appendChild(renderer.domElement);

    setP(0.03, 'تحميل الخطوط...');
    await Promise.race([Promise.all([document.fonts.load('700 40px "Reem Kufi"', 'مرحبا'), document.fonts.load('700 40px "Cairo"', 'مرحبا')]), wait(3000)]).catch(() => {});

    /* صور */
    setP(0.08, 'تحميل اللوغو والسكن...');
    const loadImg = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
    const [logoImg, skinImg] = await Promise.all([loadImg('img/logo.jpg'), loadImg('img/skin.png')]);

    /* صوت */
    setP(0.12, 'تحميل الأصوات...');
    const AC = window.AudioContext || window.webkitAudioContext;
    const actx = new AC();
    const decode = (ab) => new Promise((res, rej) => { const p = actx.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(rej); });
    const buffers = {};
    await Promise.all(['green', 'blue', 'walk'].map(async (n) => {
      try { const r = await fetch('audio/' + n + '.mp3'); buffers[n] = await decode(await r.arrayBuffer()); } catch (e) { console.warn('audio fail', n, e); }
    }));
    setP(0.22, 'بناء الخامات والتكستشر...');
    await wait(30);

    /* المشهد */
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(58, innerWidth / innerHeight, 0.15, 3000);
    const sunDir = new T.Vector3(-0.62, 0.55, 0.56).normalize();
    const timeS = { tod: 0.66, auto: true }, DAYLEN = 420;
    const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    function computeSun() { const a = (timeS.tod - 0.25) * TWO_PI; sunDir.set(Math.cos(a) * 0.85, Math.sin(a), 0.45).normalize(); }
    computeSun();
    const dayNow = () => sstep(-0.1, 0.2, sunDir.y);
    const duskNow = () => Math.exp(-Math.pow(sunDir.y / 0.25, 2));

    // سماء
    const skyMat = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: sunDir }, day: { value: dayNow() }, dusk: { value: duskNow() } },
      vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: `varying vec3 vP; uniform vec3 sun; uniform float day; uniform float dusk;
        float hash(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
        void main(){ vec3 d=normalize(vP); float h=d.y;
          vec3 zen=mix(vec3(0.01,0.02,0.09), vec3(0.10,0.42,0.95), day);
          vec3 mid=mix(vec3(0.02,0.04,0.14), vec3(0.45,0.74,1.0), day);
          vec3 hor=mix(vec3(0.04,0.06,0.15), vec3(0.80,0.89,0.98), day);
          float s=max(dot(d,sun),0.0);
          hor=mix(hor, vec3(1.0,0.55,0.30), dusk*(0.35+0.65*s)*0.85);
          mid=mix(mid, vec3(0.70,0.45,0.55), dusk*0.35);
          vec3 c = mix(hor, mid, smoothstep(0.0,0.22,h)); c = mix(c, zen, smoothstep(0.18,0.8,h));
          if(h<0.0) c = mix(hor, mix(vec3(0.02,0.02,0.04), vec3(0.5,0.45,0.4), day), clamp(-h*5.0,0.0,1.0));
          c += (vec3(1.0,0.82,0.52)*(pow(s,5.0)*0.45 + pow(s,48.0)*0.9) + vec3(1.0,0.97,0.88)*(pow(s,400.0)*14.0))*clamp(day*1.6,0.0,1.0);
          float mo=max(dot(d,-sun),0.0), nt=1.0-day;
          c += vec3(0.85,0.9,1.0)*pow(mo,900.0)*5.0*nt + vec3(0.3,0.4,0.7)*pow(mo,30.0)*0.12*nt;
          float st=step(0.9972, hash(floor(d*260.0))); c += vec3(st)*nt*smoothstep(0.02,0.25,h)*1.4;
          c = pow(c, vec3(2.2));
          gl_FragColor = vec4(c,1.0);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`
    });
    const skyMesh = new T.Mesh(new T.SphereGeometry(1000, 32, 16), skyMat); skyMesh.renderOrder = -10; skyMesh.frustumCulled = false; scene.add(skyMesh);
    { // بيئة IBL
      const envScene = new T.Scene(); envScene.add(new T.Mesh(new T.SphereGeometry(50, 24, 12), skyMat));
      const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(envScene, 0.02, 0.1, 100).texture; pm.dispose();
    }
    const fogCol = new T.Color(Math.pow(0.80, 2.2), Math.pow(0.89, 2.2), Math.pow(0.98, 2.2));
    const fogDay = fogCol.clone(), fogNight = new T.Color(Math.pow(0.04, 2.2), Math.pow(0.06, 2.2), Math.pow(0.15, 2.2)), fogDusk = new T.Color(Math.pow(1.0, 2.2), Math.pow(0.58, 2.2), Math.pow(0.36, 2.2));
    scene.fog = new T.FogExp2(fogCol, 0.0019);

    // إضاءة
    const sun = new T.DirectionalLight(new T.Color(1.0, 0.82, 0.58), 4.4);
    sun.castShadow = true; sun.shadow.mapSize.set(lowEnd ? 1536 : 2048, lowEnd ? 1536 : 2048);
    const SH = 46; Object.assign(sun.shadow.camera, { left: -SH, right: SH, top: SH, bottom: -SH, near: 1, far: 320 });
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; scene.add(sun, sun.target);
    const hemi = new T.HemisphereLight(new T.Color(0.8, 0.78, 0.76), new T.Color(0.55, 0.38, 0.24), 0.3); scene.add(hemi);
    const lampLights = []; for (let i = 0; i < (lowEnd ? 3 : 6); i++) { const pl = new T.PointLight(0xffb060, 0, 9, 2); scene.add(pl); lampLights.push(pl); }

    // بحر وجبال وسحب
    setP(0.28, 'رسم البحر والسماء...');
    const logoForSign = logoImg;
    const M = CC.makeMaterials(logoForSign, (p) => setP(0.28 + p * 0.2));
    await wait(20);
    const sea = new T.Mesh(new T.PlaneGeometry(6000, 6000), M.sea); sea.rotation.x = -Math.PI / 2; sea.position.y = -26; scene.add(sea);
    const hillBase = new T.Color(0.22, 0.28, 0.36), hillMat = new T.MeshLambertMaterial({ color: hillBase.clone() });
    [[-700, -1500, 380, 700], [-250, -1700, 300, 900], [380, -1550, 420, 800], [900, -1300, 360, 700], [-1100, -1100, 300, 600], [1250, -900, 260, 500]].forEach(([x, z, h, r]) => {
      const m = new T.Mesh(new T.SphereGeometry(r, 18, 10, 0, 6.3, 0, 1.4), hillMat); m.scale.set(1, h / r, 1); m.position.set(x, -26, z); scene.add(m);
    });
    const cloudTex = CC.genCloud(); const clouds = [];
    for (let i = 0; i < 34; i++) {
      const sp = new T.Sprite(new T.SpriteMaterial({ map: cloudTex, fog: false, depthWrite: false, opacity: R(0.85, 1), color: new T.Color(1, 0.98, 0.94) }));
      const a = R(0, TWO_PI), r = i < 20 ? R(500, 950) : R(150, 500); sp.position.set(Math.cos(a) * r, i < 20 ? R(140, 300) : R(200, 320), Math.sin(a) * r); const sc = R(260, 560); sp.scale.set(sc * 1.4, sc * 0.55, 1); scene.add(sp); clouds.push(sp);
    }
    /* العالم */
    setP(0.5, 'بناء أزقة القصبة...');
    await wait(40);
    const world = CC.buildWorld(scene, M, 1612);
    setP(0.78, 'زرع الحشود وفتح المحلات...');
    await wait(30);

    /* ---------- الشخصيات ---------- */
    const PX = 0.056;
    const mkTexFromCanvas = (c) => { const t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; t.generateMipmaps = false; t.encoding = T.sRGBEncoding; t.flipY = true; return t; };
    const uvr = (x, y, w, h) => [x / 64, 1 - (y + h) / 64, (x + w) / 64, 1 - y / 64];
    function mcBox(w, h, d, u, v) {
      const hw = (w * PX) / 2, hh = (h * PX) / 2, hd = (d * PX) / 2;
      const F = [
        { n: [0, 0, 1], p: [[-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]], r: uvr(u + d, v + d, w, h) },
        { n: [0, 0, -1], p: [[hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd]], r: uvr(u + d + w + d, v + d, w, h) },
        { n: [-1, 0, 0], p: [[-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd]], r: uvr(u, v + d, d, h) },
        { n: [1, 0, 0], p: [[hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd]], r: uvr(u + d + w, v + d, d, h) },
        { n: [0, 1, 0], p: [[-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd]], r: uvr(u + d, v, w, d) },
        { n: [0, -1, 0], p: [[-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd]], r: uvr(u + d + w, v, w, d) },
      ];
      const pos = [], nor = [], uv = [], idx = [];
      F.forEach((f, i) => {
        f.p.forEach((q) => { pos.push(...q); nor.push(...f.n); });
        uv.push(f.r[0], f.r[1], f.r[2], f.r[1], f.r[2], f.r[3], f.r[0], f.r[3]);
        idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
      });
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      return g;
    }
    const GEO = { head: mcBox(8, 8, 8, 0, 0), body: mcBox(8, 12, 4, 16, 16), rarm: mcBox(4, 12, 4, 40, 16), rleg: mcBox(4, 12, 4, 0, 16), larm: mcBox(4, 12, 4, 32, 48), lleg: mcBox(4, 12, 4, 16, 48) };
    function makeChar(texture, o) {
      o = o || {};
      const mat = new T.MeshStandardMaterial({ map: texture, alphaTest: 0.5, roughness: 0.88, metalness: 0, envMapIntensity: 0.6 });
      const root = new T.Group(), parts = {};
      const add = (name, geo, px, py, pz, oy) => {
        const pivot = new T.Group(); pivot.position.set(px * PX, py * PX, pz * PX);
        const m = new T.Mesh(geo, mat); m.position.y = oy * PX; m.castShadow = true; m.receiveShadow = false; pivot.add(m); root.add(pivot); parts[name] = pivot; return m;
      };
      add('body', GEO.body, 0, 18, 0, 0); add('head', GEO.head, 0, 24, 0, 4);
      add('rarm', GEO.rarm, -6, 24, 0, -6); add('larm', GEO.larm, 6, 24, 0, -6);
      add('rleg', GEO.rleg, -2, 12, 0, -6); add('lleg', GEO.lleg, 2, 12, 0, -6);
      parts.body.children[0].position.y = 0; parts.body.position.y = 18 * PX;
      if (o.longHair) {
        const hm = new T.Mesh(new T.BoxGeometry(8.6 * PX, 11 * PX, 1.6 * PX), new T.MeshStandardMaterial({ color: o.longHair, roughness: 0.7 }));
        hm.position.set(0, -1.2 * PX, -4.6 * PX); hm.castShadow = true; parts.head.add(hm);
      }
      return { root, parts, mat, phase: R(0, 6), height: 32 * PX };
    }
    // ----- سكن مولد إجرائيًا للحشود -----
    const PARTS = { head: [0, 0, 8, 8, 8], body: [16, 16, 8, 12, 4], rarm: [40, 16, 4, 12, 4], rleg: [0, 16, 4, 12, 4], larm: [32, 48, 4, 12, 4], lleg: [16, 48, 4, 12, 4] };
    const FACES = ['front', 'back', 'right', 'left', 'top', 'bottom'];
    function frect(part, face) {
      const [u, v, w, h, d] = PARTS[part];
      return { front: [u + d, v + d, w, h], back: [u + d + w + d, v + d, w, h], right: [u, v + d, d, h], left: [u + d + w, v + d, d, h], top: [u + d, v, w, d], bottom: [u + d + w, v, w, d] }[face];
    }
    function paint(ctx, part, faces, color, r0, r1, c0, c1) {
      ctx.fillStyle = color;
      faces.forEach((f) => { const [x, y, w, h] = frect(part, f); const a = c0 || 0, b = c1 === undefined ? w : c1, ra = r0 || 0, rb = r1 === undefined ? h : r1; ctx.fillRect(x + a, y + ra, Math.max(0, b - a), Math.max(0, rb - ra)); });
    }
    const SIDES = ['front', 'back', 'right', 'left'];
    function genSkin(cfg) {
      const [c, ctx] = CC.cv(64, 64);
      paint(ctx, 'head', FACES, cfg.skin);
      // شعر
      const hs = cfg.hairStyle;
      if (hs === 'short' || hs === 'cap') { paint(ctx, 'head', ['top'], cfg.hair); paint(ctx, 'head', ['front'], cfg.hair, 0, 1); paint(ctx, 'head', ['right', 'left'], cfg.hair, 0, 2); paint(ctx, 'head', ['back'], cfg.hair, 0, 5); ctx.fillStyle = cfg.hair; ctx.fillRect(9, 9, 2, 1); ctx.fillRect(13, 9, 1, 1);
        if (hs === 'cap') { paint(ctx, 'head', ['top', 'back', 'right', 'left'], cfg.cap, 0, 3); paint(ctx, 'head', ['front'], cfg.cap, 0, 2); } }
      if (hs === 'long') { paint(ctx, 'head', ['top', 'back'], cfg.hair); paint(ctx, 'head', ['right', 'left'], cfg.hair, 0, 8, 0, 3); paint(ctx, 'head', ['right', 'left'], cfg.hair, 0, 2); paint(ctx, 'head', ['front'], cfg.hair, 0, 2); paint(ctx, 'head', ['front'], cfg.hair, 2, 5, 0, 1); paint(ctx, 'head', ['front'], cfg.hair, 2, 5, 7, 8); }
      if (hs === 'hijab' || hs === 'haik') { const col = cfg.veil; paint(ctx, 'head', ['top', 'back', 'right', 'left', 'bottom'], col); paint(ctx, 'head', ['front'], col); paint(ctx, 'head', ['front'], cfg.skin, 2, 7, 1, 7); paint(ctx, 'head', ['right', 'left'], cfg.skin, 3, 6, 5, 8); }
      // وجه
      const [fx, fy] = frect('head', 'front');
      ctx.fillStyle = '#fff'; ctx.fillRect(fx + 1, fy + 4, 2, 1); ctx.fillRect(fx + 5, fy + 4, 2, 1);
      ctx.fillStyle = cfg.eye || '#2a1a10'; ctx.fillRect(fx + 2, fy + 4, 1, 1); ctx.fillRect(fx + 5, fy + 4, 1, 1);
      ctx.fillStyle = cfg.brow || cfg.hair || '#222'; ctx.fillRect(fx + 1, fy + 3, 2, 1); ctx.fillRect(fx + 5, fy + 3, 2, 1);
      ctx.fillStyle = cfg.mouth || '#9a4a3a'; ctx.fillRect(fx + 3, fy + 6, 2, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(fx + 3, fy + 5, 2, 1);
      if (cfg.beard) { ctx.fillStyle = cfg.beard; ctx.fillRect(fx + 1, fy + 5, 1, 3); ctx.fillRect(fx + 6, fy + 5, 1, 3); ctx.fillRect(fx + 2, fy + 7, 4, 1); ctx.fillRect(fx + 2, fy + 5, 1, 1); ctx.fillRect(fx + 5, fy + 5, 1, 1); paint(ctx, 'head', ['right', 'left'], cfg.beard, 5, 8, 0, 3); }
      // جسم
      paint(ctx, 'body', FACES, cfg.top);
      if (cfg.robe) { paint(ctx, 'body', FACES, cfg.robe); }
      if (cfg.stripe) { paint(ctx, 'body', ['front', 'back'], cfg.stripe, 4, 6); }
      // أذرع
      ['rarm', 'larm'].forEach((p) => {
        paint(ctx, p, FACES, cfg.skin);
        const sl = cfg.sleeve === 'long' || cfg.robe ? 11 : 4;
        paint(ctx, p, FACES, cfg.robe || cfg.top, 0, sl);
      });
      // أرجل
      ['rleg', 'lleg'].forEach((p) => {
        paint(ctx, p, FACES, cfg.robe || cfg.bottom, 0, 12);
        paint(ctx, p, FACES, cfg.shoes, 10, 12);
        if (cfg.robe) paint(ctx, p, FACES, cfg.skin, 10, 11);
      });
      // إضافة ضجيج خفيف للقماش
      const img = ctx.getImageData(0, 0, 64, 64), d = img.data, r = CC.mulberry32(cfg.seed || 1);
      for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const k = 1 + (r() - 0.5) * 0.08; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; }
      ctx.putImageData(img, 0, 0);
      return mkTexFromCanvas(c);
    }
    const SKINS = ['#e8b98e', '#d9a26f', '#c88b5c', '#b57a4c', '#f0c9a2', '#a56b3f'];
    const HAIRS = ['#16110d', '#241a12', '#3a281a', '#0e0e0e', '#5a4331'];
    const TOPS = ['#e9e4d8', '#2c4a7a', '#7a2b2b', '#3b3b3f', '#5a7a4a', '#d6b25c', '#cfd8e2', '#8a5a2e', '#1f1f24', '#b0463a'];
    const BOTS = ['#26262c', '#2c3f6b', '#5a4a3a', '#3a3a3a', '#6b5a3a'];
    function crowdCfg(i) {
      const t = rnd();
      const base = { skin: pick(SKINS), hair: pick(HAIRS), top: pick(TOPS), bottom: pick(BOTS), shoes: pick(['#f2f2f2', '#222', '#6b4a2e']), seed: i + 3, sleeve: rnd() < 0.4 ? 'long' : 'short', hairStyle: 'short' };
      if (t < 0.12) return Object.assign(base, { robe: pick(['#e7dfcf', '#cdbfa5', '#6d5a46', '#8a8f9a']), hairStyle: 'cap', cap: '#f1ece0', hair: '#222', shoes: '#6b4a2e' }); // قشابية/جلابة
      if (t < 0.3) return Object.assign(base, { hairStyle: 'haik', veil: '#f4f1ea', top: '#f4f1ea', robe: '#f4f1ea', shoes: '#b09a7a', skin: pick(['#f0c9a2', '#e8b98e']) }); // حايك
      if (t < 0.52) { const col = pick(['#7a2b5a', '#2f5f7a', '#b0463a', '#3a6b4a', '#d9a0b4']); return Object.assign(base, { hairStyle: rnd() < 0.5 ? 'hijab' : 'long', veil: col, hair: pick(['#2a1810', '#4a2e1c', '#161010']), top: pick(['#f2e7e0', '#c9d6e8', col, '#e8c9d6']), bottom: pick(['#2c3f6b', '#1f1f24', '#5a4a3a']), sleeve: 'long', mouth: '#b04a50', longHair: null }); }
      if (t < 0.6) return Object.assign(base, { hairStyle: 'cap', cap: pick(['#1f4f8a', '#a02a2a', '#222', '#f1ece0']) });
      if (t < 0.78) return Object.assign(base, { beard: '#1c1410' });
      return base;
    }
    // الشخصية الرئيسية
    const skinTex = (() => {
      if (skinImg) {
        const c = document.createElement('canvas'); c.width = skinImg.width; c.height = skinImg.height; c.getContext('2d').drawImage(skinImg, 0, 0);
        const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.magFilter = T.NearestFilter; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = CC.ANISO; return t;
      }
      return genSkin({ skin: '#e8b98e', hair: '#16110d', top: '#e9e4d8', bottom: '#2c4a7a', shoes: '#fff', beard: '#1c1410' });
    })();
    const player = makeChar(skinTex); player.root.position.set(world.spawn.x, 0, world.spawn.z); player.root.rotation.y = Math.PI; scene.add(player.root);
    player.pos = new T.Vector3(world.spawn.x, 0, world.spawn.z); player.vel = new T.Vector3(); player.face = Math.PI; player.py = 0; player.vy = 0; player.grounded = true;

    // أحمد وسيرين
    const ahmedTex = genSkin({ skin: '#d9a26f', hair: '#14100c', hairStyle: 'short', beard: '#1a130e', top: '#4a5a6b', stripe: '#e6e0d0', bottom: '#2a2a30', shoes: '#f2f2f2', sleeve: 'long', seed: 901 });
    const serineTex = genSkin({ skin: '#f0c9a2', hair: '#3a2214', hairStyle: 'long', top: '#e8b8c8', bottom: '#2c4a7a', shoes: '#f2f2f2', sleeve: 'long', mouth: '#c0505a', seed: 902 });
    const ahmed = makeChar(ahmedTex), serine = makeChar(serineTex, { longHair: 0x3a2214 });
    ahmed.root.position.set(world.npcSpots.ahmed.x, 0, world.npcSpots.ahmed.z); serine.root.position.set(world.npcSpots.serine.x, 0, world.npcSpots.serine.z);
    ahmed.baseYaw = Math.PI / 2; serine.baseYaw = -Math.PI / 2; ahmed.root.rotation.y = ahmed.baseYaw; serine.root.rotation.y = serine.baseYaw;
    scene.add(ahmed.root, serine.root);
    // منارة ضوئية لتدل على أحمد وسيرين
    const beam = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 40, 16, 1, true), new T.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.22, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide }));
    beam.position.set((ahmed.root.position.x + serine.root.position.x) / 2, 20, ahmed.root.position.z); scene.add(beam);

    /* ---------- الحشود ---------- */
    const crowd = [];
    function addCrowd(kind, extra) {
      const i = crowd.length, ch = makeChar(genSkin(crowdCfg(i)), {});
      ch.kind = kind; Object.assign(ch, extra || {}); scene.add(ch.root); crowd.push(ch); return ch;
    }
    const lanes = world.lanes;
    for (let i = 0; i < 46; i++) {
      const ln = pick(lanes), half = Math.max(0, ln.w / 2 - 1.5), s = R(ln.a, ln.b);
      const ch = addCrowd('lane', { lane: ln, s, dir: rnd() < 0.5 ? -1 : 1, spd: R(0.9, 1.5), lat: R(-half, half), pause: 0 });
      ch.root.position.set(ln.ax === 'z' ? ln.c + ch.lat : s, 0, ln.ax === 'z' ? s : ln.c + ch.lat);
    }
    const plz = world.plaza;
    for (let i = 0; i < 12; i++) {
      const ch = addCrowd('wander', { spd: R(0.7, 1.2), tx: R(plz.x0 + 3, plz.x1 - 3), tz: R(plz.z0 + 4, plz.z1 - 3), pause: R(0, 3) });
      ch.root.position.set(R(plz.x0 + 3, plz.x1 - 3), 0, R(plz.z0 + 4, plz.z1 - 3));
    }
    // جلوس في المقهى
    [[-16.3, -62, -Math.PI / 2], [-17.7, -62, Math.PI / 2], [-22, -65.3, 0], [-17, -58.2, Math.PI], [-24.2, -60, -Math.PI / 2], [-22.8, -60, Math.PI / 2]].forEach(([x, z, yaw]) => {
      const ch = addCrowd('sit', {}); ch.root.position.set(x, -0.2, z); ch.root.rotation.y = yaw; ch.parts.rleg.rotation.x = ch.parts.lleg.rotation.x = -Math.PI / 2;
    });
    // مجموعات تتحدث في الأزقة
    for (let i = 0; i < 12; i++) {
      const ln = pick(lanes), s = R(ln.a + 6, ln.b - 6), half = Math.max(0, ln.w / 2 - 1.5), lat = R(-half, half);
      const x = ln.ax === 'z' ? ln.c + lat : s, z = ln.ax === 'z' ? s : ln.c + lat;
      const a = addCrowd('talk', {}), b = addCrowd('talk', {}); const yaw = R(0, 6.28);
      a.root.position.set(x, 0, z); b.root.position.set(x + Math.cos(yaw) * 0.9, 0, z + Math.sin(yaw) * 0.9);
      a.root.rotation.y = Math.atan2(Math.cos(yaw), Math.sin(yaw)); b.root.rotation.y = a.root.rotation.y + Math.PI; a.phase = R(0, 6); b.phase = R(0, 6);
    }
    setP(0.88, 'تجهيز الإضاءة والظلال...');
    await wait(20);

    /* ---------- التصادم ---------- */
    const cols = world.colliders;
    function resolve(x, z, r) {
      for (let it = 0; it < 2; it++) for (let i = 0; i < cols.length; i++) {
        const c = cols[i]; if (x < c.x0 - r || x > c.x1 + r || z < c.z0 - r || z > c.z1 + r) continue;
        const cx = clamp(x, c.x0, c.x1), cz = clamp(z, c.z0, c.z1); let dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; x += dx * k; z += dz * k; }
        else { const l = x - c.x0, rr = c.x1 - x, t = z - c.z0, b = c.z1 - z, m = Math.min(l, rr, t, b); if (m === l) x = c.x0 - r; else if (m === rr) x = c.x1 + r; else if (m === t) z = c.z0 - r; else z = c.z1 + r; }
      }
      const B = 79.2; return [clamp(x, -B, B), clamp(z, -B, B)];
    }
    const solids = cols.concat(world.bridges);
    function solidAt(x, y, z, m) {
      if (y < 0.25) return true;
      for (let i = 0; i < solids.length; i++) { const c = solids[i]; if (x > c.x0 - m && x < c.x1 + m && z > c.z0 - m && z < c.z1 + m && y > (c.y0 || 0) - m && y < (c.y1 || 99) + m) return true; }
      return false;
    }

    /* ---------- الكاميرا والمدخلات ---------- */
    const cam = { yaw: 0.9, pitch: 0.32, dist: 14, tdist: 6.2, cur: 14, minD: 2.2, maxD: 14, shown: false };
    const keys = {};
    addEventListener('keydown', (e) => { keys[e.code] = true; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.code === 'KeyH') toggleHelp(); if (e.code === 'Digit1') setEmote('wave'); if (e.code === 'Digit2') setEmote('dance'); if (e.code === 'Digit3') setEmote('clap'); if (e.code === 'Digit4') setEmote('sit'); if (e.code === 'KeyT') advanceTime(); });
    addEventListener('keyup', (e) => { keys[e.code] = false; });
    addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
    const joy = { active: false, id: -1, ox: 0, oy: 0, x: 0, y: 0 };
    const looks = new Map();
    let pinch0 = 0;
    const stage = $('#stage');
    stage.addEventListener('contextmenu', (e) => e.preventDefault());
    stage.addEventListener('pointerdown', (e) => {
      if (state.mode !== 'play') return;
      stage.setPointerCapture && stage.setPointerCapture(e.pointerId);
      if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.45 && !joy.active) {
        joy.active = true; joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.x = joy.y = 0;
        const j = $('#joy'); j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px'; j.classList.add('on'); $('#joyKnob').style.transform = 'translate(0,0)';
      } else { looks.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (looks.size === 2) { const [a, b] = [...looks.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); } }
    });
    stage.addEventListener('pointermove', (e) => {
      if (joy.active && e.pointerId === joy.id) {
        let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const m = 56, l = Math.hypot(dx, dy); if (l > m) { dx = (dx / l) * m; dy = (dy / l) * m; }
        joy.x = dx / m; joy.y = dy / m; $('#joyKnob').style.transform = `translate(${dx}px,${dy}px)`; return;
      }
      const L = looks.get(e.pointerId); if (!L) return;
      const dx = e.clientX - L.x, dy = e.clientY - L.y; L.x = e.clientX; L.y = e.clientY;
      if (looks.size === 2) { const [a, b] = [...looks.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); cam.tdist = clamp(cam.tdist * (pinch0 / (d || pinch0)), cam.minD, cam.maxD); pinch0 = d; return; }
      if (state.mode !== 'play') return;
      const sens = e.pointerType === 'touch' ? 0.0055 : 0.0042;
      cam.yaw -= dx * sens; cam.pitch = clamp(cam.pitch + dy * sens, -0.12, 1.4);
    });
    const endPtr = (e) => { if (e.pointerId === joy.id) { joy.active = false; joy.id = -1; joy.x = joy.y = 0; $('#joy').classList.remove('on'); } looks.delete(e.pointerId); };
    stage.addEventListener('pointerup', endPtr); stage.addEventListener('pointercancel', endPtr);
    stage.addEventListener('wheel', (e) => { e.preventDefault(); cam.tdist = clamp(cam.tdist * (1 + Math.sign(e.deltaY) * 0.1), cam.minD, cam.maxD); }, { passive: false });
    $('#zoomIn').addEventListener('click', () => { cam.tdist = clamp(cam.tdist * 0.8, cam.minD, cam.maxD); });
    $('#zoomOut').addEventListener('click', () => { cam.tdist = clamp(cam.tdist * 1.25, cam.minD, cam.maxD); });
    let jumpReq = false, camLift = 0;
    $('#btnJump').addEventListener('pointerdown', (e) => { e.preventDefault(); jumpReq = true; });
    const emotesEl = $('#emotes');
    function setEmote(n) {
      if (state.mode !== 'play') return;
      state.emote = state.emote && state.emote.name === n ? null : { name: n, t: 0 };
      emotesEl.classList.remove('on'); emotesEl.querySelectorAll('button').forEach((b) => b.classList.toggle('act', !!state.emote && b.dataset.e === state.emote.name));
    }
    emotesEl.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => setEmote(b.dataset.e)));
    $('#btnEmote').addEventListener('click', () => emotesEl.classList.toggle('on'));
    function advanceTime() { timeS.tod = (timeS.tod + 0.125) % 1; }
    $('#btnTime').addEventListener('click', advanceTime);
    function toggleHelp() { $('#help').classList.toggle('on'); }
    $('#btnHelp').addEventListener('click', toggleHelp); $('#help').addEventListener('click', toggleHelp);
    addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

    /* ---------- الصوت ---------- */
    const master = actx.createGain(); master.gain.value = 1; master.connect(actx.destination);
    const ambGain = actx.createGain(); ambGain.gain.value = 0.0; ambGain.connect(master);
    (function ambience() {
      const len = actx.sampleRate * 3, b = actx.createBuffer(1, len, actx.sampleRate), d = b.getChannelData(0); let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
      const src = actx.createBufferSource(); src.buffer = b; src.loop = true;
      const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 650; const bp = actx.createBiquadFilter(); bp.type = 'peaking'; bp.frequency.value = 320; bp.gain.value = 6;
      const lfo = actx.createOscillator(), lg = actx.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 0.25; lfo.connect(lg); const mod = actx.createGain(); mod.gain.value = 0.75; lg.connect(mod.gain);
      src.connect(lp); lp.connect(bp); bp.connect(mod); mod.connect(ambGain); src.start(); lfo.start();
    })();
    let muted = false;
    function setMuted(m) { muted = m; master.gain.setTargetAtTime(m ? 0 : 1, actx.currentTime, 0.05); $('#btnSound').classList.toggle('off', m); }
    $('#btnSound').addEventListener('click', () => setMuted(!muted));
    let voiceCount = 0;
    function playBuf(name, gain) {
      const buf = buffers[name]; (window.__plays = window.__plays || []).push([name, Math.round(performance.now()), !!buf]); if (!buf) return Promise.resolve();
      return new Promise((res) => {
        const s = actx.createBufferSource(); s.buffer = buf; const g = actx.createGain(); g.gain.value = gain || 1; s.connect(g); g.connect(master);
        s.onended = () => { res(); }; s.start(); s._playing = true; playBuf.cur[name] = s; s.addEventListener('ended', () => { if (playBuf.cur[name] === s) playBuf.cur[name] = null; });
      });
    }
    playBuf.cur = {};
    let walkSrc = null, walkGain = null;
    function startWalk() {
      const buf = buffers.walk; (window.__plays = window.__plays || []).push(['walk-start', Math.round(performance.now()), !!buf]); if (!buf) return;
      stopWalk(true);
      walkSrc = actx.createBufferSource(); walkSrc.buffer = buf; walkSrc.loop = true; walkGain = actx.createGain(); walkGain.gain.value = 0.95;
      walkSrc.connect(walkGain); walkGain.connect(master); walkSrc.start();
    }
    function stopWalk(silent) {
      if (!walkSrc) return; if (!silent) (window.__plays = window.__plays || []).push(['walk-stop', Math.round(performance.now())]);
      try { walkGain.gain.cancelScheduledValues(actx.currentTime); walkGain.gain.setValueAtTime(walkGain.gain.value, actx.currentTime); walkGain.gain.linearRampToValueAtTime(0, actx.currentTime + 0.03); walkSrc.stop(actx.currentTime + 0.04); } catch (e) {}
      walkSrc = null; walkGain = null;
    }

    /* ---------- حالة اللعبة ---------- */
    const state = { emote: null, mode: 'loading', t: 0, introT: 0, npcState: 'idle', npcLeft: true, bubbleHide: 0 };
    const tagA = $('#tagA'), tagS = $('#tagS'), bubble = $('#bubble');
    const v3 = new T.Vector3(), headA = new T.Vector3(), headS = new T.Vector3(), mid = new T.Vector3();
    function toScreen(p, el, dy) {
      v3.copy(p); v3.y += dy || 0; v3.project(camera);
      if (v3.z > 1 || v3.z < -1) { el.style.opacity = 0; return false; }
      el.style.transform = `translate(${(v3.x * 0.5 + 0.5) * innerWidth}px,${(-v3.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`; return true;
    }
    async function runConversation() {
      state.npcState = 'talking';
      bubble.classList.add('on'); beam.visible = false;
      ambGain.gain.setTargetAtTime(0.01, actx.currentTime, 0.2);
      tagA.classList.add('speaking'); await playBuf('green'); tagA.classList.remove('speaking');
      await wait(1000);
      tagS.classList.add('speaking'); await playBuf('blue'); tagS.classList.remove('speaking');
      state.bubbleHide = 1.8; state.npcState = 'done'; startQuests();
      ambGain.gain.setTargetAtTime(0.045, actx.currentTime, 1.2);
    }


    /* ---------- مهام التوصيل ---------- */
    const QUESTS = [
      { kind: 'bread', icon: '🥖', item: 'خبز الدار', from: { x: -41, z: -33, n: 'خذ الخبز الساخن من عند الخباز' }, to: { x: -19, z: -10, n: 'أوصله إلى خالتي زهرة' } },
      { kind: 'coffee', icon: '☕', item: 'القهوة', from: { x: 3, z: 13, n: 'خذ صينية القهوة من المقهى' }, to: { x: 53, z: 13, n: 'أوصلها إلى عمي رابح' } },
      { kind: 'letter', icon: '✉️', item: 'الرسالة', from: { x: 27, z: 36, n: 'استلم الرسالة المستعجلة' }, to: { x: -19, z: 58, n: 'سلّمها للأستاذ كريم' } },
    ];
    const qs = { started: false, idx: -1, phase: 'none', done: 0 };
    const qEl = { box: $('#quest'), icon: $('#qIcon'), title: $('#qTitle'), sub: $('#qSub'), dist: $('#qDist'), tag: $('#qTag'), toast: $('#toast') };
    const qLight = new T.PointLight(0x3ff2ff, 0, 13, 1.8); qLight.position.set(0, 2.4, 0); scene.add(qLight);
    const qGroup = new T.Group(); qGroup.visible = false; scene.add(qGroup);
    const qAdd = (mat) => ({ blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, ...mat });
    const qBeam = new T.Mesh(new T.CylinderGeometry(0.6, 0.6, 80, 20, 1, true), new T.MeshBasicMaterial(qAdd({ color: 0x3ff2ff, opacity: 0.3 }))); qBeam.position.y = 40; qGroup.add(qBeam);
    const qCore = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 80, 10, 1, true), new T.MeshBasicMaterial(qAdd({ color: 0xffffff, opacity: 0.28 }))); qCore.position.y = 40; qGroup.add(qCore);
    const qRing = new T.Mesh(new T.RingGeometry(1.5, 2.0, 40), new T.MeshBasicMaterial(qAdd({ color: 0x3ff2ff, opacity: 0.85 }))); qRing.rotation.x = -Math.PI / 2; qRing.position.y = 0.09; qGroup.add(qRing);
    const qDisc = new T.Mesh(new T.CircleGeometry(1.5, 40), new T.MeshBasicMaterial(qAdd({ color: 0x3ff2ff, opacity: 0.2 }))); qDisc.rotation.x = -Math.PI / 2; qDisc.position.y = 0.08; qGroup.add(qDisc);
    const qIcon = new T.Group(); qGroup.add(qIcon);
    const qLit = (c) => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.55, roughness: 0.6 });
    function qBuildIcon(kind, pick) {
      while (qIcon.children.length) { const o = qIcon.children.pop(); o.geometry && o.geometry.dispose(); }
      if (pick) {
        if (kind === 'bread') { const b = new T.Mesh(new T.SphereGeometry(0.3, 14, 10), qLit(0xd9993c)); b.scale.set(1.9, 0.8, 0.8); qIcon.add(b); const b2 = b.clone(); b2.position.set(0.05, 0.3, 0.25); b2.rotation.y = 0.4; qIcon.add(b2); }
        else if (kind === 'coffee') { const c = new T.Mesh(new T.CylinderGeometry(0.3, 0.22, 0.38, 16), qLit(0xf4efe4)); qIcon.add(c); const t = new T.Mesh(new T.CylinderGeometry(0.27, 0.27, 0.04, 16), qLit(0x5a2f14)); t.position.y = 0.17; qIcon.add(t); const h = new T.Mesh(new T.TorusGeometry(0.14, 0.04, 8, 14), qLit(0xf4efe4)); h.position.x = 0.34; qIcon.add(h); }
        else { const l = new T.Mesh(new T.BoxGeometry(0.7, 0.05, 0.48), qLit(0xfff2cf)); qIcon.add(l); const s = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 0.06, 12), qLit(0xd8352a)); s.position.y = 0.05; qIcon.add(s); }
      } else { const a = new T.Mesh(new T.ConeGeometry(0.45, 0.8, 4), qLit(0x7dff6a)); a.rotation.x = Math.PI; qIcon.add(a); }
    }
    function qChime(notes) { try { notes.forEach((f, i) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'triangle'; o.frequency.value = f; const t0 = actx.currentTime + i * 0.11; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4); o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + 0.45); }); } catch (e) {} }
    let toastT = 0;
    function qToast(big, small) { qEl.toast.innerHTML = (small ? '<small>' + small + '</small>' : '') + big; qEl.toast.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => qEl.toast.classList.remove('on'), 3600); }
    function qTarget() { const q = QUESTS[qs.idx]; return q ? (qs.phase === 'pickup' ? q.from : q.to) : null; }
    function qSet(phase) {
      qs.phase = phase; const q = QUESTS[qs.idx], tg = qTarget(); if (!tg) return;
      const col = phase === 'pickup' ? 0x3ff2ff : 0x8cff5a;
      [qBeam, qRing, qDisc].forEach((m) => m.material.color.setHex(col)); qLight.color.setHex(col);
      qGroup.position.set(tg.x, 0, tg.z); qGroup.visible = true; qBuildIcon(q.kind, phase === 'pickup');
      qEl.icon.textContent = q.icon; qEl.title.textContent = 'المهمة ' + (qs.idx + 1) + ' من ' + QUESTS.length + ' • ' + q.item; qEl.sub.textContent = tg.n; qEl.box.classList.add('on');
    }
    function startQuests() {
      if (qs.started) return; qs.started = true; qs.idx = 0;
      setTimeout(() => { qToast('عندي مهمة لك يا بطل!', 'أحمد'); qChime([523, 659, 784]); qSet('pickup'); }, 2200);
    }
    function updateQuest(dt) {
      if (!qs.started || qs.phase === 'none') return;
      const tg = qTarget(); if (!tg) return;
      const px = player.pos.x, pz = player.pos.z, dx = tg.x - px, dz = tg.z - pz, d = Math.hypot(dx, dz), t = state.t;
      const pulse = 0.5 + 0.5 * Math.sin(t * 3);
      qRing.scale.setScalar(1 + 0.12 * pulse); qRing.material.opacity = 0.6 + 0.3 * pulse; qBeam.material.opacity = 0.34 + 0.1 * pulse;
      qIcon.position.y = 1.5 + Math.sin(t * 2.2) * 0.18; qIcon.rotation.y = t * 1.6;
      const nightK = 1 - dayNow();
      qLight.position.set(tg.x, 2.4, tg.z); qLight.intensity = (0.55 + nightK * 1.7) * (0.85 + 0.15 * pulse);
      qEl.dist.textContent = Math.round(d) + ' م';
      if (state.mode === 'play') {
        v3.set(tg.x, 3.4, tg.z); const on = toScreen(v3, qEl.tag, 0) && d > 4;
        qEl.tag.textContent = (qs.phase === 'pickup' ? '⬆ استلام' : '⬇ تسليم') + ' • ' + Math.round(d) + ' م'; qEl.tag.style.opacity = on ? 1 : 0;
        if (d < 2.6 && player.py < 2.2) {
          const q = QUESTS[qs.idx];
          if (qs.phase === 'pickup') { qChime([659, 880]); qToast('استلمت ' + q.item, 'ممتاز!'); qSet('deliver'); }
          else {
            qs.done++; qChime([523, 659, 784, 1047]);
            if (qs.idx + 1 < QUESTS.length) { qToast('تم التوصيل!', 'المهمة ' + qs.done + ' من ' + QUESTS.length); qs.idx++; qs.phase = 'wait'; qGroup.visible = false; qEl.tag.style.opacity = 0; qEl.box.classList.remove('on'); setTimeout(() => qSet('pickup'), 2600); }
            else { qToast('أحسنت! أكملت كل المهام', '★ ' + qs.done + ' من ' + QUESTS.length + ' ★'); qs.phase = 'none'; qGroup.visible = false; qEl.tag.style.opacity = 0; qEl.box.classList.remove('on'); }
          }
        }
      } else qEl.tag.style.opacity = 0;
    }
    function drawQuestMini() {
      if (!qs.started || (qs.phase !== 'pickup' && qs.phase !== 'deliver')) return; const tg = qTarget(); if (!tg) return;
      const dx = tg.x - player.pos.x, dz = tg.z - player.pos.z, d = Math.hypot(dx, dz), mx = 38, k = d > mx ? mx / d : 1;
      const x = player.pos.x + dx * k, z = player.pos.z + dz * k, r = 2.6 + Math.sin(state.t * 5) * 0.5;
      mctx.fillStyle = qs.phase === 'pickup' ? '#3ff2ff' : '#8cff5a'; mctx.strokeStyle = '#fff'; mctx.lineWidth = 0.6;
      mctx.beginPath(); mctx.arc(x, z, r, 0, TWO_PI); mctx.fill(); mctx.stroke();
    }

    /* ---------- خريطة مصغرة ---------- */
    const mm = $('#mini'), mctx = mm.getContext('2d'); const MS = 150; mm.width = mm.height = MS * 2; mm.style.width = mm.style.height = MS + 'px';
    const mapC = document.createElement('canvas'); mapC.width = mapC.height = 840; { const g = mapC.getContext('2d'); g.scale(5, 5); g.translate(84, 84);
      g.fillStyle = '#6b5a45'; g.fillRect(-84, -84, 168, 168);
      g.fillStyle = '#c9b58f'; const pl = world.plaza; g.fillRect(pl.x0, pl.z0, pl.x1 - pl.x0, pl.z1 - pl.z0);
      world.minimap.forEach((b) => { g.fillStyle = b.plaza ? '#b9a67f' : b.mosque ? '#4a9a7a' : '#f2ead8'; g.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0); });
      g.fillStyle = '#2b6f94'; g.fillRect(-84, -84, 168, 4); }
    function drawMini() {
      const s = MS * 2 / 90; mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.clearRect(0, 0, MS * 2, MS * 2); mctx.save();
      mctx.beginPath(); mctx.arc(MS, MS, MS - 3, 0, TWO_PI); mctx.clip(); mctx.fillStyle = '#1b130d'; mctx.fillRect(0, 0, MS * 2, MS * 2);
      mctx.translate(MS, MS); mctx.rotate(cam.yaw); mctx.scale(s, s); mctx.translate(-player.pos.x, -player.pos.z);
      mctx.imageSmoothingEnabled = true; mctx.drawImage(mapC, -84, -84, 168, 168);
      if (state.npcState !== 'done') { const nx = (ahmed.root.position.x + serine.root.position.x) / 2, nz = ahmed.root.position.z; mctx.fillStyle = '#ffd36b'; mctx.beginPath(); mctx.arc(nx, nz, 2.4 + Math.sin(state.t * 4) * 0.5, 0, TWO_PI); mctx.fill(); mctx.strokeStyle = '#fff'; mctx.lineWidth = 0.5; mctx.stroke(); }
      drawQuestMini();
      mctx.restore();
      mctx.save(); mctx.translate(MS, MS); mctx.rotate(cam.yaw - player.face + Math.PI); mctx.fillStyle = '#fff'; mctx.strokeStyle = '#111'; mctx.lineWidth = 2; mctx.beginPath(); mctx.moveTo(0, -11); mctx.lineTo(8, 9); mctx.lineTo(0, 5); mctx.lineTo(-8, 9); mctx.closePath(); mctx.fill(); mctx.stroke(); mctx.restore();
    }

    /* ---------- تجميع (shader compile) ---------- */
    const envMats = []; scene.traverse((o) => { const mt = o.material; if (o.isMesh && mt && mt.isMeshStandardMaterial && !mt.userData.envBase) { mt.userData.envBase = mt.envMapIntensity; envMats.push(mt); } });
    const glowList = M.glowList || [];
    setP(0.94, 'تجميع الظلال والخامات...');
    camera.position.set(world.spawn.x, 8, world.spawn.z + 12); camera.lookAt(world.spawn.x, 1, world.spawn.z);
    sun.position.set(world.spawn.x, 0, world.spawn.z).addScaledVector(sunDir, 120); sun.target.position.set(world.spawn.x, 0, world.spawn.z); sun.target.updateMatrixWorld();
    try { renderer.compile(scene, camera); } catch (e) {}
    renderer.render(scene, camera);
    await wait(120);
    setP(1, 'جاهز!'); prog.shown = 1; prog.target = 1;

    /* ---------- الحلقة ---------- */
    let last = performance.now(), frames = 0, slowT = 0, fpsAvg = 16, walkWasMoving = false, crowdShadows = true;
    const sunRight = new T.Vector3(), sunUp = new T.Vector3(), upv = new T.Vector3(0, 1, 0);
    const lightDir = new T.Vector3(sunDir.x, sunDir.y, sunDir.z);
    function updateSun() {
      sunRight.crossVectors(upv, lightDir).normalize(); sunUp.crossVectors(lightDir, sunRight).normalize();
      const px = player.pos.x, pz = player.pos.z, p = new T.Vector3(px, 0, pz), texel = (SH * 2) / sun.shadow.mapSize.x;
      const a = Math.round(p.dot(sunRight) / texel) * texel, b = Math.round(p.dot(sunUp) / texel) * texel, c = p.dot(lightDir);
      sun.target.position.set(0, 0, 0).addScaledVector(sunRight, a).addScaledVector(sunUp, b).addScaledVector(lightDir, c);
      sun.position.copy(sun.target.position).addScaledVector(lightDir, 140); sun.target.updateMatrixWorld();
    }
    const sunWarm = new T.Color(1.0, 0.55, 0.28), sunNoon = new T.Color(1.0, 0.82, 0.58), moonCol = new T.Color(0.45, 0.58, 1.0);
    const hemiSkyD = new T.Color(0.8, 0.78, 0.76), hemiSkyN = new T.Color(0.18, 0.24, 0.45), hemiGrD = new T.Color(0.55, 0.38, 0.24), hemiGrN = new T.Color(0.07, 0.08, 0.13);
    const cloudDay = new T.Color(1, 0.98, 0.94), cloudNight = new T.Color(0.22, 0.27, 0.42), tmpC = new T.Color();
    let clockT = 0, lampT = 0;
    const lampPos = world.lamps || [];
    function updateTime(dt) {
      if (timeS.auto) timeS.tod = (timeS.tod + dt / DAYLEN) % 1;
      computeSun();
      const day = dayNow(), dusk = duskNow(), night = 1 - day, y = sunDir.y;
      skyMat.uniforms.day.value = day; skyMat.uniforms.dusk.value = dusk;
      if (y > -0.04) { lightDir.copy(sunDir); sun.intensity = 4.4 * sstep(-0.04, 0.25, y); sun.color.copy(sunWarm).lerp(sunNoon, sstep(0.0, 0.5, y)); }
      else { lightDir.copy(sunDir).negate(); sun.intensity = 0.5 * Math.min(1, (-0.04 - y) / 0.2); sun.color.copy(moonCol); }
      hemi.intensity = 0.07 + 0.23 * day; hemi.color.copy(hemiSkyN).lerp(hemiSkyD, day); hemi.groundColor.copy(hemiGrN).lerp(hemiGrD, day);
      renderer.toneMappingExposure = lerp(1.3, 1.22, day);
      scene.fog.color.copy(fogNight).lerp(fogDay, day).lerp(fogDusk, dusk * 0.45 * day);
      const envK = 0.1 + 0.9 * day; for (let i = 0; i < envMats.length; i++) envMats[i].envMapIntensity = envMats[i].userData.envBase * envK;
      const g = sstep(0.1, 0.7, night);
      for (let i = 0; i < glowList.length; i++) { const e = glowList[i]; e[0].emissiveIntensity = e[2] + (e[1] - e[2]) * g; }
      tmpC.copy(cloudNight).lerp(cloudDay, day); if (dusk > 0.2) tmpC.lerp(sunWarm, dusk * 0.3);
      for (let i = 0; i < clouds.length; i++) clouds[i].material.color.copy(tmpC);
      hillMat.color.copy(hillBase).multiplyScalar(0.12 + 0.88 * day);
      // مصابيح قريبة
      lampT -= dt;
      if (lampT <= 0) {
        lampT = 0.25; const px = player.pos.x, pz = player.pos.z, best = [];
        for (let i = 0; i < lampPos.length; i++) { const l = lampPos[i], dx = l[0] - px, dz = l[2] - pz, d2 = dx * dx + dz * dz; if (d2 > 900) continue; let k = best.length; while (k > 0 && best[k - 1][0] > d2) k--; if (k < lampLights.length) { best.splice(k, 0, [d2, l]); if (best.length > lampLights.length) best.pop(); } }
        lampLights.forEach((pl, i) => { if (best[i]) pl.position.set(best[i][1][0], best[i][1][1] - 0.2, best[i][1][2]); else pl.position.set(0, -50, 0); });
      }
      const li = 1.0 * g; lampLights.forEach((pl) => { pl.intensity = li; });
      clockT -= dt; if (clockT <= 0) { clockT = 0.5; const hrs = timeS.tod * 24, hh = Math.floor(hrs), mm = Math.floor((hrs - hh) * 60), h12 = ((hh + 11) % 12) + 1; $('#clock').textContent = String(h12).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + ' ' + (hh >= 12 ? 'م' : 'ص') + (night > 0.6 ? '  •  ليل' : day > 0.9 ? '  •  نهار' : '  •  غروب/فجر'); $('#btnTime').textContent = night > 0.5 ? '☾' : '☀'; }
    }
    function setLimbs(ch, t, amp, sit) {
      const p = ch.parts, s = Math.sin(t) * amp;
      if (!sit) { p.rleg.rotation.x = s; p.lleg.rotation.x = -s; }
      p.rarm.rotation.x = -s * 0.9; p.larm.rotation.x = s * 0.9;
    }
    function frame(now) {
      requestAnimationFrame(frame);
      let dt = (now - last) / 1000; last = now; dt = Math.min(dt, 0.05); state.t += dt; frames++;
      fpsAvg = lerp(fpsAvg, dt * 1000, 0.04);
      if (fpsAvg > 36 && state.mode === 'play') { slowT += dt; if (slowT > 2.5 && pixelRatio > 0.7) { pixelRatio = Math.max(0.7, pixelRatio - 0.15); renderer.setPixelRatio(pixelRatio); renderer.setSize(innerWidth, innerHeight); slowT = 0; fpsAvg = 16; if (pixelRatio < 0.95) crowdShadows = false; } } else slowT = 0;

      /* إدخال */
      let ix = 0, iz = 0, run = false;
      if (state.mode === 'play') {
        if (keys.KeyW || keys.ArrowUp) iz -= 1; if (keys.KeyS || keys.ArrowDown) iz += 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
        if (keys.KeyQ) cam.yaw += dt * 1.8; if (keys.KeyE) cam.yaw -= dt * 1.8;
        run = !!(keys.ShiftLeft || keys.ShiftRight);
        if (joy.active) { ix += joy.x; iz += joy.y; const m = Math.hypot(joy.x, joy.y); if (m > 0.85) run = true; }
        const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; }
      }
      const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
      // الأمام = (-sin, -cos) ، اليمين = (cos, -sin)
      const wdx = ix * cy + iz * sy, wdz = -ix * sy + iz * cy;
      const mag = Math.hypot(ix, iz), speed = (run ? 5.6 : 3.1) * mag;
      const tv = new T.Vector3(mag > 0.01 ? (wdx / mag) * speed : 0, 0, mag > 0.01 ? (wdz / mag) * speed : 0);
      player.vel.lerp(tv, 1 - Math.exp(-12 * dt));
      const moving = player.vel.length() > 0.25;
      let nx = player.pos.x + player.vel.x * dt, nz = player.pos.z + player.vel.z * dt;
      [nx, nz] = resolve(nx, nz, 0.38); player.pos.x = nx; player.pos.z = nz;
      if (moving) { const tgt = Math.atan2(player.vel.x, player.vel.z); player.face += angDiff(player.face, tgt) * (1 - Math.exp(-14 * dt)); player.phase += dt * (run ? 11 : 7.5); }
      // قفز
      if (state.mode === 'play' && (keys.Space || jumpReq) && player.grounded) { player.vy = 6.4; player.grounded = false; state.emote = null; emotesEl.querySelectorAll('button').forEach((bt) => bt.classList.remove('act')); }
      jumpReq = false;
      player.vy -= 17 * dt; player.py += player.vy * dt;
      if (player.py <= 0) { player.py = 0; player.vy = 0; player.grounded = true; }
      if (state.emote && state.emote.name !== 'sit' && false) state.emote = null;
      if (state.emote && (mag > 0.01)) { state.emote = null; emotesEl.querySelectorAll('button').forEach((bt) => bt.classList.remove('act')); }
      const P = player.parts, kk = 1 - Math.exp(-14 * dt), to = (o, ax, v) => { o.rotation[ax] += (v - o.rotation[ax]) * kk; };
      const em = state.emote; let sitY = 0, bounce = 0, faceOff = 0;
      if (em) em.t += dt;
      if (!player.grounded) {
        to(P.rarm, 'x', -2.5); to(P.larm, 'x', -2.5); to(P.rarm, 'z', -0.5); to(P.larm, 'z', 0.5); to(P.rleg, 'x', -0.5); to(P.lleg, 'x', 0.35); to(P.body, 'z', 0); to(P.head, 'z', 0);
      } else if (em) {
        const t = em.t;
        if (em.name === 'wave') { to(P.rarm, 'x', -3.0); to(P.rarm, 'z', Math.sin(t * 9) * 0.5 - 0.1); to(P.larm, 'x', 0); to(P.larm, 'z', 0); to(P.rleg, 'x', 0); to(P.lleg, 'x', 0); to(P.head, 'z', Math.sin(t * 4.5) * 0.06); to(P.body, 'z', 0); if (t > 3.4) { state.emote = null; emotesEl.querySelectorAll('button').forEach((bt) => bt.classList.remove('act')); } }
        else if (em.name === 'dance') { const s = Math.sin(t * 7); to(P.rarm, 'x', -2.2 + s * 0.7); to(P.larm, 'x', -2.2 - s * 0.7); to(P.rarm, 'z', -0.5); to(P.larm, 'z', 0.5); to(P.rleg, 'x', Math.sin(t * 7) * 0.55); to(P.lleg, 'x', -Math.sin(t * 7) * 0.55); to(P.body, 'z', s * 0.12); to(P.head, 'z', -s * 0.16); bounce = Math.abs(Math.sin(t * 7)) * 0.14; faceOff = Math.sin(t * 1.8) * 0.7; }
        else if (em.name === 'clap') { const c = (0.5 + 0.5 * Math.sin(t * 12)) * 0.5; to(P.rarm, 'x', -1.35); to(P.larm, 'x', -1.35); to(P.rarm, 'z', c); to(P.larm, 'z', -c); to(P.rleg, 'x', 0); to(P.lleg, 'x', 0); to(P.head, 'z', 0); to(P.body, 'z', 0); to(P.head, 'x', Math.sin(t * 12) * 0.04); }
        else if (em.name === 'sit') { sitY = -0.2; to(P.rleg, 'x', -Math.PI / 2); to(P.lleg, 'x', -Math.PI / 2); to(P.rarm, 'x', -0.9); to(P.larm, 'x', -0.9); to(P.rarm, 'z', 0); to(P.larm, 'z', 0); to(P.head, 'z', 0); to(P.body, 'z', 0); }
      } else {
        const amp = moving ? (run ? 0.95 : 0.7) * clamp(player.vel.length() / 3, 0.4, 1.2) : 0;
        if (moving) setLimbs(player, player.phase, amp); else { const k = Math.exp(-10 * dt); ['rleg', 'lleg', 'rarm', 'larm'].forEach((n) => { P[n].rotation.x *= k; }); }
        ['rarm', 'larm'].forEach((n) => to(P[n], 'z', 0)); to(P.body, 'z', 0); to(P.head, 'z', 0); to(P.head, 'x', 0);
      }
      const bob = player.grounded && moving ? Math.abs(Math.sin(player.phase)) * 0.045 : 0;
      player.root.position.set(player.pos.x, player.py + bob + sitY + bounce, player.pos.z); player.root.rotation.y = player.face + faceOff;
      player.parts.body.position.y = 18 * PX + (moving ? 0 : Math.sin(state.t * 2) * 0.006);
      camLift += ((player.py * 0.75 + sitY * 0.8) - camLift) * (1 - Math.exp(-8 * dt));
      const wantWalk = state.mode === 'play' && mag > 0.01;
      if (wantWalk && !walkWasMoving) startWalk(); else if (!wantWalk && walkWasMoving) stopWalk();
      walkWasMoving = wantWalk;

      /* سكان الحي */
      const pp = player.pos;
      for (let i = 0; i < crowd.length; i++) {
        const c = crowd[i], rp = c.root.position, dx0 = rp.x - pp.x, dz0 = rp.z - pp.z, d2 = dx0 * dx0 + dz0 * dz0;
        const near = d2 < 110 * 110; c.root.visible = near; if (!near) continue;
        const sh = crowdShadows && d2 < 40 * 40; if (c.sh !== sh) { c.sh = sh; c.root.traverse((o) => { if (o.isMesh) o.castShadow = sh; }); }
        if (c.kind === 'lane') {
          if (c.pause > 0) { c.pause -= dt; setLimbs(c, 0, 0); continue; }
          const ln = c.lane; c.s += c.dir * c.spd * dt;
          if (c.s > ln.b) { c.s = ln.b; c.dir = -1; } if (c.s < ln.a) { c.s = ln.a; c.dir = 1; }
          if (rnd() < dt * 0.04) c.pause = R(2, 6);
          let x = ln.ax === 'z' ? ln.c + c.lat : c.s, z = ln.ax === 'z' ? c.s : ln.c + c.lat;
          c.root.position.set(x, 0, z); const yaw = ln.ax === 'z' ? (c.dir > 0 ? 0 : Math.PI) : (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2); c.root.rotation.y += angDiff(c.root.rotation.y, yaw) * Math.min(1, dt * 8);
          c.phase += dt * c.spd * 5.5; setLimbs(c, c.phase, 0.55);
        } else if (c.kind === 'wander') {
          if (c.pause > 0) { c.pause -= dt; setLimbs(c, 0, 0); continue; }
          const dx = c.tx - rp.x, dz = c.tz - rp.z, d = Math.hypot(dx, dz);
          if (d < 0.5) { c.pause = R(2, 6); c.tx = R(plz.x0 + 3, plz.x1 - 3); c.tz = R(plz.z0 + 4, plz.z1 - 3); continue; }
          rp.x += (dx / d) * c.spd * dt; rp.z += (dz / d) * c.spd * dt;
          const fx = rp.x + 9, fz = rp.z + 68, fd = Math.hypot(fx, fz); if (fd < 3.6) { rp.x += (fx / fd) * (3.6 - fd); rp.z += (fz / fd) * (3.6 - fd); }
          const ey = Math.atan2(dx, dz); c.root.rotation.y += angDiff(c.root.rotation.y, ey) * Math.min(1, dt * 6); c.phase += dt * c.spd * 5.5; setLimbs(c, c.phase, 0.5);
        } else if (c.kind === 'talk') {
          c.phase += dt * 1.6; c.parts.rarm.rotation.x = Math.sin(c.phase) * 0.35 - 0.5 * (Math.sin(c.phase * 0.5) > 0.4 ? 1 : 0); c.parts.head.rotation.y = Math.sin(c.phase * 0.7) * 0.25;
        } else if (c.kind === 'sit') { c.parts.head.rotation.y = Math.sin(state.t * 0.5 + i) * 0.3; }
      }

      /* أحمد وسيرين */
      {
        const d = Math.hypot(pp.x - (ahmed.root.position.x + serine.root.position.x) / 2, pp.z - ahmed.root.position.z);
        for (const [n, base] of [[ahmed, ahmed.baseYaw], [serine, serine.baseYaw]]) {
          const np = n.root.position; let target = base;
          if (d < 12) target = Math.atan2(pp.x - np.x, pp.z - np.z);
          n.root.rotation.y += angDiff(n.root.rotation.y, target) * Math.min(1, dt * 4);
          n.phase += dt * 1.8; n.parts.larm.rotation.x = Math.sin(n.phase) * 0.06; n.parts.rarm.rotation.x = Math.sin(n.phase + 1) * 0.06 + (n === ahmed && (tagA.classList.contains('speaking')) ? Math.sin(state.t * 6) * 0.35 - 0.6 : n === serine && tagS.classList.contains('speaking') ? Math.sin(state.t * 6) * 0.35 - 0.6 : 0);
          n.parts.head.rotation.x = Math.sin(n.phase * 0.8) * 0.03;
        }
        if (state.mode === 'play' && state.npcState === 'idle' && d < 5.6) runConversation();
        if (state.npcState === 'done' && d > 16) state.npcState = 'rearm';
        if (state.npcState === 'rearm') { /* مرة واحدة لكل زيارة: نعيد التفعيل عند الابتعاد */ state.npcState = 'idle'; }
        if (state.bubbleHide > 0) { state.bubbleHide -= dt; if (state.bubbleHide <= 0) bubble.classList.remove('on'); }
        const vis = state.mode === 'play' && d < 40;
        headA.copy(ahmed.root.position); headA.y = 0; headS.copy(serine.root.position); headS.y = 0;
        const okA = vis && toScreen(headA, tagA, 2.15), okS = vis && toScreen(headS, tagS, 2.15);
        tagA.style.opacity = okA ? 1 : 0; tagS.style.opacity = okS ? 1 : 0;
        mid.copy(headA).add(headS).multiplyScalar(0.5);
        const okB = toScreen(mid, bubble, 2.95); if (!okB) bubble.style.opacity = 0; else bubble.style.opacity = '';
        beam.material.opacity = 0.16 + Math.sin(state.t * 2) * 0.05; beam.visible = state.npcState === 'idle' && state.mode !== 'loading' && d > 8;
      }

      /* الكاميرا */
      let tx = pp.x, ty = 1.55 + camLift, tz = pp.z, want = cam.tdist;
      if (state.mode === 'intro') {
        state.introT += dt; const k = clamp(state.introT / 4.6, 0, 1), e = k * k * (3 - 2 * k);
        cam.yaw = lerp(2.5, 0, e); cam.pitch = lerp(0.5, 0.3, e); want = lerp(17, cam.tdist, e);
        if (k >= 1) { state.mode = 'play'; }
        if (state.introT > 0.9 && !state.bannerShown) { state.bannerShown = true; const b = $('#banner'); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 5200) }
      }
      {
        const sy2 = Math.sin(cam.yaw), cy2 = Math.cos(cam.yaw), cp = Math.cos(cam.pitch), spn = Math.sin(cam.pitch), ddx = sy2 * cp, ddy = spn, ddz = cy2 * cp;
        let allowed = want; for (let s = 0.4; s <= want; s += 0.2) { if (solidAt(tx + ddx * s, ty + ddy * s, tz + ddz * s, 0.22)) { allowed = Math.max(0.9, s - 0.3); break; } }
        cam.cur = allowed < cam.cur ? allowed : lerp(cam.cur, allowed, 1 - Math.exp(-4 * dt));
      }
      { const cp = Math.cos(cam.pitch), spn = Math.sin(cam.pitch), sy3 = Math.sin(cam.yaw), cy3 = Math.cos(cam.yaw); camera.position.set(tx + sy3 * cp * cam.cur, ty + spn * cam.cur, tz + cy3 * cp * cam.cur); if (camera.position.y < 0.35) camera.position.y = 0.35; camera.lookAt(tx, ty + 0.1, tz); }
      // إخفاء الشخصية إذا اقتربت الكاميرا جدًا
      player.root.visible = cam.cur > 1.1;

      /* بيئة */
      updateQuest(dt);       updateTime(dt); updateSun(); skyMesh.position.copy(camera.position);
      M.sea.normalMap.offset.x += dt * 0.004; M.sea.normalMap.offset.y += dt * 0.0025;
      M.fountainWater.normalMap.offset.y -= dt * 0.12;
      clouds.forEach((c, i) => { c.position.x += dt * (3 + (i % 4)); if (c.position.x > 1000) c.position.x = -1000; });
      sea.position.x = camera.position.x; sea.position.z = camera.position.z;
      if (frames % 2 === 0 && state.mode === 'play') drawMini();
      renderer.render(scene, camera);
    }

    // اختبار / تصحيح
    window.__setTod = (v) => { timeS.tod = v; timeS.auto = false; };
    window.__game = { qs, QUESTS, startQuests, state, player, cam, camera, world, scene, renderer, ahmed, serine, crowd, keys, joy, resolve, setP };

    window.__bootDone = true;
    state.mode = 'ready';
    const sb = $('#startBtn');
    sb.disabled = false; sb.classList.add('on'); $('#loaderBar').classList.add('done'); clearInterval(tipTimer);
    $('#status').textContent = 'كل شيء جاهز — ادخل الحومة';
    requestAnimationFrame((t) => { last = t; frame(t); });
    sb.addEventListener('click', async () => {
      if (state.mode !== 'ready') return;
      try { await actx.resume(); } catch (e) {}
      state.mode = 'intro'; state.introT = 0; cam.cur = 15;
      $('#loader').classList.add('out'); $('#hud').classList.add('on');
      ambGain.gain.setTargetAtTime(0.045, actx.currentTime, 2);
      setTimeout(() => { $('#loader').style.display = 'none'; }, 1400);
      if (isTouch) $('#hud').classList.add('touch');
    });
  }
  boot().catch((e) => { console.error(e); const s = $('#status'); if (s) s.textContent = 'حدث خطأ أثناء التحميل: ' + (e && e.message ? e.message : e); });
})();
