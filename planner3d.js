/* The kitchen plan in 3D. Loaded only when a plan is on screen or being sent. Sizes are in inches: x runs along the back wall, z comes out from it. */
import * as T from "./vendor/three-kitchen.min.js";

const FLAT = { paint: "#efeeea", melamine: "#ffffff", laminate: "#a4a7a7" };
const GRAIN = { maple: ["#e2c79a", "#cfae7a", .5], redoak: ["#c08c5c", "#96603a", .8], cherry: ["#7f4a37", "#5b3022", .6], whiteoak: ["#c9ad82", "#a5855a", .8], walnut: ["#694833", "#3a2619", .9] };
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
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
const std = (color, roughness = .55, metalness = 0, more = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...more });

class Kitchen {
  constructor(width, height) {
    const r = this.renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = .96;
    this.scene = new T.Scene(); this.scene.background = new T.Color("#e9e6df"); this.cam = new T.PerspectiveCamera(36, 1.6, 4, 4000);
    const pm = new T.PMREMGenerator(r); this.scene.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; this.scene.environmentIntensity = .42; pm.dispose();
    this.sun = new T.DirectionalLight("#fff6ea", 1.7); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.radius = 5; this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .6; this.scene.add(this.sun, this.sun.target, new T.HemisphereLight("#ffffff", "#c9c4ba", .5));
    this.m = { top: std("#f4f3f0", .25), steel: std("#c7cbd0", .32, .85), dark: std("#23272e", .25, .2), kick: std("#35322f", .8), brass: std("#b48a4a", .3, .9), wall: std("#e4e0d7", .95), floor: std("#cdb898", .7), tile: std("#f6f5f1", .3), white: std("#fbfbf9", .5), sky: new T.MeshBasicMaterial({ color: "#dcecf5" }), shadow: std("#8f8d87", .9) };
    const f = planks(); this.m.floor.map = f; this.m.floor.color.set("#ffffff"); this.m.gap = std("#4a463f", .9); this.panels = {};
    this.woods = {}; this.turn = 0; this.tilt = 0; this.zoom = 1; this.size(width, height);
  }
  size(w, h) { this.renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.renderer.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  wood(k) { return this.woods[k] ||= FLAT[k] ? std(FLAT[k], .45) : std("#ffffff", .5, 0, { map: woodTexture(GRAIN[k]) }); }
  box(g, x, y, z, w, h, d, m, across) {   // corner, then size. Wood grain runs up, or across for drawers
    if (w <= 0 || h <= 0 || d <= 0) return; const b = new T.BoxGeometry(w, h, d);
    if (m === this.m.floor) { const p = b.attributes.position, u = b.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 48, p.getZ(i) / 48); }
    if (m.map && m !== this.m.floor) { const p = b.attributes.position, n = b.attributes.normal, u = b.attributes.uv, ox = rnd(), oy = rnd(); for (let i = 0; i < p.count; i++) { const a = Math.abs(n.getX(i)) > .5 ? p.getZ(i) : p.getX(i), c = Math.abs(n.getY(i)) > .5 ? p.getZ(i) : p.getY(i); u.setXY(i, (across ? c : a) / 26 + ox, (across ? a : c) / 70 + oy); } }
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
  show(p) {
    if (this.room) { this.scene.remove(this.room); this.room.traverse((o) => o.geometry?.dispose()); }
    const P = window.Planner, room = this.room = new T.Group(), { D, walls } = P.room(p), L = p.len.back, H = p.ceil || 96; this.now = this.wood(p.mat || "paint"); this.inner = this.panels[p.mat] ||= (() => { const m = this.now.clone(); m.color.multiplyScalar(.9); return m; })();   // set back a little, so a touch darker
    this.style = p.style || "shaker"; this.walls = [];
    this.box(room, -6, -1, -6, L + 12, 1, D + 6, this.m.floor); const cabs = P.cabinets(p);
    for (const w of walls) {
      const len = p.len[w], flip = w === "left" || w === "front", low = new T.Group(), high = new T.Group();
      for (const g of [low, high]) { if (w === "right") { g.rotation.y = -Math.PI / 2; g.position.set(L, 0, 0); } if (w === "left") { g.rotation.y = Math.PI / 2; g.position.set(0, 0, len); } if (w === "front") { g.rotation.y = Math.PI; g.position.set(len, 0, D); } room.add(g); }
      const X = (o) => (flip ? len - o.s - o.w : o.s); this.box(high, w === "back" ? -5 : 0, 0, -5, len + (w === "back" ? 10 : 0), H, 5, this.m.wall);
      for (const c of cabs.filter((q) => q.wall === w)) { this.cabinet(low, high, c, X(c)); if (c.d === 24 && c.h < 40) this.box(high, X(c), 36, 0, c.w, 18, .25, this.m.tile); }
      for (const o of p.items.filter((q) => q.wall === w)) { this.item(low, high, o, X(o), H); if (o.k === "stove" || o.k === "dish") this.box(high, X(o), 36, 0, o.w, o.k === "stove" ? 24 : 18, .25, this.m.tile); }
      const n = { back: [0, 1], left: [1, 0], right: [-1, 0], front: [0, -1] }[w], at = { back: [0, 0], left: [0, 0], right: [L, 0], front: [0, D] }[w]; this.walls.push({ high, n, at });
    }
    if (p.island) { const [x, y] = P.islandAt(p), g = new T.Group(); g.position.set(x, 0, y); const w = p.island, m = this.now; this.box(g, 1, 0, 3, w - 2, 4, 30, this.m.kick); this.box(g, 0, 4, .75, w, 30.5, 34.5, m); this.box(g, -1.2, 34.5, -1.2, w + 2.4, 1.6, 38.4, this.m.top); const n = Math.max(2, Math.round(w / 26)); for (let i = 0; i < n; i++) { this.drawers(g, i * w / n, 28, 35.25, w / n, [6.5]); this.doors(g, i * w / n, 4, 35.25, w / n, 24); } room.add(g); }
    this.scene.add(room); this.box3 = [L, H, D]; this.center = new T.Vector3(L / 2, H * .42, D / 2); this.reach = Math.hypot(L, D, H) / 2;
    this.sun.position.set(L * .15, H * 2.6, D * 1.9); this.sun.target.position.set(L / 2, 0, D / 2); const s = this.sun.shadow.camera, q = this.reach * 1.35; s.left = s.bottom = -q; s.right = s.top = q; s.near = 10; s.far = this.reach * 8; s.updateProjectionMatrix();
    if (p.shape !== this.shape) { this.shape = p.shape; this.reset(); }
  }
  reset() { this.turn = { one: .38, L: -.5, U: .1, two: -1.5 }[this.shape] ?? 0; this.tilt = { two: .42, U: .5 }[this.shape] ?? .3; this.zoom = 1; }
  draw() {
    const c = this.center, a = this.turn, t = this.tilt, to = new T.Vector3(Math.sin(a) * Math.cos(t), Math.sin(t), Math.cos(a) * Math.cos(t)), right = new T.Vector3(Math.cos(a), 0, -Math.sin(a)), up = new T.Vector3().crossVectors(to, right), ty = Math.tan(this.cam.fov * Math.PI / 360), tx = ty * this.cam.aspect; let far = 0;
    for (const x of [-5, this.box3[0] + 5]) for (const y of [0, this.box3[1]]) for (const z of [-5, this.box3[2]]) { const v = new T.Vector3(x, y, z).sub(c); far = Math.max(far, Math.abs(v.dot(right)) / tx + v.dot(to), Math.abs(v.dot(up)) / ty + v.dot(to)); }   // back up just far enough to see the whole room
    this.cam.position.copy(c).addScaledVector(to, far * 1.03 * this.zoom); this.cam.lookAt(c);
    for (const w of this.walls) w.high.visible = (this.cam.position.x - w.at[0]) * w.n[0] + (this.cam.position.z - w.at[1]) * w.n[1] > 0;   // a wall between you and the room is left out
    this.renderer.render(this.scene, this.cam);
  }
  dispose() { if (this.gone) return; this.gone = true; this.renderer.dispose(); this.renderer.forceContextLoss?.(); }
}

export function viewer(el, plan) {   // turns with a drag, zooms with two fingers or the buttons
  const k = new Kitchen(600, 400), cv = k.renderer.domElement; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "Your kitchen in 3D"); cv.tabIndex = 0;
  el.innerHTML = `<div class="v3-bar"><button type="button" data-v="in" aria-label="Closer">+</button><button type="button" data-v="out" aria-label="Farther">-</button><button type="button" data-v="reset">Reset view</button></div>`; el.prepend(cv);
  let queued = 0; const ask = () => { queued ||= requestAnimationFrame(() => { queued = 0; if (el.isConnected && !k.gone) k.draw(); else end(); }); };
  const fit = () => { const w = el.clientWidth; if (w) { k.size(w, Math.round(w * (w < 560 ? .8 : .56))); ask(); } }, eye = new ResizeObserver(() => (el.isConnected ? fit() : end())), end = () => { eye.disconnect(); k.dispose(); };
  const zoom = (f) => { k.zoom = Math.min(1.5, Math.max(.35, k.zoom * f)); ask(); }, tilt = (v) => { k.tilt = Math.min(1.45, Math.max(.05, v)); };
  const on = new Map(); let gap = 0;
  cv.addEventListener("pointerdown", (e) => { on.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch {} gap = 0; });
  cv.addEventListener("pointermove", (e) => {
    const a = on.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; on.set(e.pointerId, [e.clientX, e.clientY]);
    if (on.size === 2) { const [p, q] = [...on.values()], g = Math.hypot(p[0] - q[0], p[1] - q[1]); if (gap) zoom(gap / g); gap = g; return; }
    k.turn -= dx * .008; tilt(k.tilt + dy * .006); ask();
  });
  for (const t of ["pointerup", "pointercancel"]) cv.addEventListener(t, (e) => { on.delete(e.pointerId); gap = 0; });
  cv.addEventListener("wheel", (e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoom(e.deltaY > 0 ? 1.08 : .93); } }, { passive: false });
  cv.addEventListener("keydown", (e) => { const d = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (d) { e.preventDefault(); k.turn += d[0]; tilt(k.tilt + d[1]); ask(); } if (e.key === "+" || e.key === "=") zoom(.88); if (e.key === "-") zoom(1.14); });
  el.querySelector(".v3-bar").onclick = (e) => { const a = e.target.dataset.v; if (a === "in") zoom(.86); if (a === "out") zoom(1.16); if (a === "reset") { k.reset(); ask(); } };
  k.show(plan); fit(); eye.observe(el); return { update: (p) => { k.show(p); ask(); }, kitchen: k };
}
export function still(plan, w = 1300, h = 800) {   // one picture, for the email
  const k = new Kitchen(w, h); k.renderer.setPixelRatio(1); k.renderer.setSize(w, h, false); k.show(plan); k.draw(); const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(k.renderer.domElement, 0, 0); k.dispose(); return c;
}
