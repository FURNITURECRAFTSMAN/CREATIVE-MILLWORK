/* A room plan in 3D: kitchen, bathroom, built-in or closet. Loaded only when a plan is on screen or being sent. Sizes are in inches: x runs along the back wall, z comes out from it. */
import * as T from "./vendor/three-kitchen.min.js";

const FLAT = { paint: "#efeeea", melamine: "#ffffff", laminate: "#a4a7a7" };
const GRAIN = { maple: ["#e2c79a", "#cfae7a", .5], redoak: ["#c08c5c", "#96603a", .8], cherry: ["#7f4a37", "#5b3022", .6], whiteoak: ["#c9ad82", "#a5855a", .8], walnut: ["#694833", "#3a2619", .9] };
const rnd = (() => { let s = 7; const f = () => (s = (s * 16807) % 2147483647) / 2147483647; f.reset = () => { s = 7; }; return f; })();
function woodTexture([base, line, k]) {
  const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d"); x.fillStyle = base; x.fillRect(0, 0, 512, 512); x.strokeStyle = line;
  for (let i = 0; i < 420; i++) { const a = rnd() * 512, w = 3 + rnd() * 9, p = rnd() * 6.3; x.globalAlpha = (.04 + rnd() * .2) * k; x.lineWidth = .5 + rnd() * 2.2; for (const o of [-512, 0, 512]) { x.beginPath(); for (let y = 0; y <= 512; y += 32) x.lineTo(a + o + Math.sin(y / 512 * 6.2832 + p) * w, y); x.stroke(); } }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
}
function planks() {   // a light wood floor
  const c = document.createElement("canvas"); c.width = c.height = 1024; const x = c.getContext("2d");
  for (let i = 0; i < 8; i++) { let y = -rnd() * 600; while (y < 1024) { const h = 420 + rnd() * 380, v = 158 + rnd() * 22; x.fillStyle = `rgb(${v + 12},${v - 4},${v - 26})`; x.fillRect(i * 128, y, 128, h); x.strokeStyle = "#7d6a50"; for (let k = 0; k < 26; k++) { const a = i * 128 + rnd() * 128; x.globalAlpha = .05 + rnd() * .1; x.beginPath(); x.moveTo(a, y); x.lineTo(a + rnd() * 6 - 3, y + h); x.stroke(); } x.globalAlpha = .5; x.strokeRect(i * 128, y, 128, h); x.globalAlpha = 1; y += h; } }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
}
function tiles() {   // a bathroom floor
  const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d"); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 206 + rnd() * 14; x.fillStyle = `rgb(${v},${v},${v - 3})`; x.fillRect(i * 128, j * 128, 128, 128); } x.strokeStyle = "#a9a9a5"; x.lineWidth = 3; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, 512); x.moveTo(0, i * 128); x.lineTo(512, i * 128); x.stroke(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
}
const std = (color, roughness = .55, metalness = 0, more = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...more });

