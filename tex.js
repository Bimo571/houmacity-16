/* حومة سيتي16 — توليد التكستشرات (إجرائي) */
(() => {
  const T = THREE;
  const CC = (window.CC = window.CC || {});
  CC.ANISO = 4;

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  CC.mulberry32 = mulberry32;

  function noiseFn(seed) {
    const r = mulberry32(seed), G = 256, g = new Float32Array(G * G);
    for (let i = 0; i < g.length; i++) g[i] = r();
    return (u, v, px, py) => {
      py = py || px;
      const fx = u * px, fy = v * py, x0 = Math.floor(fx), y0 = Math.floor(fy);
      let tx = fx - x0, ty = fy - y0;
      tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const a = ((x0 % px) + px) % px, b = ((y0 % py) + py) % py, a1 = (a + 1) % px, b1 = (b + 1) % py;
      const v00 = g[b * G + a], v10 = g[b * G + a1], v01 = g[b1 * G + a], v11 = g[b1 * G + a1];
      return v00 + (v10 - v00) * tx + (v01 - v00) * ty + (v00 - v10 - v01 + v11) * tx * ty;
    };
  }
  function fbm(n, u, v, p, o, py) {
    let s = 0, a = 1, t = 0;
    for (let i = 0; i < o; i++) { s += a * n(u, v, p << i, (py || p) << i); t += a; a *= 0.5; }
    return s / t;
  }
  CC.noiseFn = noiseFn; CC.fbm = fbm;

  function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return [c, c.getContext('2d')]; }
  CC.cv = cv;

  function tex(c, srgb = true, rep = true) {
    const t = new T.CanvasTexture(c);
    if (rep) t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = CC.ANISO;
    if (srgb) t.encoding = T.sRGBEncoding;
    return t;
  }
  CC.tex = tex;

  function normalMap(H, S, strength) {
    const [c, ctx] = cv(S), img = ctx.createImageData(S, S), d = img.data;
    for (let y = 0; y < S; y++) {
      const ym = ((y - 1 + S) % S) * S, yp = ((y + 1) % S) * S, yy = y * S;
      for (let x = 0; x < S; x++) {
        const xm = (x - 1 + S) % S, xp = (x + 1) % S;
        const dx = (H[yy + xp] - H[yy + xm]) * strength, dy = (H[yp + x] - H[ym + x]) * strength;
        let nx = -dx, ny = dy, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
        const i = (yy + x) * 4;
        d[i] = (nx * 0.5 + 0.5) * 255; d[i + 1] = (ny * 0.5 + 0.5) * 255; d[i + 2] = (nz * 0.5 + 0.5) * 255; d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return tex(c, false, true);
  }

  /* ---------- جص (طلاء جيري) ---------- */
  CC.genPlaster = (S, seed, dirty) => {
    const [c, ctx] = cv(S), img = ctx.createImageData(S, S), d = img.data, H = new Float32Array(S * S);
    const n = noiseFn(seed);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = x / S, v = y / S;
      const big = fbm(n, u, v, 3, 3), mid = fbm(n, u, v, 9, 3), fine = fbm(n, u, v, 40, 2);
      const streak = fbm(n, u + 0.31, v, 16, 3, 2);
      let l = 0.94 + (big - 0.5) * 0.14 + (mid - 0.5) * 0.12 + (fine - 0.5) * 0.08;
      l -= Math.max(0, streak - 0.52) * (dirty ? 0.55 : 0.32);
      let r = 240 * l, g = 233 * l, b = 220 * l, h = mid * 0.55 + fine * 0.45;
      // مناطق الطوب المكشوف
      const bp = fbm(n, u + 0.6, v + 0.2, 3, 2);
      if (bp + (fine - 0.5) * 0.22 + (mid - 0.5) * 0.12 > (dirty ? 0.72 : 0.8)) {
        const row = Math.floor(v * 28), off = row % 2 ? 0.5 : 0, bx = (u * 14 + off) % 1, by = (v * 28) % 1;
        const mortar = bx < 0.08 || by < 0.14;
        const k = 0.8 + n(Math.floor(u * 14 + off) / 14, row / 28, 17) * 0.4;
        if (mortar) { r = 198 * l; g = 186 * l; b = 168 * l; h = 0.2; }
        else { r = 176 * k * l; g = 96 * k * l; b = 68 * k * l; h = 0.55 + fine * 0.2; }
      }
      const i = (y * S + x) * 4;
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; H[y * S + x] = h;
    }
    ctx.putImageData(img, 0, 0);
    const rng = mulberry32(seed + 9);
    ctx.lineCap = 'round';
    for (let k = 0; k < (dirty ? 9 : 5); k++) {
      let x = rng() * S, y = rng() * S; ctx.strokeStyle = 'rgba(70,58,46,0.38)'; ctx.lineWidth = 1 + rng() * 0.8;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let j = 0; j < 14; j++) { x += (rng() - 0.5) * 16; y += rng() * 14; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    return { map: tex(c), normal: normalMap(H, S, 6.5) };
  };

  /* ---------- حجر القاعدة ---------- */
  CC.genStone = (S) => {
    const [c, ctx] = cv(S), img = ctx.createImageData(S, S), d = img.data, H = new Float32Array(S * S);
    const n = noiseFn(31), rng = mulberry32(5);
    const rows = []; let y0 = 0;
    while (y0 < S) { const h = Math.min(S - y0, 56 + Math.floor(rng() * 48)); rows.push([y0, h]); y0 += h; }
    const stones = [];
    rows.forEach(([ry, rh]) => {
      let x = -Math.floor(rng() * 80);
      while (x < S) { const w = 70 + Math.floor(rng() * 110); stones.push({ x, y: ry, w, h: rh, c: 0.7 + rng() * 0.5, t: rng() }); x += w; }
    });
    const grid = new Int16Array(S * S).fill(-1);
    stones.forEach((s, i) => { for (let yy = s.y; yy < s.y + s.h; yy++) for (let xx = s.x; xx < s.x + s.w; xx++) grid[yy * S + (((xx % S) + S) % S)] = i; });
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const s = stones[grid[y * S + x]], u = x / S, v = y / S;
      const lx = (((x - s.x) % S) + S) % S, ly = y - s.y;
      const edge = Math.min(lx, s.w - lx, ly, s.h - ly);
      const gr = fbm(n, u, v, 24, 3), big = fbm(n, u, v, 5, 2);
      let l = s.c * (0.85 + gr * 0.3) * (0.92 + big * 0.16);
      let r = 160 * l, g = 150 * l, b = 135 * l, h = 0.55 + gr * 0.3;
      if (s.t > 0.7) { r *= 1.05; g *= 0.98; b *= 0.88; }
      if (edge < 3) { const k = edge / 3; r = lerp(70, r, k); g = lerp(64, g, k); b = lerp(56, b, k); h = k * h; }
      const i = (y * S + x) * 4; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; H[y * S + x] = h;
    }
    ctx.putImageData(img, 0, 0);
    return { map: tex(c), normal: normalMap(H, S, 9) };
  };
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- حجارة الأزقة (كوبل) ---------- */
  CC.genCobble = (S) => {
    const [c, ctx] = cv(S), img = ctx.createImageData(S, S), d = img.data, H = new Float32Array(S * S);
    const N = 14, rng = mulberry32(11), n = noiseFn(77);
    const pts = [], cols = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      pts.push([(i + 0.5 + (rng() - 0.5) * 0.75) / N, (j + 0.5 + (rng() - 0.5) * 0.75) / N]);
      cols.push([0.62 + rng() * 0.38, rng()]);
    }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = x / S, v = y / S, cx = Math.floor(u * N), cy = Math.floor(v * N);
      let d1 = 9, d2 = 9, id = 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const gx = cx + ox, gy = cy + oy, wx = ((gx % N) + N) % N, wy = ((gy % N) + N) % N;
        const p = pts[wy * N + wx], px = p[0] + (gx - wx) / N, py = p[1] + (gy - wy) / N;
        const dd = Math.hypot(u - px, v - py) * N;
        if (dd < d1) { d2 = d1; d1 = dd; id = wy * N + wx; } else if (dd < d2) d2 = dd;
      }
      const e = d2 - d1, cl = cols[id];
      const gr = fbm(n, u, v, 30, 3), dirt = fbm(n, u, v, 6, 3);
      let l = cl[0] * (0.82 + gr * 0.36) * (0.85 + dirt * 0.25);
      let r = 150 * l, g = 139 * l, b = 122 * l;
      if (cl[1] > 0.75) { r *= 0.88; g *= 0.92; b *= 1.02; }
      let h = Math.min(1, e * 2.2) * (0.6 + cl[0] * 0.3) + gr * 0.12;
      if (e < 0.13) { const k = e / 0.13; r = lerp(58, r, k); g = lerp(52, g, k); b = lerp(44, b, k); }
      const i = (y * S + x) * 4; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; H[y * S + x] = h;
    }
    ctx.putImageData(img, 0, 0);
    return { map: tex(c), normal: normalMap(H, S, 11) };
  };

  /* ---------- بلاط الساحة ---------- */
  CC.genPaving = (S) => {
    const [c, ctx] = cv(S), img = ctx.createImageData(S, S), d = img.data, H = new Float32Array(S * S);
    const n = noiseFn(91), rng = mulberry32(8), R = 4, CW = S / 3, CH = S / R;
    const sh = []; for (let i = 0; i < 64; i++) sh.push(0.8 + rng() * 0.3);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const row = Math.floor(y / CH), off = row % 2 ? CW / 2 : 0, xx = (x + off) % S, col = Math.floor(xx / CW);
      const lx = xx % CW, ly = y % CH, edge = Math.min(lx, CW - lx, ly, CH - ly);
      const u = x / S, v = y / S, gr = fbm(n, u, v, 30, 3), vein = fbm(n, u * 1, v * 1 + col * 0.13, 5, 3, 2);
      let l = sh[(row * 3 + col) % 64] * (0.88 + gr * 0.22) * (0.92 + vein * 0.14);
      let r = 205 * l, g = 192 * l, b = 168 * l, h = 0.6 + gr * 0.15;
      if (edge < 2.5) { const k = edge / 2.5; r = lerp(90, r, k); g = lerp(82, g, k); b = lerp(70, b, k); h *= k; }
      const i = (y * S + x) * 4; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; H[y * S + x] = h;
    }
    ctx.putImageData(img, 0, 0);
    return { map: tex(c), normal: normalMap(H, S, 7) };
  };

  /* ---------- سطح (خرسانة) ---------- */
  CC.genConcrete = (S) => {
    const [c, ctx] = cv(S), img = ctx.createImageData(S, S), d = img.data, H = new Float32Array(S * S), n = noiseFn(44);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = x / S, v = y / S, a = fbm(n, u, v, 4, 3), b = fbm(n, u, v, 36, 2), st = fbm(n, u, v, 8, 3);
      const l = 0.82 + (a - 0.5) * 0.3 + (b - 0.5) * 0.18 - Math.max(0, st - 0.6) * 0.3;
      const i = (y * S + x) * 4; d[i] = 172 * l; d[i + 1] = 164 * l; d[i + 2] = 150 * l; d[i + 3] = 255; H[y * S + x] = b;
    }
    ctx.putImageData(img, 0, 0);
    return { map: tex(c), normal: normalMap(H, S, 6) };
  };

  /* ---------- قرميد ---------- */
  CC.genTile = (S) => {
    const [c, ctx] = cv(S), img = ctx.createImageData(S, S), d = img.data, H = new Float32Array(S * S), n = noiseFn(23), rng = mulberry32(3);
    const cols = 8, rowsN = 6, cw = S / cols, rh = S / rowsN, tint = [];
    for (let i = 0; i < cols * rowsN; i++) tint.push(0.82 + rng() * 0.32);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const col = Math.floor(x / cw), row = Math.floor(y / rh), fx = (x % cw) / cw, fy = (y % rh) / rh;
      const barrel = Math.sin(Math.PI * fx), over = fy < 0.14 ? fy / 0.14 : 1;
      const t = tint[row * cols + col], u = x / S, v = y / S, gr = fbm(n, u, v, 24, 3), moss = fbm(n, u, v, 6, 3);
      let l = (0.55 + 0.5 * barrel) * (0.55 + 0.45 * over) * t * (0.86 + gr * 0.28);
      let r = 182 * l, g = 84 * l, b = 54 * l;
      if (moss > 0.66) { const k = (moss - 0.66) * 3; r = lerp(r, 90, k); g = lerp(g, 100, k); b = lerp(b, 60, k); }
      const i = (y * S + x) * 4; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; H[y * S + x] = barrel * 0.7 * over + gr * 0.1;
    }
    ctx.putImageData(img, 0, 0);
    return { map: tex(c), normal: normalMap(H, S, 9) };
  };

  /* ---------- خشب ---------- */
  CC.genWood = (S) => {
    const [c, ctx] = cv(S), img = ctx.createImageData(S, S), d = img.data, H = new Float32Array(S * S), n = noiseFn(61), rng = mulberry32(9);
    const pw = S / 4, tint = [0.9, 1.05, 0.95, 1.1];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const p = Math.floor(x / pw), lx = x % pw, u = x / S, v = y / S;
      const grain = fbm(n, u + p * 0.2, v, 6, 4, 1) , ring = Math.sin((grain * 14 + u * 30) * 1.0) * 0.5 + 0.5;
      let l = tint[p] * (0.72 + 0.28 * ring) * (0.9 + fbm(n, u, v, 40, 2, 2) * 0.2);
      let h = 0.5 + ring * 0.2;
      if (lx < 2 || lx > pw - 3) { l *= 0.45; h = 0.1; }
      const i = (y * S + x) * 4; d[i] = 150 * l; d[i + 1] = 118 * l; d[i + 2] = 86 * l; d[i + 3] = 255; H[y * S + x] = h;
    }
    ctx.putImageData(img, 0, 0);
    return { map: tex(c), normal: normalMap(H, S, 6) };
  };

  /* ---------- ماء البحر ---------- */
  CC.genWater = (S) => {
    const H = new Float32Array(S * S), n = noiseFn(12);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = x / S, v = y / S;
      H[y * S + x] = fbm(n, u, v, 8, 4) + 0.5 * Math.sin((fbm(n, u, v, 4, 3) * 9) * 3);
    }
    return normalMap(H, S, 2.2);
  };

  /* ---------- شباك ملتصق (decal) ---------- */
  function archPath(ctx, x, y, w, h) {
    const r = w / 2;
    ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + r); ctx.arc(x + r, y + r, r, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath();
  }
  function planks(ctx, x, y, w, h, col, vertical = true) {
    const g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, shade(col, 0.82)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, 0.78));
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1.2;
    const step = vertical ? w / 4 : h / 7;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); if (vertical) { ctx.moveTo(x + i * step, y); ctx.lineTo(x + i * step, y + h); } ctx.stroke(); }
  }
  function shade(hex, k) {
    const c = new T.Color(hex); return `rgb(${Math.min(255, c.r * 255 * k) | 0},${Math.min(255, c.g * 255 * k) | 0},${Math.min(255, c.b * 255 * k) | 0})`;
  }

  // style: 0 مصاريع مغلقة، 1 قوس بقضبان حديد، 2 نافذة صغيرة بقضبان، 3 مصراعان نصف مفتوحين
  CC.genWindow = (style, col) => {
    const W = 256, Hh = 340, [c, ctx] = cv(W, Hh);
    const x = 26, w = W - 52;
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
    if (style === 1) {
      archPath(ctx, x - 12, 14, w + 24, Hh - 28); ctx.fillStyle = '#e6dccb'; ctx.fill();
      ctx.shadowColor = 'transparent';
      archPath(ctx, x, 26, w, Hh - 52);
      const g = ctx.createLinearGradient(0, 30, 0, Hh); g.addColorStop(0, '#222c36'); g.addColorStop(1, '#0a0e12'); ctx.fillStyle = g; ctx.fill();
      ctx.save(); archPath(ctx, x, 26, w, Hh - 52); ctx.clip();
      ctx.fillStyle = 'rgba(160,190,215,0.16)'; ctx.beginPath(); ctx.moveTo(x, 110); ctx.lineTo(x + w * 0.6, 26); ctx.lineTo(x + w, 26); ctx.lineTo(x + w, 60); ctx.lineTo(x + w * 0.3, 190); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#141414'; ctx.lineWidth = 5;
      for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x + (w * i) / 5, 40); ctx.lineTo(x + (w * i) / 5, Hh - 26); ctx.stroke(); }
      for (const yy of [120, 210]) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(x + w / 2, 120, 22, 0, 6.3); ctx.stroke();
    } else if (style === 2) {
      ctx.fillStyle = '#d9cdb8'; ctx.fillRect(x + 10, 80, w - 20, 180); ctx.shadowColor = 'transparent';
      { const gg = ctx.createLinearGradient(0, 94, 0, 246); gg.addColorStop(0, '#2c3d4e'); gg.addColorStop(1, '#0e151c'); ctx.fillStyle = gg; ctx.fillRect(x + 24, 94, w - 48, 152); ctx.fillStyle = 'rgba(190,215,235,0.18)'; ctx.fillRect(x + 30, 100, 36, 70); }
      ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 6;
      for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + 24 + ((w - 48) * i) / 4, 94); ctx.lineTo(x + 24 + ((w - 48) * i) / 4, 246); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(x + 24, 170); ctx.lineTo(x + w - 24, 170); ctx.stroke();
    } else if (style === 3) {
      ctx.fillStyle = '#e8dfcf'; ctx.fillRect(x - 8, 20, w + 16, Hh - 40); ctx.shadowColor = 'transparent';
      const g = ctx.createLinearGradient(0, 30, 0, Hh); g.addColorStop(0, '#2a3440'); g.addColorStop(1, '#0d1218'); ctx.fillStyle = g; ctx.fillRect(x, 32, w, Hh - 64);
      ctx.fillStyle = 'rgba(236,224,200,0.55)'; ctx.fillRect(x + w * 0.3, 32, w * 0.4, Hh - 64);
      planks(ctx, x, 32, w * 0.3, Hh - 64, col); planks(ctx, x + w * 0.7, 32, w * 0.3, Hh - 64, col);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
      for (let yy = 50; yy < Hh - 40; yy += 14) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w * 0.3, yy); ctx.moveTo(x + w * 0.7, yy); ctx.lineTo(x + w, yy); ctx.stroke(); }
    } else {
      ctx.fillStyle = '#e8dfcf'; ctx.fillRect(x - 8, 20, w + 16, Hh - 40); ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#10151a'; ctx.fillRect(x, 32, w, Hh - 64);
      planks(ctx, x, 32, w / 2 - 1, Hh - 64, col); planks(ctx, x + w / 2 + 1, 32, w / 2 - 1, Hh - 64, col);
      ctx.strokeStyle = 'rgba(0,0,0,0.38)'; ctx.lineWidth = 2;
      for (let yy = 48; yy < Hh - 40; yy += 13) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke(); }
      ctx.fillStyle = '#222'; ctx.fillRect(x + w / 2 - 6, Hh / 2 - 6, 4, 14); ctx.fillRect(x + w / 2 + 2, Hh / 2 - 6, 4, 14);
    }
    return tex(c, true, false);
  };

  CC.genWindowGlow = (style) => {
    if (![1, 2, 3].includes(style)) return null;
    const W = 256, Hh = 340, [c, ctx] = cv(W, Hh), x = 26, w = W - 52;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, Hh);
    const g = ctx.createLinearGradient(0, 30, 0, Hh); g.addColorStop(0, '#ffcf80'); g.addColorStop(1, '#ff9a3c'); ctx.fillStyle = g;
    if (style === 1) { archPath(ctx, x, 26, w, Hh - 52); ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 5; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x + (w * i) / 5, 40); ctx.lineTo(x + (w * i) / 5, Hh - 26); ctx.stroke(); } for (const yy of [120, 210]) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke(); } }
    else if (style === 2) { ctx.fillRect(x + 24, 94, w - 48, 152); ctx.strokeStyle = '#000'; ctx.lineWidth = 6; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + 24 + ((w - 48) * i) / 4, 94); ctx.lineTo(x + 24 + ((w - 48) * i) / 4, 246); ctx.stroke(); } }
    else { ctx.fillRect(x + w * 0.3, 32, w * 0.4, Hh - 64); }
    return tex(c, true, false);
  };

  /* ---------- باب مقوّس ---------- */
  CC.genDoor = (col) => {
    const W = 256, Hh = 384, [c, ctx] = cv(W, Hh);
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
    archPath(ctx, 12, 8, W - 24, Hh - 8); ctx.fillStyle = '#d6c9b1'; ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.save(); archPath(ctx, 12, 8, W - 24, Hh - 8); ctx.clip();
    ctx.strokeStyle = 'rgba(70,55,40,0.45)'; ctx.lineWidth = 2;
    for (let a = 0; a < 15; a++) { const ang = Math.PI + (a / 14) * Math.PI; ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(ang) * 88, 8 + 116 + Math.sin(ang) * 88); ctx.lineTo(W / 2 + Math.cos(ang) * 116, 124 + Math.sin(ang) * 116); ctx.stroke(); }
    ctx.restore();
    const x = 36, w = W - 72;
    archPath(ctx, x, 36, w, Hh - 36);
    ctx.save(); ctx.clip();
    planks(ctx, x, 36, w, Hh - 36, col);
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 3;
    for (const yy of [150, 300]) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke(); }
    ctx.fillStyle = '#16120e'; for (const yy of [150, 300]) ctx.fillRect(x, yy - 7, w, 14);
    ctx.fillStyle = '#26211b';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) { ctx.beginPath(); ctx.arc(x + 20 + i * ((w - 40) / 3), 70 + j * 44, 3.5, 0, 6.3); ctx.fill(); }
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(W / 2, 36); ctx.lineTo(W / 2, Hh); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#b08a3e'; ctx.beginPath(); ctx.arc(W / 2 + 22, 240, 9, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.arc(W / 2 - 22, 240, 9, 0, 6.3); ctx.fill();
    return tex(c, true, false);
  };

  /* ---------- مشربية (خشب مشبك) ---------- */
  CC.genLattice = () => {
    const S = 128, [c, ctx] = cv(S);
    ctx.fillStyle = '#2a1c12'; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#7b5532'; ctx.lineWidth = 6;
    for (let i = -S; i < S * 2; i += 32) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + S, S); ctx.moveTo(i + S, 0); ctx.lineTo(i, S); ctx.stroke(); }
    ctx.strokeStyle = '#a07646'; ctx.lineWidth = 2;
    for (let i = -S; i < S * 2; i += 32) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + S, S); ctx.stroke(); }
    return tex(c);
  };

  /* ---------- درابزين حديد (alpha) ---------- */
  CC.genRailing = () => {
    const [c, ctx] = cv(256, 128);
    ctx.strokeStyle = '#14161a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(256, 8); ctx.moveTo(0, 122); ctx.lineTo(256, 122); ctx.stroke();
    ctx.lineWidth = 3.5;
    for (let x = 8; x < 256; x += 16) { ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, 122); ctx.stroke(); }
    ctx.lineWidth = 3;
    for (let x = 0; x < 256; x += 64) { ctx.beginPath(); ctx.arc(x + 32, 64, 20, 0, 6.3); ctx.stroke(); }
    return tex(c, true, false);
  };

  /* ---------- مظلات مخططة ---------- */
  CC.genAwning = (c1, c2) => {
    const [c, ctx] = cv(128, 64);
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? c2 : c1; ctx.fillRect(i * 16, 0, 16, 64); }
    const img = ctx.getImageData(0, 0, 128, 64), d = img.data, r = mulberry32(4);
    for (let i = 0; i < d.length; i += 4) { const k = 0.92 + r() * 0.12; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; }
    ctx.putImageData(img, 0, 0);
    return tex(c);
  };

  /* ---------- زرابي معلّقة ---------- */
  CC.genRug = (a, b, cc) => {
    const [c, ctx] = cv(128, 192);
    ctx.fillStyle = a; ctx.fillRect(0, 0, 128, 192);
    ctx.strokeStyle = b; ctx.lineWidth = 6; ctx.strokeRect(8, 8, 112, 176);
    ctx.fillStyle = cc;
    for (let j = 0; j < 4; j++) {
      ctx.beginPath(); const cy = 36 + j * 40; ctx.moveTo(64, cy - 22); ctx.lineTo(90, cy); ctx.lineTo(64, cy + 22); ctx.lineTo(38, cy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = b; ctx.beginPath(); ctx.arc(64, cy, 6, 0, 6.3); ctx.fill(); ctx.fillStyle = cc;
    }
    ctx.fillStyle = '#e8dcc0'; for (let x = 4; x < 128; x += 8) { ctx.fillRect(x, 186, 3, 6); ctx.fillRect(x, 0, 3, 5); }
    return tex(c, true, false);
  };

  /* ---------- مدخل محل (داخل مظلم) ---------- */
  CC.genShopInside = () => {
    const [c, ctx] = cv(256, 256);
    const g = ctx.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#2a1d14'); g.addColorStop(1, '#4a3322'); ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(255,214,150,0.22)'; ctx.fillRect(0, 0, 256, 20);
    const r = mulberry32(21);
    for (let row = 0; row < 3; row++) {
      ctx.fillStyle = '#1b130d'; ctx.fillRect(10, 56 + row * 62, 236, 5);
      for (let i = 0; i < 12; i++) {
        const hh = 16 + r() * 26; ctx.fillStyle = ['#b44a30', '#d9a441', '#3d6f5e', '#e0d6c2', '#6a3f7a', '#2e5c90'][Math.floor(r() * 6)];
        ctx.fillRect(14 + i * 19.5, 56 + row * 62 - hh, 14, hh);
      }
    }
    return tex(c, true, false);
  };

  /* ---------- لافتات المحلات ---------- */
  CC.genSign = (text, bg, fg, border) => {
    const [c, ctx] = cv(512, 128);
    const g = ctx.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, shade(bg, 1.15)); g.addColorStop(1, shade(bg, 0.85)); ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = border; ctx.lineWidth = 7; ctx.strokeRect(8, 8, 496, 112);
    ctx.lineWidth = 2; ctx.strokeRect(18, 18, 476, 92);
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl';
    let fs = 64; ctx.font = `700 ${fs}px "Reem Kufi","Cairo",sans-serif`;
    while (ctx.measureText(text).width > 420 && fs > 24) { fs -= 4; ctx.font = `700 ${fs}px "Reem Kufi","Cairo",sans-serif`; }
    ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
    ctx.fillText(text, 256, 68);
    return tex(c, true, false);
  };

  /* ---------- لافتة الترحيب ---------- */
  CC.genWelcome = (logoImg) => {
    const W = 1024, Hh = 400, [c, ctx] = cv(W, Hh);
    const g = ctx.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, '#173f7a'); g.addColorStop(1, '#0c2653'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh);
    // زخرفة زليج
    ctx.save(); ctx.globalAlpha = 0.16; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    for (let x = 0; x < W; x += 48) for (let y = 0; y < Hh; y += 48) { ctx.beginPath(); ctx.moveTo(x + 24, y); ctx.lineTo(x + 48, y + 24); ctx.lineTo(x + 24, y + 48); ctx.lineTo(x, y + 24); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.arc(x + 24, y + 24, 8, 0, 6.3); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 12; ctx.strokeRect(14, 14, W - 28, Hh - 28);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(34, 34, W - 68, Hh - 68);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl';
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#ffe9a8'; ctx.font = '700 84px "Reem Kufi","Cairo",sans-serif';
    ctx.fillText('مرحبا بك في', 650, 125);
    ctx.fillStyle = '#ffffff'; let fs = 160; ctx.font = `700 ${fs}px "Reem Kufi","Cairo",sans-serif`;
    while (ctx.measureText('حومة سيتي16').width > 640 && fs > 60) { fs -= 6; ctx.font = `700 ${fs}px "Reem Kufi","Cairo",sans-serif`; }
    ctx.fillText('حومة سيتي16', 650, 270);
    if (logoImg) {
      ctx.shadowColor = 'transparent';
      ctx.save(); ctx.beginPath(); const lx = 62, ly = 100, ls = 200, rr = 28;
      ctx.moveTo(lx + rr, ly); ctx.arcTo(lx + ls, ly, lx + ls, ly + ls, rr); ctx.arcTo(lx + ls, ly + ls, lx, ly + ls, rr); ctx.arcTo(lx, ly + ls, lx, ly, rr); ctx.arcTo(lx, ly, lx + ls, ly, rr); ctx.closePath(); ctx.clip();
      ctx.drawImage(logoImg, lx, ly, ls, ls); ctx.restore();
      ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 6; ctx.strokeRect(62, 100, 200, 200);
    }
    return tex(c, true, false);
  };

  /* ---------- سحابة ---------- */
  CC.genCloud = () => {
    const [c, ctx] = cv(512, 256), r = mulberry32(2);
    const puff = (x, y, rad, a, col) => { const g = ctx.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.6, `rgba(${col},${a * 0.55})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); };
    for (let i = 0; i < 22; i++) { const x = 90 + r() * 330, y = 150 + r() * 26, rad = 34 + r() * 40; puff(x, y + 14, rad, 0.55, '176,196,222'); }
    for (let i = 0; i < 34; i++) { const x = 80 + r() * 350, y = 110 + r() * 60 - Math.abs(x - 256) * 0.12, rad = 28 + r() * 46; puff(x, y, rad, 0.9, '255,255,255'); }
    for (let i = 0; i < 12; i++) { const x = 120 + r() * 270, y = 90 + r() * 40, rad = 22 + r() * 30; puff(x, y, rad, 0.8, '255,250,238'); }
    return tex(c, true, false);
  };
})();
