/* حومة سيتي16 — المواد وبناء حي القصبة */
(() => {
  const T = THREE, CC = window.CC;
  const TS = {}; // حجم التكرار بالأمتار لكل مادة

  /* ====================== المواد ====================== */
  CC.makeMaterials = (logoImg, onStep) => {
    const M = {};
    const std = (key, o, ts, ud) => {
      const m = new T.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.92, metalness: 0, envMapIntensity: 0.55 }, o));
      m.userData = Object.assign({ ts: ts || 4 }, ud || {}); TS[key] = ts || 4; M[key] = m; return m;
    };
    const pc = CC.genPlaster(512, 5, false), pd = CC.genPlaster(512, 19, true);
    const tints = [[0xffffff, pc], [0xf6e4bf, pc], [0xc4dcee, pc], [0xeed49a, pd], [0xecc7b8, pd], [0xf4efe6, pd]];
    tints.forEach(([col, t], i) => std('pl' + i, { map: t.map, normalMap: t.normal, normalScale: new T.Vector2(1.6, 1.6), color: col }, 4));
    const st = CC.genStone(512); std('stone', { map: st.map, normalMap: st.normal, roughness: 0.85, normalScale: new T.Vector2(1.8, 1.8) }, 3);
    const co = CC.genCobble(512); std('ground', { map: co.map, normalMap: co.normal, roughness: 0.88, normalScale: new T.Vector2(1.9, 1.9) }, 4);
    const pv = CC.genPaving(512); std('paving', { map: pv.map, normalMap: pv.normal, roughness: 0.75, normalScale: new T.Vector2(1.5, 1.5) }, 5);
    const cn = CC.genConcrete(256); std('terrace', { map: cn.map, normalMap: cn.normal, roughness: 0.95 }, 4);
    const tl = CC.genTile(256); std('tile', { map: tl.map, normalMap: tl.normal, roughness: 0.7, normalScale: new T.Vector2(1.9, 1.9) }, 2.4, {});
    TS.tile = 2.4;
    onStep && onStep(0.5);
    const wd = CC.genWood(256);
    [['woodB', 0xffffff], ['woodBlue', 0x6f9ad0], ['woodGreen', 0x7ba88a], ['woodDark', 0x7a5a45]].forEach(([k, c]) => std(k, { map: wd.map, normalMap: wd.normal, color: c, roughness: 0.78 }, 2));
    std('lattice', { map: CC.genLattice(), roughness: 0.8 }, 1.1);
    std('flat', { roughness: 0.85 }, 1);
    std('metal', { color: 0x30343a, roughness: 0.45, metalness: 0.7 }, 1);
    std('lamp', { color: 0xffe0a0, emissive: 0xffb34a, emissiveIntensity: 1.6, roughness: 0.4 }, 1); (M.glowList = M.glowList || []).push([M.lamp, 4.5, 0.5]);
    // ديكال
    const dec = (key, map, extra) => {
      const m = std(key, Object.assign({ map, alphaTest: 0.45, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, extra || {}), 1, { decal: true }); return m;
    };
    const wins = [[0, '#3f78c0'], [0, '#3f8a5c'], [0, '#7a5638'], [1, '#000'], [2, '#000'], [3, '#3f78c0'], [3, '#3f8a5c'], [0, '#c9c2b0']];
    M.glowList = [];
    wins.forEach(([s, c], i) => { const gm = CC.genWindowGlow(s); const m = dec('win' + i, CC.genWindow(s, c), gm ? { emissive: 0xffffff, emissiveMap: gm, emissiveIntensity: 0 } : {}); if (gm) M.glowList.push([m, 1.5, 0]); });
    ['#2f6db3', '#2f7a50', '#6b4a2e', '#8d2f2a', '#c79a2e'].forEach((c, i) => dec('door' + i, CC.genDoor(c)));
    dec('railing', CC.genRailing(), { side: T.DoubleSide });
    { const sm = CC.genShopInside(); M.glowList.push([dec('shopIn', sm, { emissive: 0xffffff, emissiveMap: sm, emissiveIntensity: 0 }), 0.9, 0]); }
    [['#b7342c', '#f3ead8'], ['#2c5fa5', '#f3ead8'], ['#2e7d52', '#efe3c0'], ['#d98a1f', '#f6efe0']].forEach(([a, b], i) =>
      std('awn' + i, { map: CC.genAwning(a, b), side: T.DoubleSide, roughness: 0.95 }, 1.6));
    [['#8d2a2a', '#e5c36b', '#2f4b7a'], ['#2e4e6e', '#e8d9b0', '#b4442f'], ['#4a6b3a', '#f0cf7a', '#7a2f2f']].forEach(([a, b, c], i) => dec('rug' + i, CC.genRug(a, b, c), { alphaTest: 0.1 }));
    const names = ['مخبزة الأمل', 'عطارة القصبة', 'قهوة الحومة', 'خضر وفواكه', 'حلويات الجزائر', 'مجوهرات', 'لحوم وشواء', 'صناعة تقليدية', 'ملابس عصرية', 'مكتبة النور', 'حلاق الحومة', 'هاتف وإكسسوار', 'بقالة العائلة', 'زرابي ونحاس'];
    const pal = [['#1f5d3a', '#fff3cf', '#e0b54a'], ['#7b1f1f', '#fff3cf', '#e0b54a'], ['#16365f', '#ffffff', '#e0b54a'], ['#efe3c2', '#3a2514', '#7a5a2f'], ['#2b2b2b', '#f4d36a', '#f4d36a']];
    names.forEach((n, i) => { const p = pal[i % pal.length]; dec('sign' + i, CC.genSign(n, p[0], p[1], p[2])); });
    CC.signCount = names.length;
    { const wt = CC.genWelcome(logoImg); M.glowList.push([dec('welcome', wt, { emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: 0 }), 0.5, 0]); }
    const wm = new T.MeshStandardMaterial({ color: 0x0a6aa8, roughness: 0.1, metalness: 0.1, normalMap: CC.genWater(256), normalScale: new T.Vector2(0.8, 0.8), envMapIntensity: 0.8, transparent: true, opacity: 0.95 });
    wm.normalMap.repeat.set(60, 60); M.sea = wm;
    const fw = new T.MeshStandardMaterial({ color: 0x4aa6c4, roughness: 0.08, normalMap: wm.normalMap.clone(), envMapIntensity: 1.5, transparent: true, opacity: 0.85 });
    fw.normalMap.needsUpdate = true; fw.normalMap.repeat.set(3, 3); M.fountainWater = fw;
    return M;
  };

  /* ====================== بناء العالم ====================== */
  CC.buildWorld = (scene, M, seed) => {
    const rnd = CC.mulberry32(seed || 1612);
    const R = (a, b) => a + (b - a) * rnd(), RI = (a, b) => Math.floor(R(a, b + 1)), pick = (a) => a[Math.floor(rnd() * a.length)];
    const chance = (p) => rnd() < p;
    const batches = new Map(), tmp = new T.Vector3();
    const colliders = [], bridges = [], dynamic = [], minimap = [], lamps = [];

    function getB(key, x, z) {
      const k = Math.floor((x + 120) / 36) + '_' + Math.floor((z + 120) / 36) + '|' + key;
      let b = batches.get(k); if (!b) { b = { key, pos: [], nor: [], uv: [], col: [], idx: [], n: 0 }; batches.set(k, b); } return b;
    }
    function quad(key, P, UV, C) {
      const b = getB(key, P[0][0], P[0][2]);
      const ux = P[1][0] - P[0][0], uy = P[1][1] - P[0][1], uz = P[1][2] - P[0][2], vx = P[3][0] - P[0][0], vy = P[3][1] - P[0][1], vz = P[3][2] - P[0][2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const base = b.n;
      for (let k = 0; k < 4; k++) { b.pos.push(P[k][0], P[k][1], P[k][2]); b.nor.push(nx, ny, nz); b.uv.push(UV[k][0], UV[k][1]); const c = C[k]; b.col.push(c[0], c[1], c[2]); }
      b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3); b.n += 4;
    }
    const W1 = [1, 1, 1];
    function box(key, cx, cy, cz, w, h, d, o) {
      o = o || {}; if (key === 'lamp') lamps.push([cx, cy, cz]);
      const ts = TS[key] || 4, hw = w / 2, hh = h / 2, hd = d / 2, tc = o.color || W1;
      const sb = o.sb === undefined ? 1 : o.sb, st = o.st === undefined ? 1 : o.st, sp = o.sp === undefined ? 1 : o.sp;
      let M4 = null;
      if (o.rx || o.ry || o.rz) M4 = new T.Matrix4().makeRotationFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0));
      const v = (x, y, z) => { if (M4) { tmp.set(x, y, z).applyMatrix4(M4); return [cx + tmp.x, cy + tmp.y, cz + tmp.z]; } return [cx + x, cy + y, cz + z]; };
      const uo = rnd(), vo = rnd(), skip = o.skip || '';
      const cb = [tc[0] * sb, tc[1] * sb, tc[2] * sb], ct = [tc[0] * st, tc[1] * st, tc[2] * st], cp = [tc[0] * sp, tc[1] * sp, tc[2] * sp], cn = [tc[0] * 0.5, tc[1] * 0.5, tc[2] * 0.5];
      const uv = (a, b) => [[uo, vo], [uo + a / ts, vo], [uo + a / ts, vo + b / ts], [uo, vo + b / ts]];
      if (!skip.includes('px')) quad(key, [v(hw, -hh, hd), v(hw, -hh, -hd), v(hw, hh, -hd), v(hw, hh, hd)], uv(d, h), [cb, cb, ct, ct]);
      if (!skip.includes('nx')) quad(key, [v(-hw, -hh, -hd), v(-hw, -hh, hd), v(-hw, hh, hd), v(-hw, hh, -hd)], uv(d, h), [cb, cb, ct, ct]);
      if (!skip.includes('pz')) quad(key, [v(-hw, -hh, hd), v(hw, -hh, hd), v(hw, hh, hd), v(-hw, hh, hd)], uv(w, h), [cb, cb, ct, ct]);
      if (!skip.includes('nz')) quad(key, [v(hw, -hh, -hd), v(-hw, -hh, -hd), v(-hw, hh, -hd), v(hw, hh, -hd)], uv(w, h), [cb, cb, ct, ct]);
      if (!skip.includes('py')) quad(key, [v(-hw, hh, hd), v(hw, hh, hd), v(hw, hh, -hd), v(-hw, hh, -hd)], uv(w, d), [cp, cp, cp, cp]);
      if (!skip.includes('ny')) quad(key, [v(-hw, -hh, -hd), v(hw, -hh, -hd), v(hw, -hh, hd), v(-hw, -hh, hd)], uv(w, d), [cn, cn, cn, cn]);
    }
    function geo(key, g, x, y, z, o) {
      o = o || {}; if (key === 'lamp') lamps.push([x, y, z]);
      const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new T.Vector3(o.sx || 1, o.sy || 1, o.sz || 1));
      const nm = new T.Matrix3().getNormalMatrix(m), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, idx = g.index;
      const b = getB(key, x, z), base = b.n, c = o.color || W1, v3 = new T.Vector3();
      for (let i = 0; i < p.count; i++) {
        v3.fromBufferAttribute(p, i).applyMatrix4(m); b.pos.push(v3.x, v3.y, v3.z);
        v3.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); b.nor.push(v3.x, v3.y, v3.z);
        b.uv.push(u.getX(i) * (o.us || 1), u.getY(i) * (o.vs || 1));
        const sh = o.shadeY ? 0.7 + 0.3 * Math.min(1, Math.max(0, (p.getY(i) / (o.shadeY)) + 0.5)) : 1; b.col.push(c[0] * sh, c[1] * sh, c[2] * sh);
      }
      if (idx) { for (let i = 0; i < idx.count; i++) b.idx.push(base + idx.getX(i)); } else { for (let i = 0; i < p.count; i++) b.idx.push(base + i); }
      b.n += p.count; g.dispose();
    }
    const addCol = (cx, cz, w, d, y0, y1) => colliders.push({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, y0: y0 || 0, y1: y1 || 99 });

    /* ---- إطار الواجهة ---- */
    const GH = 3.4, FH = 3.0, OV = 0.45;
    function frame(p, side) {
      switch (side) {
        case 'S': return { px: p.x0, pz: p.z1, rx: 1, rz: 0, nx: 0, nz: 1, L: p.x1 - p.x0 };
        case 'N': return { px: p.x1, pz: p.z0, rx: -1, rz: 0, nx: 0, nz: -1, L: p.x1 - p.x0 };
        case 'E': return { px: p.x1, pz: p.z1, rx: 0, rz: -1, nx: 1, nz: 0, L: p.z1 - p.z0 };
        default: return { px: p.x0, pz: p.z0, rx: 0, rz: 1, nx: -1, nz: 0, L: p.z1 - p.z0 };
      }
    }
    const wxz = (F, s, n) => [F.px + F.rx * s + F.nx * n, F.pz + F.rz * s + F.nz * n];
    function fbox(key, F, off, s, y0, n, len, h, thick, o) {
      const [x, z] = wxz(F, s, off + n), ax = Math.abs(F.rx) > 0.5;
      box(key, x, y0 + h / 2, z, ax ? len : thick, h, ax ? thick : len, o);
    }
    function decal(key, F, off, s0, s1, y0, y1, n, uvr) {
      n = n === undefined ? 0.025 : n; const a = wxz(F, s0, off + n), b = wxz(F, s1, off + n);
      const u = uvr || [0, 1];
      quad(key, [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [[u[0], 0], [u[1], 0], [u[1], 1], [u[0], 1]], [W1, W1, W1, W1]);
    }
    const dyn = (m) => { dynamic.push(m); };

    /* ---- نافذة ---- */
    function windowAt(F, off, s, yb, kind, ctx) {
      const ww = 1.13, wh = 1.5;
      if (kind === 'bay') {
        const bw = 1.7, bh = 1.9, pr = 0.62;
        fbox('lattice', F, off, s, yb - 0.1, pr / 2, bw, bh, pr, { sb: 0.8 });
        fbox('woodDark', F, off, s, yb + bh - 0.1, pr / 2, bw + 0.2, 0.14, pr + 0.16);
        fbox('woodDark', F, off, s, yb - 0.24, pr / 2, bw + 0.2, 0.14, pr + 0.16);
        fbox('woodDark', F, off, s, yb - 0.9, 0.1, 0.12, 0.7, 0.2, { rx: 0 });
        return;
      }
      const mk = kind === 'bal' ? pick(['win0', 'win1', 'win5', 'win6']) : pick(['win0', 'win1', 'win2', 'win3', 'win5', 'win6', 'win7']);
      decal(mk, F, off, s - ww / 2, s + ww / 2, yb, yb + wh);
      fbox('pl5', F, off, s, yb - 0.1, 0.1, ww + 0.34, 0.1, 0.26, { color: [0.95, 0.93, 0.88] });
      fbox('pl5', F, off, s, yb + wh, 0.06, ww + 0.26, 0.13, 0.16);
      fbox('pl5', F, off, s - ww / 2 - 0.05, yb, 0.04, 0.1, wh, 0.12);
      fbox('pl5', F, off, s + ww / 2 + 0.05, yb, 0.04, 0.1, wh, 0.12);
      if (kind === 'bal') {
        fbox('terrace', F, off, s, yb - 0.2, 0.36, ww + 0.9, 0.12, 0.72, { color: [0.95, 0.92, 0.88] });
        decal('railing', F, off, s - (ww + 0.9) / 2, s + (ww + 0.9) / 2, yb - 0.08, yb + 0.85, 0.7);
        const ax = Math.abs(F.rx) > 0.5;
      } else if (chance(0.25) && ctx.potOk) {
        const [x, z] = wxz(F, s + R(-0.3, 0.3), off + 0.2);
        box('flat', x, yb + 0.06 + 0.12, z, 0.26, 0.24, 0.26, { color: [0.7, 0.34, 0.2] });
        geo('flat', new T.SphereGeometry(0.22, 8, 6), x, yb + 0.42, z, { color: [0.2 + R(0, 0.1), 0.45 + R(0, 0.2), 0.18], sy: 0.8 });
      }
    }

    /* ---- واجهة محل ---- */
    function shopfront(F, L, plot) {
      const sw = Math.min(L - 1.6, R(3, 4.4)), s0 = R(0.8, L - sw - 0.8);
      const sc = s0 + sw / 2, si = RI(0, CC.signCount - 1), aw = 'awn' + RI(0, 3);
      decal('shopIn', F, 0, s0, s0 + sw, 0, 2.45, 0.02);
      fbox('stone', F, 0, s0 - 0.14, 0, 0.1, 0.28, 2.7, 0.22); fbox('stone', F, 0, s0 + sw + 0.14, 0, 0.1, 0.28, 2.7, 0.22);
      fbox('stone', F, 0, sc, 2.45, 0.1, sw + 0.56, 0.24, 0.22);
      const sgw = Math.min(2.6, sw + 0.5), sgh = sgw / 4;
      decal('sign' + si, F, 0, sc - sgw / 2, sc + sgw / 2, 2.72, 2.72 + sgh, 0.04);
      const A = wxz(F, s0 - 0.2, 0.02), B = wxz(F, s0 + sw + 0.2, 0.02), C = wxz(F, s0 + sw + 0.2, 1.35), D = wxz(F, s0 - 0.2, 1.35);
      const au = (sw + 0.4) / 1.6;
      quad(aw, [[A[0], 2.55, A[1]], [B[0], 2.55, B[1]], [C[0], 2.05, C[1]], [D[0], 2.05, D[1]]], [[0, 0], [au, 0], [au, 0.8], [0, 0.8]], [W1, W1, [0.9, 0.9, 0.9], [0.9, 0.9, 0.9]]);
      fbox('woodB', F, 0, sc, 0, 0.62, sw - 0.5, 0.92, 0.55);
      fbox('woodDark', F, 0, sc, 0.92, 0.62, sw - 0.4, 0.06, 0.65);
      const [cx, cz] = wxz(F, sc, 0.62), ax = Math.abs(F.rx) > 0.5; addCol(cx, cz, ax ? sw - 0.4 : 0.6, ax ? 0.6 : sw - 0.4);
      const cols = [[0.85, 0.2, 0.15], [0.95, 0.7, 0.15], [0.25, 0.6, 0.25], [0.9, 0.5, 0.1], [0.55, 0.15, 0.55], [0.95, 0.9, 0.8]];
      for (let i = 0; i < 7; i++) fbox('flat', F, 0, s0 + 0.5 + (i * (sw - 1)) / 6, 0.98, 0.62 + R(-0.12, 0.12), R(0.2, 0.34), R(0.14, 0.32), R(0.2, 0.34), { color: pick(cols) });
      if (chance(0.7)) { // صناديق خضر على الأرض
        const cs = s0 + (chance(0.5) ? -0.5 : sw + 0.5);
        for (let k = 0; k < 2; k++) {
          fbox('woodB', F, 0, cs, k * 0.4, 0.5, 0.7, 0.4, 0.5);
          for (let j = 0; j < 4; j++) fbox('flat', F, 0, cs + R(-0.25, 0.25), k * 0.4 + 0.4, 0.5 + R(-0.15, 0.15), 0.2, 0.15, 0.2, { color: pick(cols) });
        }
      }
      if (chance(0.5)) { const rs = chance(0.5) ? s0 - 0.8 : s0 + sw + 0.8; if (rs > 0.4 && rs < L - 0.4) decal('rug' + RI(0, 2), F, 0, rs - 0.4, rs + 0.4, 1.0, 2.5, 0.04); }
      // فانوس
      const [lx, lz] = wxz(F, s0 + sw + 0.14, 0.3); geo('lamp', new T.SphereGeometry(0.1, 8, 6), lx, 2.3, lz);
    }

    /* ---- بيت ---- */
    function house(p) {
      const f = p.floors, H = GH + (f - 1) * FH, ex = p.ex, pl = p.pl, cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2;
      box(pl, cx, GH / 2, cz, p.x1 - p.x0, GH, p.z1 - p.z0, { sb: 0.78, st: 1 });
      const ux0 = p.x0 - (ex.W ? OV : 0), ux1 = p.x1 + (ex.E ? OV : 0), uz0 = p.z0 - (ex.N ? OV : 0), uz1 = p.z1 + (ex.S ? OV : 0);
      box(pl, (ux0 + ux1) / 2, GH + (H - GH) / 2, (uz0 + uz1) / 2, ux1 - ux0, H - GH, uz1 - uz0, { sb: 0.95, st: 1, sp: 1 });
      addCol(cx, cz, p.x1 - p.x0, p.z1 - p.z0);
      minimap.push({ x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1, h: H });
      // سطح
      const pitched = !p.perim && chance(0.3) && f <= 3;
      if (pitched) {
        const rise = Math.min(2.4, Math.min(ux1 - ux0, uz1 - uz0) * 0.3), ov = 0.45, y = H, along = (ux1 - ux0) >= (uz1 - uz0);
        const x0 = ux0, x1 = ux1, z0 = uz0, z1 = uz1, xc = (x0 + x1) / 2, zc = (z0 + z1) / 2, ts = 2.4;
        const a = (P, uvs) => quad('tile', P, uvs, [W1, W1, [0.95, 0.95, 0.95], [0.95, 0.95, 0.95]]);
        const len = along ? x1 - x0 + 2 * ov : z1 - z0 + 2 * ov, slope = Math.hypot(along ? (z1 - z0) / 2 + ov : (x1 - x0) / 2 + ov, rise);
        const uu = [[0, 0], [len / ts, 0], [len / ts, slope / ts], [0, slope / ts]];
        if (along) {
          a([[x0 - ov, y, z1 + ov], [x1 + ov, y, z1 + ov], [x1 + ov, y + rise, zc], [x0 - ov, y + rise, zc]], uu);
          a([[x1 + ov, y, z0 - ov], [x0 - ov, y, z0 - ov], [x0 - ov, y + rise, zc], [x1 + ov, y + rise, zc]], uu);
          quad(pl, [[x0, y, z0], [x0, y, z1], [x0, y + rise, zc], [x0, y + rise, zc]], [[0, 0], [2, 0], [1, 1], [1, 1]], [W1, W1, W1, W1]);
          quad(pl, [[x1, y, z1], [x1, y, z0], [x1, y + rise, zc], [x1, y + rise, zc]], [[0, 0], [2, 0], [1, 1], [1, 1]], [W1, W1, W1, W1]);
        } else {
          a([[x1 + ov, y, z1 + ov], [x1 + ov, y, z0 - ov], [xc, y + rise, z0 - ov], [xc, y + rise, z1 + ov]], uu);
          a([[x0 - ov, y, z0 - ov], [x0 - ov, y, z1 + ov], [xc, y + rise, z1 + ov], [xc, y + rise, z0 - ov]], uu);
          quad(pl, [[x0, y, z1], [x1, y, z1], [xc, y + rise, z1], [xc, y + rise, z1]], [[0, 0], [2, 0], [1, 1], [1, 1]], [W1, W1, W1, W1]);
          quad(pl, [[x1, y, z0], [x0, y, z0], [xc, y + rise, z0], [xc, y + rise, z0]], [[0, 0], [2, 0], [1, 1], [1, 1]], [W1, W1, W1, W1]);
        }
        box('terrace', cx, y + 0.02, cz, ux1 - ux0 + 0.02, 0.04, uz1 - uz0 + 0.02, { skip: 'nxpxnzpzny' });
        box('woodDark', cx, y - 0.1, cz, ux1 - ux0 + 2 * ov, 0.2, uz1 - uz0 + 2 * ov, { skip: 'pxnxpznzpy' });
      } else {
        box('terrace', (ux0 + ux1) / 2, H + 0.06, (uz0 + uz1) / 2, ux1 - ux0, 0.12, uz1 - uz0, { skip: 'pxnxpznzny' });
        const t = 0.26, ph = 0.95, X = (ux0 + ux1) / 2, Z = (uz0 + uz1) / 2, w = ux1 - ux0, d = uz1 - uz0;
        const par = { sb: 1, st: 1 };
        box(pl, X, H + ph / 2, uz0 + t / 2, w, ph, t, par); box(pl, X, H + ph / 2, uz1 - t / 2, w, ph, t, par);
        box(pl, ux0 + t / 2, H + ph / 2, Z, t, ph, d - 2 * t, par); box(pl, ux1 - t / 2, H + ph / 2, Z, t, ph, d - 2 * t, par);
        box('pl5', X, H + ph + 0.04, Z, w + 0.1, 0.08, d + 0.1, { skip: 'py', sp: 1.0, color: [1, 1, 1] }); // قبعة السور (غطاء)
        // أغراض على السطح
        if (chance(0.55) && w > 4 && d > 4) { const tx = R(ux0 + 1.2, ux1 - 1.2), tz = R(uz0 + 1.2, uz1 - 1.2); geo('metal', new T.CylinderGeometry(0.55, 0.55, 1.1, 14), tx, H + 0.12 + 0.75, tz, { color: [0.35, 0.5, 0.7] }); box('metal', tx, H + 0.12 + 0.1, tz, 0.9, 0.2, 0.9); }
        if (chance(0.45) && w > 5 && d > 5) { const sx = R(ux0 + 1.8, ux1 - 1.8), sz = R(uz0 + 1.8, uz1 - 1.8); box(pl, sx, H + 0.12 + 1.15, sz, 2.2, 2.3, 2.0, {}); box('woodDark', sx, H + 0.12 + 2.34, sz, 2.4, 0.1, 2.2); }
        if (chance(0.5)) { const dx = R(ux0 + 1, ux1 - 1), dz = R(uz0 + 1, uz1 - 1); geo('flat', new T.CylinderGeometry(0.02, 0.02, 2.2, 5), dx, H + 1.2, dz, { color: [0.2, 0.2, 0.2] }); geo('flat', new T.SphereGeometry(0.45, 10, 5, 0, 6.3, 0, 1.2), dx + 0.2, H + 1.8, dz, { rx: -0.9, color: [0.9, 0.9, 0.92] }); }
      }
      // الواجهات
      ['N', 'S', 'E', 'W'].forEach((side) => {
        if (!ex[side]) return;
        const F = frame(p, side), L = F.L, off = OV;
        // قاعدة حجرية
        fbox('stone', F, 0, L / 2, 0, 0.03, L, 0.72, 0.06, { sb: 0.55, st: 0.95 });
        // عوارض أسفل الكابوس + دعامات
        fbox('woodB', F, 0, L / 2, GH - 0.16, OV / 2, L, 0.16, OV);
        const nb = Math.max(1, Math.round(L / 2.6));
        for (let i = 0; i < nb; i++) {
          const s = (i + 0.5) * (L / nb), ang = Math.atan2(OV, 0.9), len = Math.hypot(OV, 0.9);
          const [x, z] = wxz(F, s, OV / 2), ax = Math.abs(F.rx) > 0.5;
          const rot = side === 'S' ? { rx: ang } : side === 'N' ? { rx: -ang } : side === 'E' ? { rz: -ang } : { rz: ang };
          box('woodDark', x, GH - 0.16 - 0.45, z, ax ? 0.13 : 0.12, len, ax ? 0.12 : 0.13, rot);
        }
        // الطابق الأرضي
        const shop = p.shop === side;
        let doorAt = -1;
        if (shop && !p.perim) shopfront(F, L, p);
        else if (chance(0.85) || p.perim) {
          doorAt = R(1.2, L - 1.2); const dw = 1.35, dh = 2.4;
          decal('door' + pick([0, 0, 0, 1, 2, 2, 3, 4]), F, 0, doorAt - dw / 2, doorAt + dw / 2, 0, dh * 1.1, 0.05);
          fbox('stone', F, 0, doorAt, 0, 0.3, dw + 0.5, 0.16, 0.6);
          const [lx, lz] = wxz(F, doorAt + 1.0, 0.18); box('lamp', lx, 2.35, lz, 0.14, 0.26, 0.14);
        }
        if (!shop) {
          const gn = Math.max(1, Math.floor((L - 2) / 3.2));
          for (let i = 0; i < gn; i++) {
            const s = 1 + (i + 0.5) * ((L - 2) / gn);
            if (doorAt > 0 && Math.abs(s - doorAt) < 1.5) continue;
            if (chance(0.7)) { decal('win4', F, 0, s - 0.5, s + 0.5, 1.35, 2.3, 0.03); fbox('pl5', F, 0, s, 1.28, 0.09, 1.2, 0.09, 0.2); }
          }
        }
        // الطوابق العليا
        for (let fl = 1; fl < f; fl++) {
          const yb = GH + (fl - 1) * FH + 0.75, cnt = Math.max(1, Math.floor((L - 2.0) / 2.5));
          // شريط فاصل
          fbox('pl5', F, off, L / 2, GH + (fl - 1) * FH - 0.04, 0.04, L, 0.08, 0.1, { color: [0.95, 0.93, 0.88] });
          for (let i = 0; i < cnt; i++) {
            const s = 1.0 + (i + 0.5) * ((L - 2.0) / cnt);
            if (p.perim && chance(0.5)) continue;
            if (chance(0.1)) continue;
            const r = rnd(); const kind = fl >= 1 && r < 0.2 ? 'bay' : r < 0.36 ? 'bal' : 'win';
            if (kind === 'bay' && L - 2 < 3.5) { windowAt(F, off, s, yb, 'win', { potOk: fl === 1 }); continue; }
            windowAt(F, off, s, yb, kind, { potOk: fl === 1 });
          }
          if (chance(0.3)) { const s = R(0.6, L - 0.6), [x, z] = wxz(F, s, off + 0.2); box('flat', x, yb + 1.9, z, 0.7, 0.45, 0.35, { color: [0.93, 0.93, 0.95] }); }
          if (chance(0.14)) { const s = R(0.8, L - 0.8), [x, z] = wxz(F, s, off + 0.1); geo('flat', new T.SphereGeometry(0.4, 10, 5, 0, 6.3, 0, 1.2), x + F.nx * 0.15, yb + 1.2, z + F.nz * 0.15, { rx: F.nz * -1.3, rz: F.nx * 1.3, color: [0.85, 0.85, 0.88] }); }
        }
        // مزراب
        if (chance(0.7)) { const s = chance(0.5) ? 0.35 : L - 0.35, [x, z] = wxz(F, s, off + 0.06); box('metal', x, H / 2, z, 0.1, H, 0.1, { color: [0.75, 0.72, 0.68] }); }
      });
    }

    /* ---- مسجد ---- */
    function mosque(b) {
      const x0 = b.x0, x1 = b.x1, z0 = b.z0, z1 = b.z1, H = 8, cx = (x0 + x1) / 2;
      const hx0 = x0 + 0.5, hx1 = x1 - 0.5, hz0 = z0 + 6.5, hz1 = z1 - 0.5;
      box('pl0', (hx0 + hx1) / 2, H / 2, (hz0 + hz1) / 2, hx1 - hx0, H, hz1 - hz0, { sb: 0.8 });
      box('stone', (hx0 + hx1) / 2, 0.45, (hz0 + hz1) / 2, hx1 - hx0 + 0.1, 0.9, hz1 - hz0 + 0.1, { sb: 0.6 });
      addCol((hx0 + hx1) / 2, (hz0 + hz1) / 2, hx1 - hx0, hz1 - hz0);
      box('terrace', (hx0 + hx1) / 2, H + 0.06, (hz0 + hz1) / 2, hx1 - hx0 + 0.3, 0.12, hz1 - hz0 + 0.3);
      const dc = [(hx0 + hx1) / 2, (hz0 + hz1) / 2];
      box('pl0', dc[0], H + 1.1, dc[1], 8.4, 2.1, 8.4); box('pl0', dc[0], H + 2.6, dc[1], 6.4, 1.0, 6.4);
      geo('pl0', new T.SphereGeometry(3.7, 28, 14, 0, 6.2832, 0, 1.5708), dc[0], H + 3.1, dc[1], { color: [0.42, 0.72, 0.6], us: 3, vs: 2 });
      geo('metal', new T.CylinderGeometry(0.05, 0.05, 1.8, 6), dc[0], H + 3.1 + 3.7 + 0.6, dc[1], { color: [0.9, 0.75, 0.2] });
      geo('lamp', new T.TorusGeometry(0.3, 0.05, 6, 14, 4.7), dc[0], H + 3.1 + 3.7 + 1.5, dc[1], { color: [1, 0.9, 0.5], ry: 1.57, rx: 0 });
      const ax0 = x0 + 0.4, az0 = z0 + 1.2, mw = 3.3, MH = 20;
      box('pl0', ax0 + mw / 2, MH / 2, az0 + mw / 2, mw, MH, mw, { sb: 0.8 });
      box('stone', ax0 + mw / 2, 0.45, az0 + mw / 2, mw + 0.1, 0.9, mw + 0.1, { sb: 0.6 });
      addCol(ax0 + mw / 2, az0 + mw / 2, mw, mw);
      for (const yy of [8, 12.5, 16]) box('pl5', ax0 + mw / 2, yy, az0 + mw / 2, mw + 0.15, 0.2, mw + 0.15, {});
      const my = MH + 0.1, mc = [ax0 + mw / 2, az0 + mw / 2];
      box('pl0', mc[0], my + 0.2, mc[1], mw + 1.2, 0.4, mw + 1.2);
      box('pl0', mc[0], my + 1.0, mc[1], mw - 0.6, 1.6, mw - 0.6);
      geo('pl0', new T.SphereGeometry(1.15, 18, 10, 0, 6.2832, 0, 1.5708), mc[0], my + 1.8, mc[1], { color: [0.42, 0.72, 0.6] });
      geo('metal', new T.CylinderGeometry(0.04, 0.04, 1.6, 6), mc[0], my + 3.4, mc[1], { color: [0.9, 0.75, 0.2] });
      for (const [yy, sd] of [[5.5, 'S'], [10, 'S'], [14, 'S']]) {
        const F = frame({ x0: ax0, x1: ax0 + mw, z0: az0, z1: az0 + mw }, sd);
        decal('win3', F, 0, mw / 2 - 0.55, mw / 2 + 0.55, yy, yy + 1.5, 0.03);
      }
      for (const sd of ['E']) { const F = frame({ x0: ax0, x1: ax0 + mw, z0: az0, z1: az0 + mw }, sd); decal('win3', F, 0, mw / 2 - 0.55, mw / 2 + 0.55, 5.5, 7, 0.03); decal('win3', F, 0, mw / 2 - 0.55, mw / 2 + 0.55, 10, 11.5, 0.03); }
      // نوافذ القاعة (مقوسة) وباب كبير
      const Fs = frame({ x0: hx0, x1: hx1, z0: hz0, z1: hz1 }, 'N');
      for (let i = 0; i < 4; i++) decal('win3', Fs, 0, 1.5 + i * 3.6, 2.7 + i * 3.6, 3.4, 5.4, 0.03);
      const Fw = frame({ x0: hx0, x1: hx1, z0: hz0, z1: hz1 }, 'W');
      decal('door1', Fw, 0, 2.5, 4.4, 0, 3.0, 0.05); decal('win3', Fw, 0, 6.2, 7.4, 3.4, 5.4, 0.03);
      // ساحة المسجد
      box('paving', cx, 0.03, (z0 + hz0) / 2, x1 - x0, 0.06, hz0 - z0, { skip: 'nxpxnzpzny' });
      box('stone', cx, 0.4, z0 + 0.15, x1 - x0, 0.8, 0.3, {}); // جدار الفناء (شمال)
      minimap.push({ x0, x1, z0, z1, h: 20, mosque: true });
    }

    /* ---- أشجار ونخيل ومقاعد ---- */
    function palm(x, z, h) {
      h = h || R(6, 8.5);
      const lean = R(-0.12, 0.12);
      geo('woodB', new T.CylinderGeometry(0.2, 0.32, h, 8), x + lean * h * 0.5, h / 2, z, { rz: lean, color: [0.75, 0.65, 0.55] });
      const tx = x + lean * h, ty = h;
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * 6.283 + R(-0.2, 0.2), len = R(2.6, 3.4), dx = Math.cos(a), dz = Math.sin(a), sag = 1.1;
        const cxm = tx + dx * len * 0.5, czm = z + dz * len * 0.5;
        const P0 = [tx - dz * 0.0, ty, z], tip = [tx + dx * len, ty - sag, z + dz * len], wv = 0.38;
        const px = -dz * wv, pz = dx * wv, mid = [tx + dx * len * 0.5, ty + 0.35, z + dz * len * 0.5];
        const g = [0.12 + R(0, 0.08), 0.32 + R(0, 0.14), 0.1];
        quad('leaf', [[P0[0], P0[1], P0[2]], [mid[0] + px, mid[1], mid[2] + pz], [tip[0], tip[1], tip[2]], [mid[0] - px, mid[1], mid[2] - pz]], [[0, 0], [1, 0], [1, 1], [0, 1]], [[g[0] * 0.6, g[1] * 0.6, g[2] * 0.6], [g[0], g[1], g[2]], [g[0] * 1.2, g[1] * 1.2, g[2]], [g[0], g[1], g[2]]]);
      }
      addCol(x, z, 0.6, 0.6);
    }
    function figTree(x, z) {
      geo('woodDark', new T.CylinderGeometry(0.35, 0.55, 3.4, 8), x, 1.7, z, { color: [0.7, 0.62, 0.55] });
      for (let i = 0; i < 9; i++) {
        const a = R(0, 6.28), r = R(0.8, 2.6);
        geo('flat', new T.IcosahedronGeometry(R(1.2, 2.0), 1), x + Math.cos(a) * r, 4.6 + R(-0.6, 1.2), z + Math.sin(a) * r, { color: [0.16 + R(0, 0.1), 0.38 + R(0, 0.14), 0.12], sy: 0.8 });
      }
      addCol(x, z, 0.9, 0.9);
    }
    M.leaf = M.leaf || (() => { const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.8 }); m.userData = { ts: 1 }; TS.leaf = 1; return m; })();
    function bench(x, z, rotAlongX) {
      const w = rotAlongX ? 1.8 : 0.5, d = rotAlongX ? 0.5 : 1.8;
      box('woodDark', x, 0.45, z, w, 0.08, d); box('woodDark', x + (rotAlongX ? 0 : 0.2), 0.8, z + (rotAlongX ? -0.2 : 0), rotAlongX ? 1.8 : 0.08, 0.4, rotAlongX ? 0.08 : 1.8);
      box('metal', x - (rotAlongX ? 0.8 : 0), 0.22, z - (rotAlongX ? 0 : 0.8), rotAlongX ? 0.08 : 0.4, 0.44, rotAlongX ? 0.4 : 0.08);
      box('metal', x + (rotAlongX ? 0.8 : 0), 0.22, z + (rotAlongX ? 0 : 0.8), rotAlongX ? 0.08 : 0.4, 0.44, rotAlongX ? 0.4 : 0.08);
      addCol(x, z, w + 0.1, d + 0.1);
    }
    function lampPost(x, z) {
      geo('metal', new T.CylinderGeometry(0.07, 0.1, 4.2, 8), x, 2.1, z, { color: [0.12, 0.14, 0.16] });
      geo('lamp', new T.SphereGeometry(0.22, 10, 8), x, 4.35, z); box('metal', x, 4.6, z, 0.5, 0.08, 0.5); addCol(x, z, 0.3, 0.3);
    }
    function cafeTable(x, z) {
      geo('metal', new T.CylinderGeometry(0.4, 0.4, 0.05, 14), x, 0.75, z, { color: [0.85, 0.8, 0.7] });
      geo('metal', new T.CylinderGeometry(0.04, 0.04, 0.75, 6), x, 0.37, z, { color: [0.1, 0.1, 0.1] });
      for (const [dx, dz] of [[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) { box('woodDark', x + dx, 0.45, z + dz, 0.38, 0.05, 0.38, { color: [0.8, 0.5, 0.3] }); box('woodDark', x + dx, 0.22, z + dz, 0.06, 0.44, 0.06); }
      geo('flat', new T.CylinderGeometry(0.045, 0.035, 0.1, 8), x + 0.1, 0.83, z, { color: [0.85, 0.55, 0.2] });
      geo('flat', new T.CylinderGeometry(0.2, 0.2, 0.02, 10), x - 0.1, 0.78, z + 0.1, { color: [0.9, 0.7, 0.2] });
      addCol(x, z, 0.9, 0.9);
    }

    /* ====================== المخطط العام ====================== */
    const XL = [-64, -41, -19, 3, 27, 53], XW = [3.8, 4.6, 3.4, 7, 4.2, 3.8];
    const ZL = [-56, -33, -10, 13, 36, 58], ZW = [4, 3.6, 7, 3.8, 4.4, 3.6];
    const HALF = 80;
    const rng1 = (k, L, W) => [k === 0 ? -HALF : L[k - 1] + W[k - 1] / 2, k === L.length ? HALF : L[k] - W[k] / 2];
    const world = { XL, XW, ZL, ZW, HALF, colliders, bridges, dynamic, minimap, lamps };

    // الأرضية
    TS.ground = 4;
    M.ground.map.repeat.set(1, 1);
    const grd = new T.Mesh(new T.PlaneGeometry(176, 176), M.ground); grd.rotation.x = -Math.PI / 2; grd.receiveShadow = true;
    // uv مخصص: كل 4م
    { const uv = grd.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 44, uv.getY(i) * 44);
      const cc = new Float32Array(grd.geometry.attributes.position.count * 3).fill(1); grd.geometry.setAttribute('color', new T.BufferAttribute(cc, 3)); }
    scene.add(grd);
    // ساحة الإطلالة
    const pzx0 = rng1(2, XL, XW)[0], pzx1 = rng1(4, XL, XW)[1], pzz0 = -HALF, pzz1 = rng1(1, ZL, ZW)[0];
    world.plaza = { x0: pzx0, x1: pzx1, z0: pzz0, z1: pzz1 };
    {
      const pm = new T.Mesh(new T.PlaneGeometry(pzx1 - pzx0, pzz1 - pzz0), M.paving); pm.rotation.x = -Math.PI / 2; pm.position.set((pzx0 + pzx1) / 2, 0.012, (pzz0 + pzz1) / 2); pm.receiveShadow = true;
      const uv = pm.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (pzx1 - pzx0) / 5, uv.getY(i) * (pzz1 - pzz0) / 5);
      pm.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(pm.geometry.attributes.position.count * 3).fill(1), 3)); scene.add(pm);
    }

    // الكتل والبيوت
    const plKeys = ['pl0', 'pl0', 'pl0', 'pl0', 'pl1', 'pl1', 'pl2', 'pl2', 'pl3', 'pl4', 'pl5', 'pl5'];
    const plazaBlocks = [[3, 1], [5, 4]], mosqueBlock = [3, 4];
    const plots = [];
    for (let r = 0; r <= ZL.length; r++) for (let c = 0; c <= XL.length; c++) {
      const [x0, x1] = rng1(c, XL, XW), [z0, z1] = rng1(r, ZL, ZW);
      if (r === 0 && c >= 2 && c <= 4) continue; // ساحة الإطلالة
      if (mosqueBlock[0] === r && mosqueBlock[1] === c) { mosque({ x0, x1, z0, z1 }); continue; }
      if (plazaBlocks.some((b) => b[0] === r && b[1] === c)) {
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        const pm = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0), M.paving); pm.rotation.x = -Math.PI / 2; pm.position.set(cx, 0.012, cz); pm.receiveShadow = true;
        const uv = pm.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 5, uv.getY(i) * (z1 - z0) / 5);
        pm.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(pm.geometry.attributes.position.count * 3).fill(1), 3)); scene.add(pm);
        if (r === 3) { figTree(cx, cz); bench(cx - 3, cz + 3, true); bench(cx + 3, cz - 3, true); bench(cx + 4.2, cz + 2, false); }
        else {
          geo('stone', new T.CylinderGeometry(1.6, 1.8, 0.7, 20), cx, 0.35, cz, { us: 6, vs: 1 }); geo('stone', new T.CylinderGeometry(0.3, 0.45, 1.8, 10), cx, 1.2, cz);
          const w = new T.Mesh(new T.CircleGeometry(1.45, 24), M.fountainWater); w.rotation.x = -Math.PI / 2; w.position.set(cx, 0.62, cz); scene.add(w); dynamic.push(w);
          addCol(cx, cz, 3.6, 3.6); palm(cx - 5, cz - 4); palm(cx + 5, cz + 4); bench(cx, cz + 4.6, true);
        }
        minimap.push({ x0, x1, z0, z1, h: 0, plaza: true });
        continue;
      }
      // تقسيم الكتلة
      const w = x1 - x0, d = z1 - z0, nx = Math.max(1, Math.round(w / R(9.5, 11.5))), nz = Math.max(1, Math.round(d / R(9.5, 11.5)));
      const cutx = [x0], cutz = [z0];
      for (let i = 1; i < nx; i++) cutx.push(x0 + (w * i) / nx + R(-1.2, 1.2)); cutx.push(x1);
      for (let j = 1; j < nz; j++) cutz.push(z0 + (d * j) / nz + R(-1.2, 1.2)); cutz.push(z1);
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const ex = { W: i === 0 && c > 0, E: i === nx - 1 && c < XL.length, N: j === 0 && r > 0, S: j === nz - 1 && r < ZL.length };
        const p = { x0: cutx[i], x1: cutx[i + 1], z0: cutz[j], z1: cutz[j + 1], ex, floors: pick([2, 2, 3, 3, 3, 4]), pl: pick(plKeys) };
        // محل على الشوارع الرئيسية أو عشوائيًا
        const sides = ['N', 'S', 'E', 'W'].filter((s) => ex[s]);
        const mainSides = sides.filter((s) => (s === 'E' && c < XL.length && c === 3) || (s === 'W' && c === 4) || (s === 'S' && r === 2) || (s === 'N' && r === 3));
        if (mainSides.length && chance(0.8)) p.shop = pick(mainSides); else if (sides.length && chance(0.22)) p.shop = pick(sides);
        plots.push(p); house(p);
      }
    }
    // جدار محيطي
    const perim = [
      { x0: -HALF - 4, x1: -HALF, z0: -HALF - 4, z1: HALF + 4, ex: { E: true } }, { x0: HALF, x1: HALF + 4, z0: -HALF - 4, z1: HALF + 4, ex: { W: true } },
      { x0: -HALF, x1: HALF, z0: HALF, z1: HALF + 4, ex: { N: true } },
      { x0: -HALF - 4, x1: pzx0, z0: -HALF - 4, z1: -HALF, ex: { S: true } }, { x0: pzx1, x1: HALF + 4, z0: -HALF - 4, z1: -HALF, ex: { S: true } }
    ];
    perim.forEach((p) => { p.floors = 3; p.pl = pick(['pl0', 'pl1', 'pl5']); p.perim = true; house(p); });

    /* ---- جسور (سباط) فوق الأزقة ---- */
    const segs = [];
    for (let i = 0; i < XL.length; i++) for (let j = 1; j < ZL.length; j++) { if (i === 3) continue; const z0 = ZL[j - 1] + ZW[j - 1] / 2, z1 = ZL[j] - ZW[j] / 2; segs.push({ ax: 'z', c: XL[i], w: XW[i], a: z0, b: z1, i, j }); }
    for (let j = 0; j < ZL.length; j++) for (let i = 1; i < XL.length; i++) { if (j === 2) continue; const x0 = XL[i - 1] + XW[i - 1] / 2, x1 = XL[i] - XW[i] / 2; segs.push({ ax: 'x', c: ZL[j], w: ZW[j], a: x0, b: x1, i, j }); }
    segs.sort(() => rnd() - 0.5);
    let nb = 0;
    for (const s of segs) {
      if (nb >= 9) break;
      if (s.ax === 'z' && s.j === 1) continue; // لا نغطي مدخل الساحة
      if (s.ax === 'z' && (s.i === 2 || s.i === 4) && s.j <= 1) continue;
      const len = R(4, 6), mid = (s.a + s.b) / 2 + R(-1.5, 1.5), a = mid - len / 2, b = mid + len / 2;
      if (s.ax === 'x' && s.c === ZL[0]) continue;
      if (s.b - s.a < len + 2) continue;
      // لا تضع جسرًا فوق كتلة المسجد أو ساحة
      if (s.ax === 'z' && s.i === 3) continue;
      nb++;
      const wgap = s.w + 1.0;
      if (s.ax === 'z') {
        box('pl' + RI(0, 1), s.c, 5.0, (a + b) / 2, wgap, 2.4, len, { sb: 0.9 });
        box('woodB', s.c, 3.7, (a + b) / 2, s.w, 0.15, len);
        for (let k = 0; k < Math.round(s.w / 0.7); k++) box('woodDark', s.c - s.w / 2 + 0.35 + k * 0.7, 3.62, (a + b) / 2, 0.14, 0.18, len);
        for (const [zz, sd] of [[a, 'N'], [b, 'S']]) { const F = frame({ x0: s.c - wgap / 2, x1: s.c + wgap / 2, z0: a, z1: b }, sd); decal('win' + pick([0, 1, 3]), F, 0, wgap / 2 - 0.55, wgap / 2 + 0.55, 4.1, 5.6, 0.03); }
        bridges.push({ x0: s.c - wgap / 2, x1: s.c + wgap / 2, z0: a, z1: b, y0: 3.6, y1: 6.2 });
      } else {
        box('pl' + RI(0, 1), (a + b) / 2, 5.0, s.c, len, 2.4, wgap, { sb: 0.9 });
        box('woodB', (a + b) / 2, 3.7, s.c, len, 0.15, s.w);
        for (let k = 0; k < Math.round(s.w / 0.7); k++) box('woodDark', (a + b) / 2, 3.62, s.c - s.w / 2 + 0.35 + k * 0.7, len, 0.18, 0.14);
        for (const sd of ['W', 'E']) { const F = frame({ x0: a, x1: b, z0: s.c - wgap / 2, z1: s.c + wgap / 2 }, sd); decal('win' + pick([0, 1, 3]), F, 0, wgap / 2 - 0.55, wgap / 2 + 0.55, 4.1, 5.6, 0.03); }
        bridges.push({ x0: a, x1: b, z0: s.c - wgap / 2, z1: s.c + wgap / 2, y0: 3.6, y1: 6.2 });
      }
    }

    /* ---- حبال غسيل وعوارض بين الجدران ---- */
    for (let k = 0; k < 16; k++) {
      const s = pick(segs); if (!s) continue; const t = R(s.a + 1, s.b - 1), y = R(5.0, 6.0);
      const cl = [[0.9, 0.9, 0.95], [0.85, 0.3, 0.25], [0.3, 0.5, 0.8], [0.95, 0.8, 0.3], [0.4, 0.7, 0.5]];
      const dirx = s.ax === 'z';
      if (bridges.some((b) => (dirx ? (t > b.z0 - 1 && t < b.z1 + 1 && Math.abs(s.c - (b.x0 + b.x1) / 2) < 1) : (t > b.x0 - 1 && t < b.x1 + 1 && Math.abs(s.c - (b.z0 + b.z1) / 2) < 1)))) continue;
      const wlen = s.w + 0.9;
      if (chance(0.55)) {
        if (dirx) box('metal', s.c, y, t, wlen, 0.02, 0.02, { color: [0.4, 0.4, 0.4] }); else box('metal', t, y, s.c, 0.02, 0.02, wlen, { color: [0.4, 0.4, 0.4] });
        for (let i = 0; i < 4; i++) { const o = (i - 1.5) * 0.7, c = pick(cl), hh = R(0.5, 0.9);
          if (dirx) quad('cloth', [[s.c + o - 0.3, y - hh, t], [s.c + o + 0.3, y - hh, t], [s.c + o + 0.3, y, t], [s.c + o - 0.3, y, t]], [[0, 0], [1, 0], [1, 1], [0, 1]], [c, c, c, c]);
          else quad('cloth', [[t, y - hh, s.c + o - 0.3], [t, y - hh, s.c + o + 0.3], [t, y, s.c + o + 0.3], [t, y, s.c + o - 0.3]], [[0, 0], [1, 0], [1, 1], [0, 1]], [c, c, c, c]); }
      } else {
        if (dirx) box('woodDark', s.c, 3.9, t, wlen, 0.12, 0.12); else box('woodDark', t, 3.9, s.c, 0.12, 0.12, wlen);
      }
    }
    M.cloth = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 1 }); M.cloth.userData = { ts: 1 }; TS.cloth = 1;

    /* ---- زينة الشوارع: أصص، صناديق، مقاعد ---- */
    plots.forEach((p) => {
      ['N', 'S', 'E', 'W'].forEach((sd) => {
        if (!p.ex[sd] || p.shop === sd || !chance(0.45)) return;
        const F = frame(p, sd), s = R(0.8, F.L - 0.8), [x, z] = wxz(F, s, 0.3);
        if (chance(0.5)) { geo('flat', new T.CylinderGeometry(0.28, 0.2, 0.5, 10), x, 0.25, z, { color: [0.72, 0.36, 0.2] }); geo('flat', new T.IcosahedronGeometry(0.4, 1), x, 0.8, z, { color: [0.18, 0.45 + R(0, 0.2), 0.15] }); addCol(x, z, 0.5, 0.5); }
        else bench(x + F.nx * 0.1, z + F.nz * 0.1, Math.abs(F.rx) > 0.5);
      });
    });

    /* ---- لوحة الترحيب والساحة ---- */
    const spawn = { x: 3, z: -63 };
    {
      const sx = 3, sz = -72;
      box('stone', sx - 3.7, 2.6, sz, 0.9, 5.2, 0.9, { sb: 0.8 }); box('stone', sx + 3.7, 2.6, sz, 0.9, 5.2, 0.9, { sb: 0.8 });
      box('pl2', sx - 3.7, 5.4, sz, 1.2, 0.3, 1.2); box('pl2', sx + 3.7, 5.4, sz, 1.2, 0.3, 1.2);
      box('woodDark', sx, 3.0, sz, 6.5, 0.25, 0.4); box('woodDark', sx, 5.1, sz, 6.5, 0.25, 0.4);
      box('woodDark', sx, 4.05, sz - 0.1, 6.4, 2.0, 0.12);
      decal('welcome', { px: sx - 3.0, pz: sz + 0.06, rx: 1, rz: 0, nx: 0, nz: 1, L: 6 }, 0, 0, 6.0, 3.1, 5.0, 0.01);
      decal('welcome', { px: sx + 3.0, pz: sz - 0.2, rx: -1, rz: 0, nx: 0, nz: -1, L: 6 }, 0, 0, 6.0, 3.1, 5.0, 0.01);
      geo('lamp', new T.SphereGeometry(0.28, 10, 8), sx - 3.7, 5.85, sz); geo('lamp', new T.SphereGeometry(0.28, 10, 8), sx + 3.7, 5.85, sz);
      addCol(sx - 3.7, sz, 1.0, 1.0); addCol(sx + 3.7, sz, 1.0, 1.0);
      // إطلالة: سور منخفض
      const px0 = pzx0, px1 = pzx1, pz = -HALF;
      box('stone', (px0 + px1) / 2, 0.6, pz + 0.4, px1 - px0, 1.2, 0.8, { sb: 0.7 }); box('pl5', (px0 + px1) / 2, 1.24, pz + 0.4, px1 - px0, 0.1, 1.0, {});
      for (let x = px0 + 2; x < px1; x += 4.2) { box('stone', x, 0.9, pz + 0.4, 0.7, 1.8, 0.9); box('pl5', x, 1.9, pz + 0.4, 0.9, 0.14, 1.1); }
      addCol((px0 + px1) / 2, pz + 0.4, px1 - px0, 1.0);
      // الحاجز الصخري تحت السور
      box('stone', (px0 + px1) / 2, -14, pz - 2.0, px1 - px0 + 40, 30, 4.0, { sb: 0.4 });
      // نافورة
      const fx = -9, fz = -68;
      geo('stone', new T.CylinderGeometry(2.6, 2.8, 0.7, 24), fx, 0.35, fz, { us: 8, vs: 1 }); geo('stone', new T.CylinderGeometry(0.4, 0.6, 1.7, 12), fx, 1.2, fz); geo('stone', new T.CylinderGeometry(1.1, 0.5, 0.35, 16), fx, 2.1, fz);
      const w = new T.Mesh(new T.CircleGeometry(2.4, 32), M.fountainWater); w.rotation.x = -Math.PI / 2; w.position.set(fx, 0.62, fz); scene.add(w); dynamic.push(w);
      const w2 = new T.Mesh(new T.CircleGeometry(1.0, 24), M.fountainWater); w2.rotation.x = -Math.PI / 2; w2.position.set(fx, 2.3, fz); scene.add(w2); dynamic.push(w2);
      addCol(fx, fz, 5.4, 5.4);
      [[-30, -64], [-26, -77], [-4, -77], [14, -66], [18, -77], [22, -62], [-34, -75], [10, -77], [-19, -60]].forEach(([x, z]) => palm(x, z));
      lampPost(-14, -60); lampPost(8, -60); lampPost(-2, -74); lampPost(20, -70); lampPost(-28, -70);
      bench(-22, -58.5, true); bench(14, -58.5, true); bench(-30, -78, true); bench(20, -78, true);
      // مقهى
      [[-17, -62], [-22, -66], [-17, -57.5], [-23.5, -60]].forEach(([x, z]) => cafeTable(x, z));
    }
    // الاحداثيات التي يقف فيها أحمد وسيرين
    world.npcSpots = { ahmed: { x: -11.6, z: -62.2 }, serine: { x: -10.2, z: -62.2 } };
    world.spawn = spawn;

    /* ---- مسارات الحشود ---- */
    const lanes = [];
    for (let i = 0; i < XL.length; i++) lanes.push({ ax: 'z', c: XL[i], w: XW[i], a: -52, b: 77 });
    lanes.push({ ax: 'z', c: XL[2], w: XW[2], a: -78, b: -52 }); lanes.push({ ax: 'z', c: XL[3], w: XW[3], a: -78, b: -52 });
    for (let j = 1; j < ZL.length; j++) lanes.push({ ax: 'x', c: ZL[j], w: ZW[j], a: -77, b: 77 });
    world.lanes = lanes;

    /* ---- دمج الأشكال وإضافتها للمشهد ---- */
    batches.forEach((b) => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.nor, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.col, 3));
      g.setIndex(b.n > 65535 ? new T.Uint32BufferAttribute(b.idx, 1) : new T.Uint16BufferAttribute(b.idx, 1));
      g.computeBoundingSphere();
      const mat = M[b.key]; const m = new T.Mesh(g, mat); m.castShadow = !(mat.userData && mat.userData.decal) && b.key !== 'cloth'; m.receiveShadow = true; scene.add(m);
    });
    world.stats = { batches: batches.size, plots: plots.length };
    return world;
  };
})();