class Kitchen {
  constructor(width, height) {
    const r = this.renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = .96;
    this.scene = new T.Scene(); this.scene.background = new T.Color("#e9e6df"); this.cam = new T.PerspectiveCamera(36, 1.6, 4, 4000);
    const pm = new T.PMREMGenerator(r); this.scene.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; this.scene.environmentIntensity = .42; pm.dispose();
    this.sun = new T.DirectionalLight("#fff6ea", 1.7); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.radius = 5; this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .6; this.scene.add(this.sun, this.sun.target, new T.HemisphereLight("#ffffff", "#c9c4ba", .5));
    this.m = { top: std("#f4f3f0", .25), steel: std("#c7cbd0", .32, .85), dark: std("#23272e", .25, .2), kick: std("#35322f", .8), brass: std("#b48a4a", .3, .9), wall: std("#e4e0d7", .95), floor: std("#cdb898", .7), tile: std("#f6f5f1", .3), white: std("#fbfbf9", .5), sky: new T.MeshBasicMaterial({ color: "#dcecf5" }), shadow: std("#8f8d87", .9) };
    const f = planks(); this.m.floor.map = f; this.m.floor.color.set("#ffffff"); this.m.gap = std("#4a463f", .9); this.m.tilefloor = std("#ffffff", .35, 0, { map: tiles() });
    Object.assign(this.m, { china: std("#fdfdfc", .12), mirror: std("#cddbe1", .12, .25), glass: new T.MeshStandardMaterial({ color: "#cfe3ea", roughness: .05, transparent: true, opacity: .28, depthWrite: false }), cushion: std("#8d9db5", .95), stone: std("#cfcac1", .8), cloth: ["#5d7296", "#e9e4da", "#8c9a86", "#c98f6b", "#34415c"].map((c) => std(c, .95)), book: ["#33475b", "#8a4b3a", "#d8cfc0", "#5b6e5d", "#b98d4f", "#a7b2b8"].map((c) => std(c, .8)) }); this.panels = {};
    this.woods = {}; this.turn = 0; this.tilt = 0; this.zoom = 1; this.size(width, height);
  }
  size(w, h) { this.renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.renderer.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  wood(k) { return this.woods[k] ||= FLAT[k] ? std(FLAT[k], .45) : std("#ffffff", .5, 0, { map: woodTexture(GRAIN[k]) }); }
  box(g, x, y, z, w, h, d, m, across) {   // corner, then size. Wood grain runs up, or across for drawers
    if (w <= 0 || h <= 0 || d <= 0) return; const b = new T.BoxGeometry(w, h, d);
    if (m === this.m.floor || m === this.m.tilefloor) { const p = b.attributes.position, u = b.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 48, p.getZ(i) / 48); }
    if (m.map && m !== this.m.floor && m !== this.m.tilefloor) { const p = b.attributes.position, n = b.attributes.normal, u = b.attributes.uv, ox = rnd(), oy = rnd(); for (let i = 0; i < p.count; i++) { const a = Math.abs(n.getX(i)) > .5 ? p.getZ(i) : p.getX(i), c = Math.abs(n.getY(i)) > .5 ? p.getZ(i) : p.getY(i); u.setXY(i, (across ? c : a) / 26 + ox, (across ? a : c) / 70 + oy); } }
    const o = new T.Mesh(b, m); o.position.set(x + w / 2, y + h / 2, z + d / 2); o.castShadow = o.receiveShadow = true; g.add(o); return o;
  }
  pull(g, x, y, z, up, len = 6) { for (const s of [-1, 1]) this.box(g, x + (up ? -.2 : s * len * .36 - .2), y + (up ? s * len * .36 - .2 : -.2), z, .4, .4, 1.1, this.m.brass); this.box(g, x - (up ? .24 : len / 2), y - (up ? len / 2 : .24), z + 1, up ? .48 : len, up ? len : .48, .48, this.m.brass); }
  face(g, x, y, z, w, h, across) {   // one door or drawer front in the picked style
    const m = this.now, B = (...a) => this.box(g, ...a); x += .07; y += .07; w -= .14; h -= .14; if (this.style === "slab") return B(x, y, z, w, h, .75, m, across);
    if (this.style === "inset") { const q = 1.1; B(x - .07, y - .07, z, q, h + .14, .75, m); B(x + w + .07 - q, y - .07, z, q, h + .14, .75, m); B(x + q, y - .07, z, w - 2 * q, q, .75, m, true); B(x + q, y + h + .07 - q, z, w - 2 * q, q, .75, m, true); x += q + .05; y += q + .05; w -= 2 * q + .1; h -= 2 * q + .1; }
    const r = Math.min(2.4, w * .22, h * .26); B(x, y, z, r, h, .75, m); B(x + w - r, y, z, r, h, .75, m); B(x + r, y, z, w - 2 * r, r, .75, m, true); B(x + r, y + h - r, z, w - 2 * r, r, .75, m, true); B(x + r, y + r, z, w - 2 * r, h - 2 * r, .38, this.inner, across);
    if (this.style === "raised") B(x + r + 1, y + r + Math.min(1, h * .1), z, w - 2 * r - 2, h - 2 * r - 2 * Math.min(1, h * .1), .66, m, across);
  }
  doors(g, x, y, z, w, h, high) { const n = w <= 24 ? 1 : 2, e = w / n; for (let i = 0; i < n; i++) { this.face(g, x + i * e, y, z, e, h); this.pull(g, x + i * e + (n === 1 || i === 0 ? e - 1.3 : 1.3), high ? y + Math.min(6, h / 3) : y + h - Math.min(6, h / 3), z + .75, true); } }
  drawers(g, x, y, z, w, hs) { for (const h of hs) { this.face(g, x, y, z, w, h, true); this.pull(g, x + w / 2, y + h / 2, z + .75, false, Math.min(8, w * .35)); y += h; } }
  counter(g, x, w, d = 25.5) { this.box(g, x, 34.5, 0, w, 1.5, d, this.m.top); }
  cabinet(low, high, c, x) {
    const m = this.now, d = c.d - .75;
    if (c.key === "upper") { this.box(high, x, 54, 0, c.w, c.h, d, m); this.box(high, x + .02, 54.02, d - .1, c.w - .04, c.h - .04, .13, this.m.gap); this.doors(high, x, 54, d, c.w, c.h, true); return; }
    this.box(low, x, 0, 0, c.w, 4, d - 3, this.m.kick); this.box(low, x + .02, 4.02, d - .1, c.w - .04, (c.key === "pantry" ? c.h : 34.5) - 4.04, .13, this.m.gap);
    if (c.key === "pantry") { this.box(low, x, 4, 0, c.w, c.h - 4, d, m); const a = (c.h - 4) * .6; this.doors(low, x, 4, d, c.w, a); this.doors(low, x, 4 + a, d, c.w, c.h - 4 - a, true); return; }
    if (c.key === "sink") {   // the bowl is open, so the box and top are built around it
      const a = Math.max(3, c.w * .14); this.box(low, x, 4, 0, c.w, 22, d, m); this.box(low, x, 26, d - 1, c.w, 8.5, 1, m); this.box(low, x, 26, 0, .75, 8.5, d, m); this.box(low, x + c.w - .75, 26, 0, .75, 8.5, d, m);
      for (const q of [[x, 34.5, 0, a, 1.5, 25.5], [x + c.w - a, 34.5, 0, a, 1.5, 25.5], [x + a, 34.5, 0, c.w - 2 * a, 1.5, 5.5], [x + a, 34.5, 21, c.w - 2 * a, 1.5, 4.5]]) this.box(low, ...q, this.m.top);
      this.box(low, x + a, 27, 5.5, c.w - 2 * a, .4, 15.5, this.m.steel); for (const q of [[x + a - .3, 27, 5.5, .3, 7.5, 15.5], [x + c.w - a, 27, 5.5, .3, 7.5, 15.5], [x + a, 27, 5.2, c.w - 2 * a, 7.5, .3], [x + a, 27, 21, c.w - 2 * a, 7.5, .3]]) this.box(low, ...q, this.m.steel);
      const cx = x + c.w / 2, t = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0, 36, 3], [0, 47, 3], [0, 50.5, 5], [0, 50.5, 8.5], [0, 47, 10]].map(([a1, b, e]) => new T.Vector3(cx + a1, b, e))), 28, .5, 10), this.m.steel); t.castShadow = true; low.add(t); this.box(low, cx + 2, 36, 2.6, .8, 3, .8, this.m.steel);
      this.face(low, x, 28, d, c.w, 6.5, true); this.doors(low, x, 4, d, c.w, 24); return;
    }
    this.box(low, x, 4, 0, c.w, 30.5, d, m); this.counter(low, x, c.w);
    if (c.key === "drawers") this.drawers(low, x, 4, d, c.w, [12, 12, 6.5]); else { const n = c.w <= 24 ? 1 : 2; for (let i = 0; i < n; i++) this.drawers(low, x + i * c.w / n, 28, d, c.w / n, [6.5]); this.doors(low, x, 4, d, c.w, 24); }
  }
  item(low, high, o, x, H) {
    const m = this.m, w = o.w;
    if (o.k === "fridge") { this.box(low, x + .3, 1, 0, w - .6, 69, 27, m.shadow); this.box(low, x + .3, 25, 27, w - .6, 45, 2, m.steel); this.box(low, x + .3, 1, 27, w - .6, 23.6, 2, m.steel); this.box(low, x + w - 4, 30, 30, .9, 32, .9, m.dark); this.box(low, x + 6, 21, 30, w - 12, .9, .9, m.dark); }
    if (o.k === "stove") {
      this.box(low, x, 0, 0, w, 35.6, 25, m.steel); this.box(low, x + .5, 35.6, 1, w - 1, .7, 24, m.dark); this.box(low, x + 4, 11, 25, w - 8, 14, .3, m.dark); this.box(low, x + 3, 27.6, 26.4, w - 6, .9, .9, m.steel); this.box(low, x + 1, 1, 25, w - 2, 7, .4, m.steel);
      for (const i of [.25, .75]) for (const j of [8, 18]) { const c = new T.Mesh(new T.CylinderGeometry(3.6, 3.6, .3, 24), m.shadow); c.position.set(x + w * i, 36.45, j); low.add(c); }
      for (let i = 0; i < 5; i++) { const c = new T.Mesh(new T.CylinderGeometry(.9, .9, 1.2, 16), m.dark); c.rotation.x = Math.PI / 2; c.position.set(x + w * (i + .7) / 5.4, 32.5, 25.6); low.add(c); }
      this.box(high, x, 60, 0, w, 3, 19, m.steel); this.box(high, x + w / 2 - 5.5, 63, 0, 11, H - 63, 10, m.steel);
    }
    if (o.k === "dish") { this.box(low, x, 0, 0, w, 4, 20, m.kick); this.box(low, x + .2, 4, 0, w - .4, 30.4, 24.4, m.steel); this.box(low, x + 3, 30, 25.6, w - 6, .8, .8, m.steel); this.counter(low, x, w); }
    if (o.k === "window") { const t = Math.min(H - 10, 80), h = t - 42; this.box(high, x - 2, 40, 0, w + 4, h + 4, 1, m.white); const s = this.box(high, x + 1, 43, 1, w - 2, h - 2, .2, m.sky); s.castShadow = false; this.box(high, x + 1, 42 + h / 2 - .5, 1, w - 2, 1.4, .7, m.white); this.box(high, x - 3, 39, 0, w + 6, 1.2, 2.4, m.white); }
    if (o.k === "door") { this.box(high, x - 3, 0, 0, 3, 83, 1, m.white); this.box(high, x + w, 0, 0, 3, 83, 1, m.white); this.box(high, x - 3, 80, 0, w + 6, 3, 1, m.white); this.box(high, x, 0, 0, w, 80, .5, m.white); for (const [a, b] of [[8, 28], [42, 32]]) this.box(high, x + 5, a, .5, w - 10, b, .25, m.wall); this.box(high, x + w - 4, 37, .5, 1.6, 1.6, 2, m.brass); }
  }
  round(g, x, y, z, rad, h, m, flat = 1) { const c = new T.Mesh(new T.CylinderGeometry(rad, rad * .92, h, 32), m); c.scale.z = flat; c.position.set(x, y + h / 2, z); c.castShadow = c.receiveShadow = true; g.add(c); return c; }
  pipe(g, pts, rad, m) { const c = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(...q))), 24, rad, 10), m); c.castShadow = true; g.add(c); }
  shell(g, x, y, w, h, d, n) {   // an open box with n spaces. Returns the floor height of each
    const t = .75, m = this.now, e = (h - t) / n, out = []; this.box(g, x, y, 0, t, h, d, m); this.box(g, x + w - t, y, 0, t, h, d, m); this.box(g, x + t, y, 0, w - 2 * t, h, .4, this.inner);
    for (let i = 0; i <= n; i++) { this.box(g, x + t, y + i * e, .4, w - 2 * t, t, d - (i && i < n ? .8 : .4), m, true); if (i < n) out.push([y + i * e + t, e - t]); } return out;
  }
  books(g, x, w, [y, h], d) { let a = x + 1.2; const end = x + w * (.45 + rnd() * .4); while (a < end - 1.6) { const t = .9 + rnd() * .9, tall = Math.min(h - 1.2, 7.5 + rnd() * 3); if (tall < 4) return; this.box(g, a, y, 1, t, tall, Math.min(d - 2, 6.5), this.m.book[Math.floor(rnd() * 6)]); a += t + .05; } if (x + w - a > 8 && h > 8) this.round(g, x + w - 4.5, y, d / 2, 2, Math.min(6.5, h - 2), this.m.china); }
  folded(g, x, w, [y, h], d) { const n = Math.max(1, Math.floor((w - 3) / 12)), e = (w - 3) / n; for (let i = 0; i < n; i++) { const k = Math.min(4, Math.floor((h - 2) / 1.8)); for (let j = 0; j < k - (i % 2); j++) this.box(g, x + 1.5 + i * e + .5, y + j * 1.75, 2, e - 1.4, 1.65, d - 4, this.m.cloth[(i * 2 + j + Math.round(y)) % 5]); } }
  hangers(g, x, w, up, drop, d) { this.box(g, x + .75, up - .5, d / 2 - .5, w - 1.5, 1, 1, this.m.steel); for (let a = x + 3; a < x + w - 3.4; a += 2.7) { const k = Math.floor(rnd() * 5), h = drop * (.68 + rnd() * .32); this.box(g, a, up - 3 - h, d / 2 - 7.5, 1.5, h, 15, this.m.cloth[k]); this.box(g, a + .6, up - 3, d / 2 - .2, .3, 3, .4, this.m.steel); } }
  bath(low, high, x, w, float, sinks, window) {
    const m = this.now, d = 20.25, lo = float ? 14 : 4, top = 33; if (!float) this.box(low, x, 0, 0, w, 4, d - 3, this.m.kick); const cut = sinks.map((k) => [x + w * k - 8, x + w * k + 8]);
    this.box(low, x, lo, 0, w, top - 7 - lo, d, m); this.box(low, x, top - 7, d - 1, w, 7, 1, m); this.box(low, x, top - 7, 0, .75, 7, d, m); this.box(low, x + w - .75, top - 7, 0, .75, 7, d, m); this.box(low, x + .02, lo + .02, d - .1, w - .04, top - lo - .04, .13, this.m.gap);
    let a = x - .5; for (const [b, c] of [...cut, [x + w + .5, 0]]) { this.box(low, a, top, 0, b - a, 1.5, 22, this.m.top); if (c) { this.box(low, b, top, 0, 16, 1.5, 5, this.m.top); this.box(low, b, top, 16.5, 16, 1.5, 5.5, this.m.top); this.box(low, b, top - 5, 5, 16, .4, 11.5, this.m.china); for (const q of [[b - .3, .3, 5, 11.5], [c, .3, 5, 11.5], [b, 16, 4.7, .3], [b, 16, 16.5, .3]]) this.box(low, q[0], top - 5, q[2], q[1], 6.4, q[3], this.m.china); const cx = b + 8; this.pipe(low, [[cx, 34.5, 3], [cx, 41, 3], [cx, 43, 4.6], [cx, 42.6, 7.4], [cx, 41.4, 8]], .45, this.m.steel); a = c; } }
    const third = (s, n) => this.drawers(low, s, lo, d, n, [(top - lo) / 3, (top - lo) / 3, (top - lo) / 3]); if (float) this.drawers(low, x, lo, d, w, [9.5, 9.5]); else if (sinks.length > 1) { const e = w * .37; this.doors(low, x, lo, d, e, top - lo); this.doors(low, x + w - e, lo, d, e, top - lo); third(x + e, w - 2 * e); } else if (w > 30) { third(x, w * .3); this.doors(low, x + w * .3, lo, d, w * .7, top - lo); } else this.doors(low, x, lo, d, w, top - lo);
    if (!window) for (const k of sinks) { const n = Math.min(sinks.length > 1 ? w * .4 : w * .8, 36), s = x + w * k - n / 2; this.box(high, s - .8, 43.2, 0, n + 1.6, 33.6, .8, this.m.brass); this.box(high, s, 44, .8, n, 32, .15, this.m.mirror); this.box(high, s + n / 2 - 9, 79.5, 0, 18, 1, 1.5, this.m.brass); for (const j of [-6, 0, 6]) this.round(high, s + n / 2 + j, 80, 3.6, 1.7, 4.6, this.m.china); }
  }
  piece(low, high, o, x, H, top, p) {   // everything that isn't in a kitchen
    const w = o.w, m = this.m, now = this.now, B = (...a) => this.box(high, ...a), kick = (g, d) => this.box(g, x, 0, 0, w, 4, d - 3, m.kick), gap = (g, y, h, d) => this.box(g, x + .02, y + .02, d - .1, w - .04, h - .04, .13, m.gap), n14 = Math.max(3, Math.round(top / 14));
    const shelf = (d, n, fill) => { for (const s of this.shell(high, x, 0, w, top, d, n)) fill?.(s); };
    const many = (g, y, h, d, hi) => { const n = Math.max(1, Math.ceil(w / 48)), e = w / n; for (let i = 0; i < n; i++) this.doors(g, x + i * e, y, d, e, h, hi); };
    ({
      vanity: () => this.bath(low, high, x, w, p.float, [.5], this.lit(p, o)), vanity2: () => this.bath(low, high, x, w, p.float, [.25, .75], this.lit(p, o)),
      linen: () => { const t = Math.min(84, H - 6), d = 17.25, a = t * .4, b = t * .6; kick(high, 18); B(x, 4, 0, w, a - 4, d, now); gap(high, 4, a - 4, d); this.doors(high, x, 4, d, w, a - 4); this.folded(high, x, w, this.shell(high, x, a, w, b - a, 18, 1)[0], 17); B(x, b, 0, w, t - b, d, now); gap(high, b, t - b, d); this.doors(high, x, b, d, w, t - b, true); },
      wallcab: () => { B(x, 54, 0, w, 30, 8.25, now); gap(high, 54, 30, 8.25); this.doors(high, x, 54, 8.25, w, 30, true); },
      toilet: () => { const c = x + w / 2; this.box(low, c - 9, 14, .5, 18, 16, 8, m.china); this.box(low, c - 9.5, 30, 0, 19, 1.4, 9, m.china); this.box(low, c - 5, 0, 5, 10, 14, 14, m.china); this.round(low, c, 6, 17.5, 7.2, 10, m.china, 1.38); this.round(low, c, 16, 17.5, 7.8, 1.6, m.china, 1.36); this.box(low, c - 7.5, 27, 8.5, 2, .6, 1, m.steel); },
      tub: () => { const d = 30; this.box(low, x, 0, 0, w, 6, d, m.china); for (const q of [[x, 0, w, 3], [x, d - 3, w, 3], [x, 3, 4, d - 6], [x + w - 4, 3, 4, d - 6]]) this.box(low, q[0], 6, q[1], q[2], 14, q[3], m.china); this.pipe(low, [[x + 2, 20, 15], [x + 2, 27, 15], [x + 4, 28.5, 15], [x + 7.5, 27.5, 15]], .7, m.steel); this.box(high, x, 20, 0, w, 40, .3, m.tile); },
      shower: () => { const d = 36; this.box(low, x, 0, 0, w, 3.5, d, m.china); B(x, 3.5, 0, w, 78, .4, m.tile); for (const q of [[x, 3.5, d - .5, w, 75, .4], [x, 3.5, .4, .4, 75, d - 1], [x + w - .4, 3.5, .4, .4, 75, d - 1]]) { const g = B(...q, m.glass); g.castShadow = false; } B(x, 78.5, d - .8, w, 1, 1, m.steel); B(x + w * .62, 38, d, 1, 10, 1.4, m.steel); this.pipe(high, [[x + w / 2, 72, .4], [x + w / 2, 76, 3], [x + w / 2, 76, 10]], .5, m.steel); this.round(high, x + w / 2, 74.6, 10, 4, .8, m.steel); },
      combo: () => { kick(high, 18); B(x, 4, 0, w, 25, 17.25, now); gap(high, 4, 25, 17.25); many(high, 4, 25, 17.25); B(x - .1, 29, 0, w + .2, 1.2, 18.6, now, true); for (const s of this.shell(high, x, 30.2, w, top - 30.2, 12, Math.max(2, Math.round((top - 30) / 14)))) this.books(high, x, w, s, 12); },
      shelves: () => shelf(12, n14, (s) => this.books(high, x, w, s, 12)), racks: () => shelf(14, n14, (s) => this.folded(high, x, w, s, 14)),
      shoes: () => shelf(14, Math.max(4, Math.round(top / 8)), ([y]) => { for (let a = x + 2; a + 8.4 < x + w; a += 9.6) for (const j of [0, 4.3]) this.box(high, a + j, y, 2.5, 3.7, 3, 10.5, m.cloth[Math.floor(rnd() * 5)]); }),
      tall: () => { kick(high, 18); B(x, 4, 0, w, top - 4, 17.25, now); gap(high, 4, top - 4, 17.25); many(high, 4, top * .4 - 4, 17.25); many(high, top * .4, top * .6, 17.25, true); },
      robe: () => { kick(high, 24); B(x, 4, 0, w, top - 4, 23.25, now); gap(high, 4, top - 4, 23.25); const n = Math.max(1, Math.round(w / 21)), e = w / n; for (let i = 0; i < n; i++) { this.face(high, x + i * e, 4, 23.25, e, top - 4); this.pull(high, x + i * e + (i % 2 ? 1.4 : e - 1.4), top * .5, 24, true, 9); } },
      tv: () => { kick(high, 18); B(x, 4, 0, w, 15, 17.25, now); gap(high, 4, 15, 17.25); many(high, 4, 15, 17.25); B(x - .1, 19, 0, w + .2, 1.2, 18.6, now, true); B(x, 20.2, 0, w, top - 20.2, 1.5, this.inner); B(x, top - 4, 1.5, w, 4, 10.5, now, true); const wd = Math.min(w - 10, (top - 34) * 1.7), ht = wd / 1.75; B(x + (w - wd) / 2, (top + 18) / 2 - ht / 2, 1.5, wd, ht, 2, m.dark); },
      lockers: () => { const t = Math.min(top, 84), k = Math.max(1, Math.round(w / 20)), e = w / k; for (let i = 0; i < k; i++) { const s = x + i * e; this.shell(high, s, 0, e, 17, 17.5, 1); this.shell(high, s, t - 14, e, 14, 14, 1); B(s, 17, 0, .75, t - 31, 14, now); B(s + e - .75, 17, 0, .75, t - 31, 14, now); B(s + .75, 17, 0, e - 1.5, t - 31, .6, this.inner); for (const q of [.32, .68]) { B(s + e * q - .4, t - 22, .6, .8, 2.4, .5, m.brass); B(s + e * q - .4, t - 22, .6, .8, .8, 2.6, m.brass); } if (i % 2 === 0) B(s + e * .32 - 4, t - 48, 1.6, 9, 27, 3, m.cloth[(i * 2 + 4) % 5]); if (i % 2) for (const j of [3, 8]) B(s + j, .75, 4, 4, 3.2, 10.5, m.cloth[3]); else B(s + 2.5, .75, 3, e - 5, 9, 12, std("#b89a6c", .95)); } B(x - .2, 17, 0, w + .4, 1.5, 18.4, now, true); },
      bench: () => { const n = Math.max(1, Math.round(w / 32)); this.box(low, x, 0, 0, w, 2, 17, m.kick); this.box(low, x, 2, 0, w, 16, 19.25, now); gap(low, 2, 16, 19.25); for (let i = 0; i < n; i++) this.drawers(low, x + i * w / n, 2, 19.25, w / n, [16]); this.box(low, x + .3, 18, .3, w - .6, 3.4, 19.4, m.cushion); for (const [s, c] of [[x + 3, 1], [x + w - 18, 3]]) { const q = this.box(low, s, 21.2, 2, 15, 14, 4.5, m.cloth[c]); q.rotation.x = -.2; } },
      desk: () => { const e = Math.min(18, w * .3); for (const s of [x, x + w - e]) { this.box(low, s, 0, 0, e, 28.4, 23.25, now); this.box(low, s + .02, .02, 23.15, e - .04, 28.3, .13, m.gap); this.drawers(low, s, 0, 23.25, e, [9.4, 9.4, 9.4]); } this.box(low, x + e, 12, 0, w - 2 * e, 16.4, .75, this.inner); this.box(low, x - .4, 28.4, 0, w + .8, 1.6, 25, now, true); this.box(low, x + w / 2 - 9, 30, 7, 18, .6, 12, m.steel); const lid = this.box(low, x + w / 2 - 9, 30.4, 6.6, 18, 11.5, .5, m.dark); lid.rotation.x = -.16; },
      ledge: () => { for (const y of [54, 68]) { B(x, y, 0, w, 2, 10, now, true); this.books(high, x, w, [y + 2, 12], 10); } },
      fire: () => { for (const q of [[x, 0, 9, 50], [x + w - 9, 0, 9, 50], [x + 9, 34, w - 18, 16]]) B(q[0], q[1], 0, q[2], q[3], 6, m.stone); B(x + 9, 0, 0, w - 18, 34, .8, m.dark); B(x - 2, 50, 0, w + 4, 3.5, 9.5, now, true); B(x - 2, 0, 0, w + 4, 1.4, 20, m.stone); for (const j of [-7, 0, 7]) B(x + w / 2 + j - 2.6, 1.4, 1.4, 5.2, 4.5, 4, m.book[1]); },
      hang: () => { this.shell(high, x, 0, w, top, 20, 1); B(x + .75, top - 13, .4, w - 1.5, .75, 19, now, true); this.folded(high, x, w, [top - 12.2, 11], 19); this.hangers(high, x, w, top - 16, Math.min(42, top - 36), 20); },
      hang2: () => { this.shell(high, x, 0, w, top, 20, 1); B(x + .75, top - 13, .4, w - 1.5, .75, 19, now, true); this.folded(high, x, w, [top - 12.2, 11], 19); this.hangers(high, x, w, top - 16, Math.min(25, top / 2 - 14), 20); B(x + .75, top / 2 - 7, .4, w - 1.5, .75, 14, now, true); this.hangers(high, x, w, top / 2 - 9, Math.min(25, top / 2 - 15), 20); },
      tower: () => { const a = top * .46; kick(high, 20); B(x, 4, 0, w, a - 4, 19.25, now); gap(high, 4, a - 4, 19.25); this.drawers(high, x, 4, 19.25, w, Array(4).fill((a - 4) / 4)); for (const s of this.shell(high, x, a, w, top - a, 20, 3)) this.folded(high, x, w, s, 20); },
    })[o.k]?.();
  }
  lit(p, o) { return p.items.some((q) => q.k === "window" && q.wall === o.wall && q.s < o.s + o.w && q.s + q.w > o.s); }   // no mirror in front of a window
  sign(p) { return JSON.stringify([p.type, p.shape, p.len, p.ceil, p.tall, p.island, p.mat, p.style, p.float, p.items.map((o) => [o.k, o.w, o.wall])]); }
  follow(p) {   // when pieces only slid along their wall, slide them here too instead of building the room again
    if (!this.made || this.made !== this.sign(p)) { this.show(p); return; } this.plan = p; p.items.forEach((o, n) => { const q = this.parts[n]; if (q) for (const g of q.groups) g.position.x = q.X(o) - q.x; });
  }
  mark(n) {   // a frame around the picked piece
    if (this.frame) { this.scene.remove(this.frame); this.frame.traverse((o) => o.geometry?.dispose()); this.frame = null; } this.picked = n; const q = this.parts[n]; if (!q) return;
    this.scene.updateMatrixWorld(true); const b = new T.Box3(); for (const g of q.groups) if (g.children.length && g.parent.visible) b.expandByObject(g); if (b.isEmpty()) return; b.expandByScalar(.7); const size = b.getSize(new T.Vector3()), box = new T.BoxGeometry(size.x, size.y, size.z), g = this.frame = new T.Group();
    g.add(new T.Mesh(box, this.m.glow ||= new T.MeshBasicMaterial({ color: "#e09a35", transparent: true, opacity: .16, depthWrite: false })), new T.LineSegments(new T.EdgesGeometry(box), this.m.edge ||= new T.LineBasicMaterial({ color: "#d07d10" }))); b.getCenter(g.position); this.scene.add(g);
  }
  aim(e) { const r = this.renderer.domElement.getBoundingClientRect(), c = this.ray ||= new T.Raycaster(); c.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), this.cam); return c; }
  hit(e) {   // which piece is under the finger, and where it was touched
    for (const h of this.aim(e).intersectObject(this.room, true)) { let o = h.object, n = -1, seen = true; while (o) { if (!o.visible) seen = false; if (o.userData.n !== undefined) n = o.userData.n; o = o.parent; } if (seen) return { n, point: h.point }; } return { n: -1 };
  }
  out(w, v) { const L = this.plan.len.back, D = this.box3[2]; return w === "back" ? v.z : w === "front" ? D - v.z : w === "left" ? v.x : L - v.x; }   // distance from a wall
  along(e, w, off) {   // the place along a wall that the finger points at
    const { origin: o, direction: d } = this.aim(e).ray, side = w === "left" || w === "right", L = this.plan.len.back, D = this.box3[2], at = w === "back" ? off : w === "front" ? D - off : w === "left" ? off : L - off, t = side ? (at - o.x) / d.x : (at - o.z) / d.z; if (!(t > 0)) return null;
    return { s: side ? o.z + d.z * t : o.x + d.x * t, y: o.y + d.y * t };
  }
  show(p) {
    if (this.room) { this.scene.remove(this.room); this.room.traverse((o) => o.geometry?.dispose()); }
    const P = window.Planner, room = this.room = new T.Group(), { D, walls } = P.room(p), L = p.len.back, H = p.ceil, top = P.room(p).top, bath = p.type === "bathroom"; rnd.reset(); this.now = this.wood(p.mat || "paint"); this.inner = this.panels[p.mat] ||= (() => { const m = this.now.clone(); m.color.multiplyScalar(.9); return m; })();   // set back a little, so a touch darker
    this.style = p.style || "shaker"; this.walls = []; this.parts = []; this.made = this.sign(p); this.plan = p;
    this.box(room, -6, -1, -6, L + 12, 1, D + 6, bath ? this.m.tilefloor : this.m.floor); const cabs = p.type === "kitchen" ? P.cabinets(p) : [];
    for (const w of walls) {
      const len = p.len[w], flip = w === "left" || w === "front", low = new T.Group(), high = new T.Group();
      for (const g of [low, high]) { if (w === "right") { g.rotation.y = -Math.PI / 2; g.position.set(L, 0, 0); } if (w === "left") { g.rotation.y = Math.PI / 2; g.position.set(0, 0, len); } if (w === "front") { g.rotation.y = Math.PI; g.position.set(len, 0, D); } room.add(g); }
      const X = (o) => (flip ? len - o.s - o.w : o.s); this.box(high, w === "back" ? -5 : 0, 0, -5, len + (w === "back" ? 10 : 0), H, 5, this.m.wall);
      p.items.forEach((o, n) => {
        if (o.wall !== w) return; const a = new T.Group(), b = new T.Group(), x = X(o); a.userData.n = b.userData.n = n; low.add(a); high.add(b); this.parts[n] = { groups: [a, b], x, X };
        for (const c of cabs) if (c.i === n) this.cabinet(a, b, c, x); this.item(a, b, o, x, H); this.piece(a, b, o, x, H, top, p);
        if (["base", "drawers", "sink", "stove", "dish"].includes(o.k)) this.box(b, x, 36, 0, o.w, o.k === "stove" ? 24 : 18, .25, this.m.tile);
      });
      const n = { back: [0, 1], left: [1, 0], right: [-1, 0], front: [0, -1] }[w], at = { back: [0, 0], left: [0, 0], right: [L, 0], front: [0, D] }[w]; this.walls.push({ w, len, high, n, at });
    }
    if (p.island) {
      const [x, y] = P.islandAt(p), g = new T.Group(), w = p.island, m = this.now, closet = p.type === "closet", d = closet ? 30 : 36, n = Math.max(1, Math.round(w / 26)); g.position.set(x, 0, y);
      this.box(g, 1, 0, 3, w - 2, 4, d - 6, this.m.kick); this.box(g, 0, 4, .75, w, 30.5, d - 1.5, m); this.box(g, .02, 4.02, d - .85, w - .04, 30.4, .13, this.m.gap); this.box(g, -1.2, 34.5, -1.2, w + 2.4, 1.6, d + 2.4, this.m.top);
      for (let i = 0; i < n; i++) if (closet) this.drawers(g, i * w / n, 4, d - .75, w / n, [12, 10.5, 8]); else { this.drawers(g, i * w / n, 28, d - .75, w / n, [6.5]); this.doors(g, i * w / n, 4, d - .75, w / n, 24); } room.add(g);
    }
    this.scene.add(room); this.box3 = [L, H, D]; this.center = new T.Vector3(L / 2, H * .42, D / 2); this.reach = Math.hypot(L, D, H) / 2;
    this.sun.position.set(L * .15, H * 2.6, D * 1.9); this.sun.target.position.set(L / 2, 0, D / 2); const s = this.sun.shadow.camera, q = this.reach * 1.35; s.left = s.bottom = -q; s.right = s.top = q; s.near = 10; s.far = this.reach * 8; s.updateProjectionMatrix();
    const now = p.type + p.shape; if (now !== this.last) { this.last = now; this.shape = p.shape; this.reset(); }
  }
  reset() { const closet = this.last?.startsWith("closet") && { U: [-.72, .46], two: [-.95, .5] }[this.shape]; if (closet) { [this.turn, this.tilt] = closet; this.zoom = 1; return; }   // look past one side, so what hangs on the other shows
    this.turn = { one: .38, L: -.5, U: .1, two: -1.5 }[this.shape] ?? 0; this.tilt = { two: .42, U: .5 }[this.shape] ?? .3; this.zoom = 1; }
  draw() {
    const c = this.center, a = this.turn, t = this.tilt, to = new T.Vector3(Math.sin(a) * Math.cos(t), Math.sin(t), Math.cos(a) * Math.cos(t)), right = new T.Vector3(Math.cos(a), 0, -Math.sin(a)), up = new T.Vector3().crossVectors(to, right), ty = Math.tan(this.cam.fov * Math.PI / 360), tx = ty * this.cam.aspect; let far = 0;
    for (const x of [-5, this.box3[0] + 5]) for (const y of [0, this.box3[1]]) for (const z of [-5, this.box3[2]]) { const v = new T.Vector3(x, y, z).sub(c); far = Math.max(far, Math.abs(v.dot(right)) / tx + v.dot(to), Math.abs(v.dot(up)) / ty + v.dot(to)); }   // back up just far enough to see the whole room
    this.cam.position.copy(c).addScaledVector(to, far * 1.03 * this.zoom); this.cam.lookAt(c);
    for (const w of this.walls) w.high.visible = (this.cam.position.x - w.at[0]) * w.n[0] + (this.cam.position.z - w.at[1]) * w.n[1] > 0;   // a wall between you and the room is left out
    this.renderer.render(this.scene, this.cam);
  }
  dispose() { if (this.gone) return; this.gone = true; this.renderer.dispose(); this.renderer.forceContextLoss?.(); }
}

