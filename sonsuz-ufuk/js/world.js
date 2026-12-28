// Sonsuz dünya fonksiyonu: Blender'da üretilen 6 haritayı döndürüp, aynalayıp, kaydırarak
// üçgen kafeste harmanlar. Ana iş parçacığı ve worker'lar aynı dosyayı kullanır.
(function (G) {
  const SZ = 24000, E = 17000, IS3 = 0.57735026919, FN = 1024;
  const NAMES = ['volkan', 'atol', 'fiyort', 'ova', 'kanyon', 'alp'];
  const TITLES = ['Volkanik Adalar', 'Mercan Atolleri', 'Fiyortlar', 'Nehirli Ovalar', 'Kanyon Çölü', 'Karlı Alpler'];
  //            volkan atol fiyort ova kanyon alp
  const ROUGH = [3.2, 1, 5, 1.3, 3, 5.5], ARID = [.12, .1, 0, .16, 1, 0], SNOW = [2500, 4000, 1080, 2300, 4000, 1220], FOR = [.95, .75, .85, .55, 0, .8], FARM = [.35, 0, .12, 1, 0, .1];
  const W = { NAMES, TITLES, maps: null, SZ };
  function hash(a, b, s) { let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(s, 83492791)) | 0; h ^= h >>> 16; h = Math.imul(h, 0x7feb352d); h ^= h >>> 15; h = Math.imul(h, 0x846ca68b); h ^= h >>> 16; return h >>> 0; }
  const rnd = (a, b, s) => hash(a, b, s) / 4294967296;
  const GX = new Float32Array(64), GY = new Float32Array(64); for (let i = 0; i < 64; i++) { GX[i] = Math.cos(i * Math.PI / 32); GY[i] = Math.sin(i * Math.PI / 32); }
  function gn(x, y, s) {
    const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * a * (a * (a * 6 - 15) + 10), v = b * b * b * (b * (b * 6 - 15) + 10);
    const h0 = hash(X, Y, s) & 63, h1 = hash(X + 1, Y, s) & 63, h2 = hash(X, Y + 1, s) & 63, h3 = hash(X + 1, Y + 1, s) & 63;
    const n0 = GX[h0] * a + GY[h0] * b, n1 = GX[h1] * (a - 1) + GY[h1] * b, n2 = GX[h2] * a + GY[h2] * (b - 1), n3 = GX[h3] * (a - 1) + GY[h3] * (b - 1);
    const p = n0 + (n1 - n0) * u, q = n2 + (n3 - n2) * u; return 1.5 * (p + (q - p) * v);
  }
  const ss = (a, b, x) => { let t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
  const cells = new Map();
  function pick(i, j) {
    if (i === 0 && j === 0) return 0;
    if (Math.abs(i) <= 1 && Math.abs(j) <= 1 && i !== -j) return rnd(i, j, 5) < .5 ? 1 : 0;
    if (Math.abs(i) <= 1 && Math.abs(j) <= 1) return i > 0 ? 2 : 3;
    const c = gn(i * .31 + 9.3, j * .31 + 4.1, 90) + (rnd(i, j, 6) - .5) * .35, t = gn(i * .23 + 1.7, j * .23 + 8.2, 91) + (rnd(i, j, 7) - .5) * .3, r = rnd(i, j, 8);
    if (c < .02) return r < .62 ? 0 : 1;
    if (c < .17) return t > .1 ? (r < .7 ? 3 : 0) : (r < .7 ? 2 : 3);
    return t > .14 ? 4 : t < -.12 ? 5 : r < .5 ? 3 : r < .75 ? 5 : 2;
  }
  function cell(i, j) {
    const k = i * 1048576 + j; let c = cells.get(k); if (c) return c;
    const a = rnd(i, j, 1) * Math.PI * 2, o = i === 0 && j === 0;
    c = { m: pick(i, j), c: o ? 1 : Math.cos(a), s: o ? 0 : Math.sin(a), f: !o && rnd(i, j, 2) < .5 ? -1 : 1, x: o ? .47 * SZ : rnd(i, j, 3) * SZ, z: o ? .40 * SZ : rnd(i, j, 4) * SZ, h: .85 + .35 * rnd(i, j, 9) };
    if (cells.size > 6000) cells.clear(); cells.set(k, c); return c;
  }
  // kübik B-spline (yakın) veya çift doğrusal (uzak) örnekleme
  function samp(H, x, z, smooth, N) {
    const K = N / SZ; x *= K; z *= K; const X = Math.floor(x), Z = Math.floor(z), a = x - X, b = z - Z, M = N - 1;
    if (!smooth) { const p = (Z & M) * N, q = ((Z + 1) & M) * N, i = X & M, j = (X + 1) & M; return (H[p + i] * (1 - a) + H[p + j] * a) * (1 - b) + (H[q + i] * (1 - a) + H[q + j] * a) * b; }
    const a2 = a * a, a3 = a2 * a, b2 = b * b, b3 = b2 * b, wx0 = (1 - 3 * a + 3 * a2 - a3) / 6, wx1 = (4 - 6 * a2 + 3 * a3) / 6, wx2 = (1 + 3 * a + 3 * a2 - 3 * a3) / 6, wx3 = a3 / 6;
    const w0 = (1 - 3 * b + 3 * b2 - b3) / 6, w1 = (4 - 6 * b2 + 3 * b3) / 6, w2 = (1 + 3 * b + 3 * b2 - 3 * b3) / 6, w3 = b3 / 6, i0 = (X - 1) & M, i1 = X & M, i2 = (X + 1) & M, i3 = (X + 2) & M; let r = 0;
    for (let k = 0; k < 4; k++) { const o = ((Z - 1 + k) & M) * N; r += (k === 0 ? w0 : k === 1 ? w1 : k === 2 ? w2 : w3) * (H[o + i0] * wx0 + H[o + i1] * wx1 + H[o + i2] * wx2 + H[o + i3] * wx3); } return r;
  }
  const out = { h: 0, flow: 0, arid: 0, snow: 0, forest: 0, farm: 0, m: 0 }, IX = [0, 0, 0], JX = [0, 0, 0], WT = [0, 0, 0];
  // step: örnek aralığı (m). Aralıktan ince ayrıntı atlanır. full=false → yalnız yükseklik
  W.raw = function (x, z, step, full) {
    const wx = x + gn(x / 5200, z / 5200, 7) * 3400 + gn(x / 1700, z / 1700, 17) * 700, wz = z + gn(x / 5200, z / 5200, 8) * 3400 + gn(x / 1700, z / 1700, 18) * 700;
    const a = wx / E - wz / E * IS3, b = wz / E * 2 * IS3, i = Math.floor(a), j = Math.floor(b), fx = a - i, fy = b - j, t = 1 - fx - fy;
    if (t > 0) { IX[0] = i; JX[0] = j; WT[0] = t; IX[1] = i; JX[1] = j + 1; WT[1] = fy; IX[2] = i + 1; JX[2] = j; WT[2] = fx; }
    else { IX[0] = i + 1; JX[0] = j + 1; WT[0] = -t; IX[1] = i + 1; JX[1] = j; WT[1] = 1 - fy; IX[2] = i; JX[2] = j + 1; WT[2] = 1 - fx; }
    let s = 0; for (let k = 0; k < 3; k++) { const w = WT[k]; WT[k] = w * w * Math.sqrt(w); s += WT[k]; }
    let h = 0, r = 0, fl = 0, ar = 0, sn = 0, fo = 0, fa = 0, bm = 0, bw = 0;
    for (let k = 0; k < 3; k++) {
      const w = WT[k] / s; if (w < .002) continue; const c = cell(IX[k], JX[k]), m = c.m, px = (x * c.c - z * c.s) * c.f + c.x, pz = x * c.s + z * c.c + c.z, H = W.maps[m];
      let v = samp(H.h, px, pz, step < 60, H.n) * .125 - 300; h += w * (v > 0 ? v * c.h : v); r += w * ROUGH[m]; if (full) { fl += w * samp(H.f, px, pz, false, FN); ar += w * ARID[m]; sn += w * SNOW[m]; fo += w * FOR[m]; fa += w * FARM[m]; if (w > bw) { bw = w; bm = m; } }
    }
    const am = r * ss(1, 90, Math.abs(h) + 0) + .25; let L = 62, A = 1, d = 0;
    for (let k = 0; k < 4 && L > step * 1.6; k++) { const n = gn(x / L, z / L, 30 + k); d += A * (k < 3 ? .55 - 1.7 * Math.abs(n) : n); L *= .47; A *= .52; }
    h += d * am; out.h = h;
    if (full) { out.flow = fl / 255; out.arid = ar; out.snow = sn; out.farm = fa; out.forest = fo; out.m = bm; } return out;
  };
  // ---- havalimanları: her 15 km'lik hücrede uygun düzlük aranır, arazi pist için tesviye edilir
  const VS = 15000, sites = new Map(), LP = []; for (const u of [-70, 180, 420]) for (const v of [-590, -300, 0, 300, 590]) LP.push([u, v]);
  W.site = function (i, j) {
    const k = i * 1048576 + j; let s = sites.get(k); if (s !== undefined) return s; const home = i === 0 && j === 0; s = null; let best = 1e9; const n = home ? 90 : 26;
    if (home || rnd(i, j, 50) < .72) for (let q = 0; q < n; q++) { const x = (i + .22 + .56 * rnd(i * 131 + q, j, 51)) * VS, z = (j + .22 + .56 * rnd(i * 131 + q, j, 52)) * VS, a = Math.floor(rnd(i * 131 + q, j, 53) * 16) * Math.PI / 8, c = Math.cos(a), t = Math.sin(a); let lo = 1e9, hi = -1e9, m = 0; for (const [u, v] of LP) { const h = W.raw(x + u * c + v * t, z - u * t + v * c, 80, false).h; if (h < lo) lo = h; if (h > hi) hi = h; m += h / LP.length; if (hi - lo > best) break; } let co = hi - lo; if (lo < 3) co += 60 + (3 - lo) * 4; if (m > 900) co += 80; if (co < best) { best = co; s = { x, z, a, c, s: t, h: Math.max(5.5, m), id: k }; } }
    if (best > (home ? 260 : 85)) s = null; sites.set(k, s); return s;
  };
  W.siteAt = (x, z) => W.site(Math.floor(x / VS), Math.floor(z / VS)); W.VS = VS;
  W.local = (s, x, z) => { const dx = x - s.x, dz = z - s.z; return [dx * s.c - dz * s.s, dx * s.s + dz * s.c]; };
  W.pad = function (s, x, z) { const dx = x - s.x, dz = z - s.z, u = Math.abs(dx * s.c - dz * s.s - 177) - 275, v = Math.abs(dx * s.s + dz * s.c) - 625, a = u > 0 ? u : 0, b = v > 0 ? v : 0; return a + b > 1200 ? 0 : 1 - ss(0, 420, Math.sqrt(a * a + b * b)); };
  W.sample = function (x, z, step, full) { const s = W.siteAt(x, z), o = W.raw(x, z, step, full); o.pad = 0; if (s) { const w = W.pad(s, x, z); if (w > 0) { o.h += (s.h - o.h) * w; o.pad = w; if (full) { o.forest *= 1 - ss(0, .5, w); o.farm *= 1 - ss(.3, .9, w); o.flow *= 1 - w; } } } return o; };
  W.height = (x, z) => W.sample(x, z, 4, false).h;
  W.forestMask = function (o, x, z, slope) {
    const n = gn(x / 1100, z / 1100, 60) + .55 * gn(x / 380, z / 380, 61) + .3 * gn(x / 120, z / 120, 62);
    return ss(.02, .22, n + (o.forest - .55) * 1.1 - ((o.pad || 0) > .02 ? 3 : 0)) * (o.forest > .05 ? 1 : 0) * ss(.85, .55, slope) * ss(5, 13, o.h) * ss(o.snow - 40, o.snow - 420, o.h) * (1 - ss(.25, .6, o.arid));
  };
  W.gn = gn; W.ss = ss; W.rnd = rnd; W.hash = hash; G.World = W;
})(self);
