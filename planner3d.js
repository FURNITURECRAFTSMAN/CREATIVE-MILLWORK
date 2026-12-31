/* A room plan in 3D: kitchen, bathroom, built-in or closet. Loaded only when a plan is on screen or being sent. Sizes are in inches: x runs along the back wall, z comes out from it. */
import * as T from "./vendor/three-kitchen.min.js";

const FLAT = { paint: "#f1efe9", melamine: "#fbfbfa", laminate: "#a4a7a7" }, WOODS = { maple: "#dcbd8e", redoak: "#b9804f", cherry: "#84492f", whiteoak: "#b99a6c", walnut: "#5a3c2a" };
/* light that arrives from the room photo from all around is kept low, because the soft shadows are worked out separately. Its reflections stay at full strength */
T.ShaderChunk.envmap_physical_pars_fragment = T.ShaderChunk.envmap_physical_pars_fragment.replace("return PI * envMapColor.rgb * envMapIntensity;", "return PI * envMapColor.rgb * envMapIntensity * .3;");
const file = (n) => new URL("images/planner/" + n, document.baseURI).href;
const rnd = (() => { let s = 7; const f = () => (s = (s * 16807) % 2147483647) / 2147483647; f.reset = () => { s = 7; }; return f; })();
const std = (color, roughness = .55, metalness = 0, more = {}) => { const { uv, fixed, sharp, ...rest } = more, m = new T.MeshStandardMaterial({ color, roughness, metalness, ...rest }); m.userData = { uv, fixed, sharp }; return m; };   // uv is how many inches one picture covers
const SAMPLES = 96;   // how many slightly different exposures are averaged into the finished picture