export function viewer(el, plan, hooks) {   // turns with a drag, zooms with two fingers or the buttons. With hooks, a tap picks a piece and a drag moves the picked one
  const k = new Kitchen(600, 400), cv = k.renderer.domElement; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "Your plan in 3D"); cv.tabIndex = 0;
  el.innerHTML = `<div class="v3-bar"><button type="button" data-v="in" aria-label="Closer">+</button><button type="button" data-v="out" aria-label="Farther">-</button><button type="button" data-v="above">From above</button><button type="button" data-v="reset">Reset</button></div>`; el.prepend(cv);
  let queued = 0; const ask = () => { queued ||= requestAnimationFrame(() => { queued = 0; if (el.isConnected && !k.gone) k.draw(); else end(); }); };
  const fit = () => { const w = el.clientWidth; if (w) { k.size(w, Math.round(w * (w < 560 ? .86 : w < 800 ? .72 : .56))); ask(); } }, eye = new ResizeObserver(() => (el.isConnected ? fit() : end())), end = () => { eye.disconnect(); k.dispose(); };
  const zoom = (f) => { k.zoom = Math.min(1.5, Math.max(.35, k.zoom * f)); ask(); }, tilt = (v) => { k.tilt = Math.min(1.45, Math.max(.05, v)); };
  const on = new Map(); let gap = 0, drag = null, from = null, went = 0;
  cv.addEventListener("pointerdown", (e) => {
    if (e.button) return; on.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch {} gap = 0; went = 0; if (!hooks || on.size > 1) { drag = null; from = null; return; }
    from = k.hit(e); if (from.n >= 0 && from.n === k.picked) { const o = hooks.size(from.n), off = k.out(o.wall, from.point), a = k.along(e, o.wall, off); if (a) drag = { n: from.n, off, wall: o.wall, grip: a.s - o.s }; }
  });
  cv.addEventListener("pointermove", (e) => {
    const a = on.get(e.pointerId); if (!a) { if (hooks && e.pointerType === "mouse") cv.style.cursor = k.hit(e).n >= 0 ? "pointer" : ""; return; } const dx = e.clientX - a[0], dy = e.clientY - a[1]; on.set(e.pointerId, [e.clientX, e.clientY]); went += Math.abs(dx) + Math.abs(dy);
    if (on.size === 2) { const [p, q] = [...on.values()], g = Math.hypot(p[0] - q[0], p[1] - q[1]); if (gap) zoom(gap / g); gap = g; return; }
    if (drag) {
      if (went < 5) return; const o = hooks.size(drag.n); if (!o) return; let q = k.along(e, o.wall, drag.off), w = o.wall; const len = k.plan.len[w];
      if (!q || q.s < -4 || q.s > len + 4) for (const x of k.walls) if (x.w !== w && x.high.visible) { const h = k.along(e, x.w, drag.off); if (h && h.s >= 0 && h.s <= x.len && h.y > -12 && h.y < k.box3[1]) { q = h; w = x.w; break; } }   // around the corner to another wall
      if (q) hooks.move(drag.n, w, q.s - (w === drag.wall ? drag.grip : o.w / 2)); return;
    }
    if (went < 5) return; k.turn -= dx * .008; tilt(k.tilt + dy * .006); ask();
  });
  if (hooks) cv.addEventListener("touchstart", (e) => { if (e.touches.length > 1) return; const n = k.hit(e.touches[0]).n; if (n >= 0 && n === k.picked) e.preventDefault(); }, { passive: false });   // the page stays still while the picked piece is dragged
  for (const t of ["pointerup", "pointercancel"]) cv.addEventListener(t, (e) => {
    if (!on.delete(e.pointerId)) return; gap = 0; const moved = drag && went >= 5; if (moved) { k.made = ""; k.follow(k.plan); k.mark(k.picked); ask(); } else if (hooks && from && t === "pointerup" && went < 8 && from.n !== k.picked) hooks.pick(from.n); drag = null; from = null;
  });
  cv.addEventListener("wheel", (e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoom(e.deltaY > 0 ? 1.08 : .93); } }, { passive: false });
  cv.addEventListener("keydown", (e) => { const d = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (d) { e.preventDefault(); k.turn += d[0]; tilt(k.tilt + d[1]); ask(); } if (e.key === "+" || e.key === "=") zoom(.88); if (e.key === "-") zoom(1.14); });
  el.querySelector(".v3-bar").onclick = (e) => { const a = e.target.dataset.v; if (a === "in") zoom(.86); if (a === "out") zoom(1.16); if (a === "above") { k.turn = 0; k.tilt = 1.45; k.zoom = 1; ask(); } if (a === "reset") { k.reset(); ask(); } };
  k.show(plan); fit(); eye.observe(el); let next = null; const update = (p, n = -1) => { const first = !next; next = [p, n]; if (first) requestAnimationFrame(() => { const [q, m] = next; next = null; if (k.gone) return; k.follow(q); k.draw(); k.mark(m); k.draw(); }); };   // at most once per frame
  return { update, kitchen: k };
}
export function still(plan, w = 1300, h = 800) {   // one picture, for the email
  const k = new Kitchen(w, h); k.renderer.setPixelRatio(1); k.renderer.setSize(w, h, false); k.show(plan); k.draw(); const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(k.renderer.domElement, 0, 0); k.dispose(); return c;
}