class Kitchen {
  constructor(width, height) {
    const r = this.renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.04;
    this.scene = new T.Scene(); this.scene.background = new T.Color("#e3dfd7"); this.cam = new T.PerspectiveCamera(40, 1.6, 4, 6000); this.waits = [];
    const pm = new T.PMREMGenerator(r), use = (rt) => { this.scene.environment = rt.texture; }; use(pm.fromScene(new T.RoomEnvironment(), .04)); this.waits.push(new T.EXRLoader().setDataType(T.FloatType).loadAsync(file("room.exr")).then((x) => { if (this.gone) return; const d = x.image.data; for (let i = 0; i < d.length; i += 4) { const y = (d[i] + d[i + 1] + d[i + 2]) / 3, k = y > 1.5 ? 1.5 / y : 1; for (let j = 0; j < 3; j++) d[i + j] = (d[i + j] * .25 + y * .75) * k; } use(pm.fromEquirectangular(x)); this.scene.environmentRotation.y = 1.1; x.dispose(); this.loaded?.(); }).catch((e) => console.error(e)));
    const lamp = (c, n) => { const l = new T.DirectionalLight(c, 0); l.castShadow = true; l.shadow.mapSize.set(n, n); l.shadow.bias = -.0008; l.shadow.normalBias = .35; this.scene.add(l, l.target); return l; };
    this.sun = lamp("#fff6ea", 2048); this.sky = lamp("#fbfbfb", 1024); this.sun.shadow.radius = 4; this.fill = new T.HemisphereLight("#fbfaf8", "#c0ab90", 1); this.scene.add(this.fill);
    this.m = { top: std("#ffffff", .16, 0, { uv: [60, 60] }), steel: std("#c9cbcc", .3, 1), chrome: std("#dfe2e4", .09, 1), dark: std("#15171a", .1, .1), iron: std("#1c1c1d", .6, .3), kick: std("#2b2826", .8), brass: std("#b9995f", .28, 1), wall: std("#e2ddd3", .92, 0, { uv: [40, 40], fixed: true, sharp: true }), floor: std("#c4aa86", .36, 0, { uv: [98, 98], fixed: true, sharp: true }), tile: std("#f3f2ee", .14, 0, { uv: [24, 24], fixed: true, sharp: true }), white: std("#f7f6f2", .42), beyond: std("#e2ddd3", .95, 0, { uv: [40, 40], fixed: true, sharp: true, emissive: "#4d4a45" }), ceiling: std("#f6f4ef", .95, 0, { uv: [96, 96], emissive: "#b9b5ad" }), sky: new T.MeshBasicMaterial({ color: "#dcecf5" }), shadow: std("#3a3b3d", .7), gap: std("#2c2824", .95, 0, { sharp: true }), tilefloor: std("#cfcbc3", .3, 0, { uv: [48, 48], fixed: true, sharp: true }) };
    Object.assign(this.m, { china: std("#fbfaf7", .08), mirror: std("#e9eef0", .03, 1), glass: new T.MeshStandardMaterial({ color: "#dcebee", roughness: .03, transparent: true, opacity: .16, depthWrite: false }), cushion: std("#8d9db5", .95), stone: std("#cbc5ba", .75), cloth: ["#4d6186", "#e5dfd3", "#8a9682", "#b9805d", "#2f3b52"].map((c) => std(c, .97)), book: ["#2f4154", "#7d4334", "#d3c9b8", "#56685a", "#a9814a", "#98a4ab"].map((c) => std(c, .75)), leaf: std("#5b7048", .7), fruit: std("#e3b13a", .5), board: std("#b98a58", .55) });
    this.photo("stone", (x) => { this.m.top.map = x; }); this.photo("floor", (x) => { this.m.floor.map = x; this.m.floor.bumpMap = x; this.m.floor.bumpScale = .5; this.m.floor.color.set("#f4f3f2"); }); this.photo("floor-tile", (x) => { this.m.tilefloor.map = x; this.m.tilefloor.color.set("#fff"); });
    this.photo("tile", (x) => { this.m.tile.map = x; this.m.tile.color.set("#fff"); }); this.photo("tile-n", (x) => { this.m.tile.normalMap = x; }, true); this.photo("plaster", (x) => { this.m.wall.bumpMap = x; this.m.wall.bumpScale = .07; }, true); this.photo("garden", (x) => { this.m.sky.map = x; this.m.sky.color.setScalar(2.1); });
    const c = document.createElement("canvas"); c.width = 64; c.height = 512; const g = c.getContext("2d"); for (let y = 0; y < 512; y++) { g.fillStyle = `rgba(0,0,0,1)`; const v = 150 + rnd() * 90; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, 64, 1); } const brush = new T.CanvasTexture(c); brush.wrapS = brush.wrapT = T.RepeatWrapping; brush.anisotropy = 8; this.m.steel.roughnessMap = brush; this.m.steel.roughness = .42; this.m.steel.userData.uv = [12, 9]; this.m.steel.userData.up = true;
    this.woods = {}; this.turn = 0; this.tilt = 0; this.zoom = 1; this.size(width, height);
    const ok = r.extensions.has("EXT_color_buffer_float") || r.extensions.has("EXT_color_buffer_half_float"); if (ok) this.film(r.extensions.has("EXT_color_buffer_float") && r.extensions.has("OES_texture_float_linear") ? T.FloatType : T.HalfFloatType);
  }
  photo(n, put, plain) {   // a picture of a material. The plain color stands in until it arrives
    this.waits.push(new T.TextureLoader().loadAsync(file(n + ".webp")).then((x) => { if (this.gone) return; x.colorSpace = plain ? T.NoColorSpace : T.SRGBColorSpace; x.wrapS = x.wrapT = WOODS[n] ? T.MirroredRepeatWrapping : T.RepeatWrapping; x.anisotropy = 8; put(x); for (const m of [...Object.values(this.m).flat(), ...Object.values(this.woods)]) m.needsUpdate = true; this.loaded?.(); }).catch((e) => console.error(e)));
  }
  /* The finished picture: once nothing is moving, the room is drawn many times. Each time the light comes from another place and the camera shifts by a hair. The average has the soft shadows and clean edges of a photograph */
  film(type) {
    const rt = (samples = 0) => new T.WebGLRenderTarget(4, 4, { type: samples ? T.HalfFloatType : type, samples, depthBuffer: !!samples || undefined }); this.shot = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType }); this.first = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }); this.sum = [rt(), rt()]; this.count = 0;
    const vs = "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }"; this.lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.mix = new T.ShaderMaterial({ uniforms: { a: { value: null }, b: { value: null }, k: { value: 1 } }, vertexShader: vs, fragmentShader: "uniform sampler2D a, b; uniform float k; varying vec2 v; void main() { gl_FragColor = mix(texture2D(a, v), min(texture2D(b, v), vec4(12.)), k); }", depthTest: false, depthWrite: false, toneMapped: false });
    this.show2 = new T.ShaderMaterial({ uniforms: { a: { value: null }, b: { value: null }, k: { value: 0 } }, vertexShader: vs, fragmentShader: "uniform sampler2D a, b; uniform float k; varying vec2 v; void main() { gl_FragColor = vec4(mix(texture2D(a, v).rgb, texture2D(b, v).rgb, k), 1.); vec2 q = v - .5; gl_FragColor.rgb *= 1. - dot(q, q) * .22 * k;\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 170.; }", depthTest: false, depthWrite: false });
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.mix); this.quad.frustumCulled = false;
  }
  pass(m, to) { this.quad.material = m; this.renderer.setRenderTarget(to); this.renderer.render(this.quad, this.lens); this.renderer.setRenderTarget(null); }
  light(i) {   // i < 0 is the quick look while something moves. Otherwise it's one of the many exposures
    const a = this.turn, f = i < 0, frac = (v) => v - Math.floor(v), u = frac(.5 + (i + 1) * .7548776662), v = frac(.5 + (i + 1) * .5698402910), s = frac(.5 + (i + 1) * .6180339887), c = this.center, far = this.reach * 3;
    const aim = (l, az, el) => { l.target.position.copy(c); l.position.set(c.x + Math.sin(az) * Math.cos(el) * far, c.y + Math.sin(el) * far, c.z + Math.cos(az) * Math.cos(el) * far); };
    aim(this.sun, a - this.side + (f ? 0 : (u - .5) * .5), .68 + (f ? 0 : (v - .5) * .4)); this.sun.intensity = 3; this.sky.intensity = f ? 0 : 2.8; this.fill.intensity = f ? 1.05 : .32; if (!f) aim(this.sky, a + (s - .5) * 6.2832, this.above ? Math.asin(.05 + .95 * frac(.5 + (i + 1) * .6493)) : i % 5 < 2 ? 1.05 + .5 * frac(.5 + (i + 1) * .6493) : .06 + .75 * frac(.5 + (i + 1) * .6493));
    this.sky.shadow.autoUpdate = !f;
  }
  refine(ms) {   // adds exposures for a moment. True while there is more to do
    if (!this.sum || this.count >= SAMPLES || this.gone) return false; const r = this.renderer, end = performance.now() + ms, w = r.domElement.width, h = r.domElement.height;
    if (!this.count) { for (const x of [this.shot, this.first, ...this.sum]) x.setSize(w, h); this.light(-1); r.setRenderTarget(this.first); r.render(this.scene, this.cam); r.setRenderTarget(null); }
    do {
      const i = this.count, frac = (v) => v - Math.floor(v); this.light(i); this.cam.setViewOffset(w, h, frac(i * .7548776662) - .5, frac(i * .5698402910) - .5, w, h); const at = this.cam.position.clone(), q = i * 2.39996, A = this.above ? 0 : .55 * Math.sqrt((i + .5) / SAMPLES); this.cam.translateX(Math.cos(q) * A); this.cam.translateY(Math.sin(q) * A); this.cam.lookAt(this.center); r.setRenderTarget(this.shot); r.render(this.scene, this.cam); r.setRenderTarget(null); this.cam.position.copy(at); this.cam.lookAt(this.center); this.cam.clearViewOffset();
      this.mix.uniforms.a.value = this.sum[0].texture; this.mix.uniforms.b.value = this.shot.texture; this.mix.uniforms.k.value = 1 / (i + 1); this.pass(this.mix, this.sum[1]); this.sum.reverse(); this.count++;
    } while (this.count < SAMPLES && performance.now() < end);
    const k = Math.min(1, this.count / 28); this.show2.uniforms.a.value = this.first.texture; this.show2.uniforms.b.value = this.sum[0].texture; this.show2.uniforms.k.value = k * k * (3 - 2 * k); this.pass(this.show2, null); return this.count < SAMPLES;
  }
  size(w, h) { this.renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.renderer.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  wood(k, color) {
    const id = FLAT[k] ? k + (color || "") : k; if (this.woods[id]) return this.woods[id]; const m = this.woods[id] = FLAT[k] ? std(color || FLAT[k], k === "paint" ? .38 : .3) : std(WOODS[k], .46, 0, { uv: [26, 60] }); if (!FLAT[k]) this.photo(k, (x) => { m.map = x; m.bumpMap = x; m.bumpScale = .35; m.color.set("#fff"); }); return m;
  }
  add(g, b, m) { const o = new T.Mesh(b, m); o.castShadow = o.receiveShadow = m !== this.m.sky && m !== this.m.glass; g.add(o); return o; }
  box(g, x, y, z, w, h, d, m, across) {   // corner, then size. Wood grain runs up, or across for drawers. Edges are eased a little, like real ones
    if (w <= 0 || h <= 0 || d <= 0) return; const thin = Math.min(w, h, d), k = m.userData, b = k.sharp || thin < .3 || !m.isMeshStandardMaterial ? new T.BoxGeometry(w, h, d) : new T.RoundedBoxGeometry(w, h, d, 1, Math.min(.09, thin * .25));
    if (k.uv) { const p = b.attributes.position, n = b.attributes.normal, u = b.attributes.uv, ox = k.fixed ? x + w / 2 : rnd() * 400, oy = k.fixed ? y + h / 2 : rnd() * 400, oz = k.fixed ? z + d / 2 : 0; for (let i = 0; i < p.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i)), X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), a = (nx > ny && nx > nz ? Z + oz : X) + ox, c = (ny > nx && ny > nz ? Z + oz : Y) + (ny > nx && ny > nz && k.fixed ? 0 : oy); u.setXY(i, (across ? c : a) / k.uv[0], (across ? a : c) / k.uv[1]); } }
    const o = this.add(g, b, m); o.position.set(x + w / 2, y + h / 2, z + d / 2); return o;
  }
  rod(g, x, y, z, len, rad, m, axis) { const o = this.add(g, new T.CylinderGeometry(rad, rad, len, 14), m); if (axis === "x") o.rotation.z = Math.PI / 2; if (axis === "z") o.rotation.x = Math.PI / 2; o.position.set(x, y, z); return o; }
  melt(g) {   // joins everything of one material into one piece, so phones have far less to draw
    const by = new Map(); for (const o of [...g.children]) { if (!o.isMesh) continue; o.updateMatrix(); const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.clearGroups(); q.applyMatrix4(o.matrix); for (const a of Object.keys(q.attributes)) if (!["position", "normal", "uv"].includes(a)) q.deleteAttribute(a); if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(q); o.geometry.dispose(); g.remove(o); }
    for (const [m, list] of by) { this.add(g, list.length > 1 ? T.mergeGeometries(list) : list[0], m); if (list.length > 1) for (const q of list) q.dispose(); }
  }
  pull(g, x, y, z, up, len = 6) { for (const s of [-1, 1]) this.rod(g, x + (up ? 0 : s * len * .36), y + (up ? s * len * .36 : 0), z + .5, 1.1, .17, this.m.brass, "z"); this.rod(g, x, y, z + 1.15, len, .22, this.m.brass, up ? "y" : "x"); }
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
      const cx = x + c.w / 2, t = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0, 36, 3], [0, 47, 3], [0, 50.5, 5], [0, 50.5, 8.5], [0, 47, 10]].map(([a1, b, e]) => new T.Vector3(cx + a1, b, e))), 40, .5, 14), this.m.chrome); t.castShadow = true; low.add(t); this.rod(low, cx, 36.4, 3, .8, 1, this.m.chrome); this.rod(low, cx + 1.7, 38.6, 3, 2.6, .28, this.m.chrome, "x");
      this.face(low, x, 28, d, c.w, 6.5, true); this.doors(low, x, 4, d, c.w, 24); return;
    }
    this.box(low, x, 4, 0, c.w, 30.5, d, m); this.counter(low, x, c.w);
    if (c.key === "drawers") this.drawers(low, x, 4, d, c.w, [12, 12, 6.5]); else { const n = c.w <= 24 ? 1 : 2; for (let i = 0; i < n; i++) this.drawers(low, x + i * c.w / n, 28, d, c.w / n, [6.5]); this.doors(low, x, 4, d, c.w, 24); }
  }
  item(low, high, o, x, H) {
    const m = this.m, w = o.w;
    if (o.k === "fridge") { const h = w / 2; this.box(low, x + .3, 1, 0, w - .6, 69, 27, m.shadow); for (const s of [0, 1]) { this.box(low, x + .3 + s * h, 26, 27.1, h - .45, 44, 2.2, m.steel); this.rod(low, x + h + (s ? 1.9 : -1.9), 47, 31.2, 26, .45, m.steel); for (const y of [36, 58]) this.rod(low, x + h + (s ? 1.9 : -1.9), y, 30.2, 2, .3, m.steel, "z"); } this.box(low, x + .3, 1.6, 27.1, w - .6, 23.9, 2.2, m.steel); this.rod(low, x + h, 21.5, 31.2, w - 10, .45, m.steel, "x"); for (const s of [-1, 1]) this.rod(low, x + h + s * (w / 2 - 8), 21.5, 30.2, 2, .3, m.steel, "z"); }
    if (o.k === "stove") {
      this.box(low, x + .1, 3, 0, w - .2, 32.6, 25, m.steel); this.box(low, x + 1, 0, 0, w - 2, 3, 22, m.dark); this.box(low, x + .1, 35.6, .5, w - .2, .8, 25, m.steel); this.box(low, x + .3, 9.4, 25, w - .6, 19.6, 1.6, m.steel); this.box(low, x + 4, 12.5, 26.4, w - 8, 11, .32, m.dark); this.rod(low, x + w / 2, 27, 29, w - 4, .45, m.steel, "x"); for (const s of [-1, 1]) this.rod(low, x + w / 2 + s * (w / 2 - 4), 27, 27.8, 2.4, .32, m.steel, "z"); this.box(low, x + .3, 3.4, 25, w - .6, 5.6, 1.4, m.steel);
      for (const i of [.26, .74]) for (const j of [7.5, 18.5]) { this.rod(low, x + w * i, 36.7, j, .5, 2.1, m.iron); this.rod(low, x + w * i, 37, j, .4, 1.3, m.dark); }
      for (const s of [0, 1]) { const a = x + 1.2 + s * (w / 2 - .6), n = w / 2 - 1.8; for (const z of [2.6, 12.6, 22.8]) this.box(low, a, 37.3, z, n, .5, .5, m.iron); for (const q of [0, .5, 1]) this.box(low, a + q * (n - .5), 37.3, 2.6, .5, .5, 20.6, m.iron); for (const q of [0, 1]) for (const z of [2.6, 22.7]) this.box(low, a + q * (n - .5), 36.4, z, .5, .9, .5, m.iron); }
      for (let i = 0; i < 5; i++) { const c = x + w * (i + .7) / 5.4; this.rod(low, c, 32.4, 25.7, 1.3, 1, m.steel, "z"); this.box(low, c - .12, 32.4, 26.3, .24, .9, .16, m.dark); }
      this.box(high, x, 60, 0, w, 2.4, 19, m.steel); this.box(high, x + 2, 59.8, 2, w - 4, .3, 15, m.dark); this.box(high, x + w / 2 - 5.5, 62.4, 0, 11, H - 62.4, 10, m.steel);
    }
    if (o.k === "dish") { this.box(low, x, 0, 0, w, 4, 20, m.kick); this.box(low, x + .15, 4.2, 0, w - .3, 30, 24.6, m.steel); this.rod(low, x + w / 2, 30.6, 26.6, w - 5, .42, m.steel, "x"); for (const s of [-1, 1]) this.rod(low, x + w / 2 + s * (w / 2 - 5), 30.6, 25.6, 2, .3, m.steel, "z"); this.counter(low, x, w); }
    if (o.k === "window") { const t = Math.min(H - 10, 80), h = t - 42; this.box(high, x - 2, 40, 0, w + 4, h + 4, 1, m.white); this.box(high, x + 1, 43, 1, w - 2, h - 2, .2, m.sky); this.box(high, x + w / 2 - .5, 43, 1, 1, h - 2, .7, m.white); this.box(high, x + 1, 42 + h / 2 - .5, 1, w - 2, 1.4, .7, m.white); this.box(high, x - 3, 39, 0, w + 6, 1.2, 2.4, m.white); }
    if (o.k === "door") { this.box(high, x - 3, 0, 0, 3, 83, 1, m.white); this.box(high, x + w, 0, 0, 3, 83, 1, m.white); this.box(high, x - 3, 80, 0, w + 6, 3, 1, m.white); this.box(high, x, 0, 0, w, 80, .5, m.white); for (const [a, b] of [[8, 28], [42, 32]]) this.box(high, x + 5, a, .5, w - 10, b, .25, m.wall); this.box(high, x + w - 4, 37, .5, 1.6, 1.6, 2, m.brass); }
  }
  round(g, x, y, z, rad, h, m, flat = 1) { const c = this.add(g, new T.CylinderGeometry(rad, rad * .92, h, 40), m); c.scale.z = flat; c.position.set(x, y + h / 2, z); return c; }
  turned(g, x, y, z, prof, m) { const o = this.add(g, new T.LatheGeometry(prof.map(([r, h]) => new T.Vector2(r, h)), 36), m); o.position.set(x, y, z); return o; }
  bowl(g, x, y, z) { this.turned(g, x, y, z, [[0, 0], [2.4, 0], [2.6, .4], [5.6, 3], [6.2, 4], [6, 4], [5.3, 3.1], [2.4, .7], [0, .6]], this.m.china); for (const [a, b, c] of [[-2.2, 3, .6], [1.8, 3, 1.6], [.6, 3.1, -2.2], [0, 5, .2]]) { const o = this.add(g, new T.SphereGeometry(1.75, 20, 16), this.m.fruit); o.scale.x = 1.12; o.position.set(x + a, y + b, z + c); } }
  vase(g, x, y, z) { this.turned(g, x, y, z, [[0, 0], [1.9, 0], [2.7, 2.2], [2.5, 4.6], [1.3, 6.6], [1.25, 8], [1.5, 8.4], [1.2, 8.4], [1, 6.8]], this.m.china); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 2.5 + (i % 3) * 1.7, h = 12 + (i % 4) * 2.4, P = [[0, 7, 0], [Math.cos(a) * r * .35, h * .72, Math.sin(a) * r * .35], [Math.cos(a) * r, h + 2, Math.sin(a) * r]].map((q) => [x + q[0], y + q[1], z + q[2]]); this.pipe(g, P, .09, this.m.leaf); for (let j = 0; j < 5; j++) { const f = .45 + j * .13, o = this.add(g, new T.SphereGeometry(.95, 10, 8), this.m.leaf), q = new T.CatmullRomCurve3(P.map((k) => new T.Vector3(...k))).getPoint(Math.min(1, f)); o.scale.set(1, .22, .55); o.rotation.set(a + j, a * 1.7 + j * 2.1, .5); o.position.copy(q); o.position.x += Math.cos(j * 2.4) * .8; o.position.z += Math.sin(j * 2.4) * .8; } } }
  boards(g, x, y) { for (const [a, w, h, z, m] of [[0, 10, 15, 1.6, this.m.board], [5.5, 8, 11, 2.8, this.m.book[1]]]) { const o = this.box(g, x + a, y, z, w, h, .8, m); o.rotation.x = -.13; } }
  pipe(g, pts, rad, m) { const c = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(...q))), 24, rad, 12), m); c.castShadow = c.receiveShadow = true; g.add(c); }
  shell(g, x, y, w, h, d, n) {   // an open box with n spaces. Returns the floor height of each
    const t = .75, m = this.now, e = (h - t) / n, out = []; this.box(g, x, y, 0, t, h, d, m); this.box(g, x + w - t, y, 0, t, h, d, m); this.box(g, x + t, y, 0, w - 2 * t, h, .4, this.inner);
    for (let i = 0; i <= n; i++) { this.box(g, x + t, y + i * e, .4, w - 2 * t, t, d - (i && i < n ? .8 : .4), m, true); if (i < n) out.push([y + i * e + t, e - t]); } return out;
  }
  books(g, x, w, [y, h], d) { let a = x + 1.2; const end = x + w * (.45 + rnd() * .4); while (a < end - 1.6) { const t = .9 + rnd() * .9, tall = Math.min(h - 1.2, 7.5 + rnd() * 3); if (tall < 4) return; this.box(g, a, y, 1, t, tall, Math.min(d - 2, 6.5), this.m.book[Math.floor(rnd() * 6)]); a += t + .05; } if (x + w - a > 8 && h > 9 && rnd() < .4) this.turned(g, x + w - 5, y, d / 2, [[0, 0], [1.4, 0], [2.3, 1.8], [2.1, 4], [1, 5.6], [1.2, 6.8], [1, 6.8], [.8, 5.6]], this.m.china); else if (x + w - a > 8 && h > 8 && rnd() < .4) this.round(g, x + w - 4.5, y, d / 2, 2, Math.min(6.5, h - 2), this.m.china); }
  folded(g, x, w, [y, h], d) { const n = Math.max(1, Math.floor((w - 3) / 12)), e = (w - 3) / n; for (let i = 0; i < n; i++) { const k = Math.min(4, Math.floor((h - 2) / 1.8)); for (let j = 0; j < k - (i % 2); j++) this.box(g, x + 1.5 + i * e + .5, y + j * 1.75, 2, e - 1.4, 1.65, d - 4, this.m.cloth[(i * 2 + j + Math.round(y)) % 5]); } }
  hangers(g, x, w, up, drop, d) { this.box(g, x + .75, up - .5, d / 2 - .5, w - 1.5, 1, 1, this.m.steel); for (let a = x + 3; a < x + w - 3.4; a += 2.7) { const k = Math.floor(rnd() * 5), h = drop * (.68 + rnd() * .32); this.box(g, a, up - 3 - h, d / 2 - 7.5, 1.5, h, 15, this.m.cloth[k]); this.box(g, a + .6, up - 3, d / 2 - .2, .3, 3, .4, this.m.steel); } }
  bath(low, high, x, w, float, sinks, window) {
    const m = this.now, d = 20.25, lo = float ? 14 : 4, top = 33; if (!float) this.box(low, x, 0, 0, w, 4, d - 3, this.m.kick); const cut = sinks.map((k) => [x + w * k - 8, x + w * k + 8]);
    this.box(low, x, lo, 0, w, top - 7 - lo, d, m); this.box(low, x, top - 7, d - 1, w, 7, 1, m); this.box(low, x, top - 7, 0, .75, 7, d, m); this.box(low, x + w - .75, top - 7, 0, .75, 7, d, m); this.box(low, x + .02, lo + .02, d - .1, w - .04, top - lo - .04, .13, this.m.gap);
    let a = x - .5; for (const [b, c] of [...cut, [x + w + .5, 0]]) { this.box(low, a, top, 0, b - a, 1.5, 22, this.m.top); if (c) { this.box(low, b, top, 0, 16, 1.5, 5, this.m.top); this.box(low, b, top, 16.5, 16, 1.5, 5.5, this.m.top); this.box(low, b, top - 5, 5, 16, .4, 11.5, this.m.china); for (const q of [[b - .3, .3, 5, 11.5], [c, .3, 5, 11.5], [b, 16, 4.7, .3], [b, 16, 16.5, .3]]) this.box(low, q[0], top - 5, q[2], q[1], 6.4, q[3], this.m.china); const cx = b + 8; this.pipe(low, [[cx, 34.5, 3], [cx, 41, 3], [cx, 43, 4.6], [cx, 42.6, 7.4], [cx, 41.4, 8]], .45, this.m.chrome); a = c; } }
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
  sign(p) { return JSON.stringify([p.type, p.shape, p.len, p.ceil, p.tall, p.island, p.mat, p.color, p.style, p.float, p.items.map((o) => [o.k, o.w, o.wall])]); }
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
    const P = window.Planner, room = this.room = new T.Group(), { D, walls } = P.room(p), L = p.len.back, H = p.ceil, top = P.room(p).top, bath = p.type === "bathroom"; rnd.reset(); this.now = this.inner = this.wood(p.mat || "paint", p.color);
    this.style = p.style || "shaker"; this.walls = []; this.parts = []; this.made = this.sign(p); this.plan = p;
    this.house(room, L, D, H, bath ? this.m.tilefloor : this.m.floor); const cabs = p.type === "kitchen" ? P.cabinets(p) : [];
    const LOW = ["base", "drawers", "sink", "stove", "dish"], tiled = (o) => { if (!LOW.includes(o.k)) return false; let a = o.s, b = o.s + o.w; for (let i = 0; i < 12; i++) for (const q of p.items) if (q.wall === o.wall && LOW.includes(q.k) && q.s <= b + .5 && q.s + q.w >= a - .5) { a = Math.min(a, q.s); b = Math.max(b, q.s + q.w); } return b - a >= 72; };   // tile goes behind a real run of counter, not one lonely cabinet
    for (const w of walls) {
      const len = p.len[w], flip = w === "left" || w === "front", low = new T.Group(), high = new T.Group();
      for (const g of [low, high]) { if (w === "right") { g.rotation.y = -Math.PI / 2; g.position.set(L, 0, 0); } if (w === "left") { g.rotation.y = Math.PI / 2; g.position.set(0, 0, len); } if (w === "front") { g.rotation.y = Math.PI; g.position.set(len, 0, D); } room.add(g); }
      const X = (o) => (flip ? len - o.s - o.w : o.s); this.box(high, w === "back" ? -5 : 0, 0, -5, len + (w === "back" ? 10 : 0), H, 5, this.m.wall); { let a = 0; for (const q of [...p.items.filter((o) => o.wall === w && o.k === "door").sort((x, y) => X(x) - X(y)), null]) { const b = q ? X(q) - 3 : len; this.box(high, a, 0, 0, b - a, 5, .6, this.m.white); if (q) a = X(q) + q.w + 3; } }
      let dressed = p.type !== "kitchen"; p.items.forEach((o, n) => {
        if (o.wall !== w) return; const a = new T.Group(), b = new T.Group(), x = X(o); a.userData.n = b.userData.n = n; low.add(a); high.add(b); this.parts[n] = { groups: [a, b], x, X };
        for (const c of cabs) if (c.i === n) this.cabinet(a, b, c, x); this.item(a, b, o, x, H); this.piece(a, b, o, x, H, top, p);
        if (tiled(o)) this.box(b, x, 36, 0, o.w, o.k === "stove" ? 24 : 18, .25, this.m.tile);
        if (!dressed && (o.k === "base" || o.k === "drawers") && o.w >= 22) { dressed = true; if (w === "back") this.boards(a, x + o.w / 2 - 7, 36); else this.vase(a, x + o.w / 2, 36, 9); }
        this.melt(a); this.melt(b);
      });
      this.melt(low); this.melt(high);
      const n = { back: [0, 1], left: [1, 0], right: [-1, 0], front: [0, -1] }[w], at = { back: [0, 0], left: [0, 0], right: [L, 0], front: [0, D] }[w]; this.walls.push({ w, len, high, n, at });
    }
    if (p.island) {
      const [x, y] = P.islandAt(p), g = new T.Group(), w = p.island, m = this.now, closet = p.type === "closet", d = closet ? 30 : 36, n = Math.max(1, Math.round(w / 26)); g.position.set(x, 0, y); g.userData.n = -2; this.parts[-2] = { groups: [g] };
      this.box(g, 1, 0, 3, w - 2, 4, d - 6, this.m.kick); this.box(g, 0, 4, .75, w, 30.5, d - 1.5, m); this.box(g, .02, 4.02, d - .85, w - .04, 30.4, .13, this.m.gap); this.box(g, -1.2, 34.5, -1.2, w + 2.4, 1.6, d + 2.4, this.m.top);
      for (let i = 0; i < n; i++) if (closet) this.drawers(g, i * w / n, 4, d - .75, w / n, [12, 10.5, 8]); else { this.drawers(g, i * w / n, 28, d - .75, w / n, [6.5]); this.doors(g, i * w / n, 4, d - .75, w / n, 24); } if (!closet) this.bowl(g, w / 2, 36.1, d / 2); this.melt(g); room.add(g);
    }
    this.scene.add(room); this.box3 = [L, H, D]; this.center = new T.Vector3(L / 2, H * .42, D / 2); this.reach = Math.hypot(L, D, H) / 2;
    for (const l of [this.sun, this.sky]) { const s = l.shadow.camera, q = this.reach * 1.12; s.left = s.bottom = -q; s.right = s.top = q; s.near = this.reach * 1.5; s.far = this.reach * 4.6; s.updateProjectionMatrix(); }
    this.shape = p.shape; const now = p.type + p.shape; if (now !== this.last) { this.last = now; this.reset(); }
  }
  house(g, L, D, H, floor) {   // the rest of the home around the plan: floor, ceiling, and far walls with windows. Each shows only from the inside
    const M = 150, w = L + 2 * M, d = D + 2 * M, m = this.m, flat = (b, mat) => { const o = this.add(g, b, mat); o.castShadow = false; return o; };
    for (const up of [0, 1]) { const b = new T.PlaneGeometry(w, d), p = b.attributes.position, u = b.attributes.uv, mat = up ? m.ceiling : floor; b.rotateX(up ? Math.PI / 2 : -Math.PI / 2); b.translate(L / 2, up * H, D / 2); for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / mat.userData.uv[0], -p.getZ(i) / mat.userData.uv[1]); flat(b, mat).receiveShadow = !up; }
    for (const [x, z, turn, len] of [[L / 2, -M, 0, w], [L / 2, D + M, Math.PI, w], [-M, D / 2, Math.PI / 2, d], [L + M, D / 2, -Math.PI / 2, d]]) {
      const q = new T.Group(); q.position.set(x, 0, z); q.rotation.y = turn; const face = (a, b0, cw, ch, off, mat) => { const b = new T.PlaneGeometry(cw, ch); b.translate(a, b0 + ch / 2, off); const o = this.add(q, b, mat); o.castShadow = o.receiveShadow = false; };
      face(0, 0, len, H, 0, m.beyond); face(0, 0, len, 5.5, .6, m.white); const n = Math.max(2, Math.round(len / 120)), top = Math.min(H - 12, 84);
      for (let i = 0; i < n; i++) { const a = (i + .5) * len / n - len / 2; face(a, 22, 50, top - 18, .7, m.white); face(a, 26, 42, top - 26, .9, m.sky); face(a, 26 + (top - 26) * .5 - .8, 42, 1.6, 1.2, m.white); face(a, 26, 1.2, top - 26, 1.1, m.white); } this.melt(q); g.add(q);
    }
  }
  get side() { return this.shape === "one" ? 1 : this.shape === "L" ? .32 : .5; }   // the main light comes from over this shoulder
  reset() { this.above = false; const closet = this.last?.startsWith("closet") && { U: [-.72, .46], two: [-.95, .5] }[this.shape]; if (closet) { [this.turn, this.tilt] = closet; this.zoom = 1; return; }   // look past one side, so what hangs on the other shows
    this.turn = { one: .38, L: -.5, U: .1, two: -1.5 }[this.shape] ?? 0; this.tilt = { two: .42, U: .3 }[this.shape] ?? .13; this.zoom = 1; }
  draw() {
    if (this.above && this.tilt < .5) this.above = false;
    for (let i = 0; i < 3; i++) { this.place(); if (this.above) break; const y = this.cam.position.y, hi = this.box3[1] - 16; if (y <= hi + .5) break; this.tilt = Math.max(.02, Math.asin(Math.min(1, Math.max(0, (hi - this.center.y) / this.cam.position.distanceTo(this.center))))); }   // stays under the ceiling, like a person with a camera. From above is its own button
    for (const w of this.walls) w.high.visible = (this.cam.position.x - w.at[0]) * w.n[0] + (this.cam.position.z - w.at[1]) * w.n[1] > 0;   // a wall between you and the room is left out
    this.count = 0; this.light(-1); this.renderer.render(this.scene, this.cam);
  }
  place() {
    const c = this.center, a = this.turn, t = this.tilt, to = new T.Vector3(Math.sin(a) * Math.cos(t), Math.sin(t), Math.cos(a) * Math.cos(t)), right = new T.Vector3(Math.cos(a), 0, -Math.sin(a)), up = new T.Vector3().crossVectors(to, right), ty = Math.tan(this.cam.fov * Math.PI / 360), tx = ty * this.cam.aspect; let far = 0;
    for (const x of [-5, this.box3[0] + 5]) for (const y of [0, this.box3[1]]) for (const z of [-5, this.box3[2]]) { const v = new T.Vector3(x, y, z).sub(c); far = Math.max(far, Math.abs(v.dot(right)) / tx + v.dot(to), Math.abs(v.dot(up)) / ty + v.dot(to)); }   // back up just far enough to see the whole room
    this.cam.position.copy(c).addScaledVector(to, far * (this.above ? 1.14 : .94) * this.zoom); this.cam.lookAt(c);
  }
  dispose() { if (this.gone) return; this.gone = true; this.renderer.dispose(); this.renderer.forceContextLoss?.(); }
}

export function viewer(el, plan, hooks) {   // turns with a drag, zooms with two fingers or the buttons. With hooks, a tap picks a piece and a drag moves the picked one
  const k = new Kitchen(600, 400), cv = k.renderer.domElement; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "Your plan in 3D"); cv.tabIndex = 0;
  el.innerHTML = `<div class="v3-bar"><button type="button" data-v="in" aria-label="Closer">+</button><button type="button" data-v="out" aria-label="Farther">-</button><button type="button" data-v="above">From above</button><button type="button" data-v="reset">Reset</button></div>`; el.prepend(cv);
  let queued = 0; const ask = () => { queued ||= requestAnimationFrame(() => { queued = 0; if (!el.isConnected || k.gone) return end(); k.draw(); rest(); }); };
  let idle = 0; const rest = () => { cancelAnimationFrame(idle); clearTimeout(rest.t); rest.t = setTimeout(() => { const step = () => { if (!el.isConnected || k.gone) return end(); if (document.hidden) { rest.t = setTimeout(step, 500); return; } if (seen && k.refine(12)) idle = requestAnimationFrame(step); }; step(); }, 140); };   // when nothing has moved for a moment, the finished picture develops
  let seen = true; const watch = new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) rest(); }); watch.observe(el); k.loaded = () => ask();
  const fit = () => { const w = el.clientWidth; if (w) { k.size(w, Math.round(w * (w < 560 ? .86 : w < 800 ? .72 : .56))); ask(); } }, eye = new ResizeObserver(() => (el.isConnected ? fit() : end())), end = () => { eye.disconnect(); watch.disconnect(); clearTimeout(rest.t); k.dispose(); };
  const zoom = (f) => { k.zoom = Math.min(1.5, Math.max(.35, k.zoom * f)); ask(); }, tilt = (v) => { k.tilt = Math.min(1.45, Math.max(.05, v)); };
  const on = new Map(); let gap = 0, drag = null, from = null, went = 0;
  cv.addEventListener("pointerdown", (e) => {
    if (e.button) return; on.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch {} gap = 0; went = 0; if (!hooks || on.size > 1) { drag = null; from = null; return; }
    from = k.hit(e); if (from.n >= 0 && from.n === k.picked) { const o = hooks.size(from.n), off = k.out(o.wall, from.point), a = k.along(e, o.wall, off); if (a) drag = { n: from.n, off, wall: o.wall, grip: a.s - o.s }; }
  });
  cv.addEventListener("pointermove", (e) => {
    const a = on.get(e.pointerId); if (!a) { if (hooks && e.pointerType === "mouse") cv.style.cursor = k.hit(e).n !== -1 ? "pointer" : ""; return; } const dx = e.clientX - a[0], dy = e.clientY - a[1]; on.set(e.pointerId, [e.clientX, e.clientY]); went += Math.abs(dx) + Math.abs(dy);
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
  el.querySelector(".v3-bar").onclick = (e) => { const a = e.target.dataset.v; if (a === "in") zoom(.86); if (a === "out") zoom(1.16); if (a === "above") { k.above = true; k.turn = 0; k.tilt = 1.45; k.zoom = 1; ask(); } if (a === "reset") { k.reset(); ask(); } };
  k.show(plan); fit(); eye.observe(el); let next = null; const update = (p, n = -1) => { const first = !next; next = [p, n]; if (first) requestAnimationFrame(() => { const [q, m] = next; next = null; if (k.gone) return; k.follow(q); k.draw(); k.mark(m); k.draw(); rest(); }); };   // at most once per frame
  return { update, kitchen: k };
}
export async function still(plan, w = 1300, h = 800, ms = 5000) {   // one finished picture, for the email
  const k = new Kitchen(w, h); k.renderer.setPixelRatio(1); k.renderer.setSize(w, h, false); k.show(plan); await Promise.all(k.waits); k.draw(); const end = performance.now() + ms; while (performance.now() < end && k.refine(60)) await new Promise((ok) => setTimeout(ok)); const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(k.renderer.domElement, 0, 0); k.dispose(); return c;
}
