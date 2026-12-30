/* Kitchen planner (#quote-plan): an optional step before the kitchen quote form. The customer sketches the room, and the plan goes out with the request.
   No prices show here. The email also carries a link that loads the same plan into the shop's estimator. Sizes are in inches. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const SHAPES = { one: ["One wall", ["back"]], L: ["L shape", ["back", "right"]], U: ["U shape", ["left", "back", "right"]], two: ["Two walls", ["back", "front"]] };
  const WALLS = { back: "Back wall", left: "Left wall", right: "Right wall", front: "Opposite wall" };
  const KINDS = { sink: ["Sink", 36], stove: ["Stove", 30], fridge: ["Fridge", 36], dish: ["Dishwasher", 24], pantry: ["Pantry", 30], window: ["Window", 36], door: ["Door or opening", 36] };
  const MAX = { window: 3, door: 3, pantry: 2 }, SHORT = { dish: "DW", door: "Door" };
  const WOODS = [["paint", "Painted"], ["maple", "Maple"], ["redoak", "Red oak"], ["cherry", "Cherry"], ["whiteoak", "White oak"], ["walnut", "Walnut"], ["laminate", "Laminate"], ["", "Not sure yet"]];
  const STYLES = [["shaker", "Shaker"], ["slab", "Slab"], ["raised", "Raised panel"], ["inset", "Inset"], ["", "Not sure yet"]];
  const LEN = { one: { back: 168 }, L: { back: 144, right: 120 }, U: { left: 120, back: 156, right: 120 }, two: { back: 144, front: 144 } };
  const ISLANDS = [[0, "None"], [48, "Small, 4 ft"], [72, "Medium, 6 ft"], [96, "Large, 8 ft"]], CEIL = [[96, "8 ft"], [108, "9 ft"], [120, "10 ft or more"], [0, "Not sure"]];
  const ft = (n) => { n = Math.round(n); const f = Math.floor(n / 12), i = n % 12; return f ? `${f} ft${i ? ` ${i} in` : ""}` : `${i} in`; };
  const walls = (p) => SHAPES[p.shape][1], has = (p, w) => walls(p).includes(w);

  /* ---------- where things may go ---------- */
  const range = (p, w) => (w === "back" ? [has(p, "left") ? 24 : 0, p.len.back - (has(p, "right") ? 24 : 0)] : [w === "front" ? 0 : 24, p.len[w]]);   // corners belong to the cabinets
  const clash = (a, b) => (a === "window" || b === "window" ? a === b || [a, b].some((k) => k === "door" || k === "fridge" || k === "pantry") : true);
  function spot(p, it, w, want) {   // the closest free place on a wall, or null
    const [lo, hi] = range(p, w), others = p.items.filter((o) => o !== it && o.wall === w && clash(it.k, o.k)), ok = (s) => s >= lo - .01 && s + it.w <= hi + .01 && others.every((o) => s + it.w <= o.s + .01 || s >= o.s + o.w - .01);
    return [Math.min(hi - it.w, Math.max(lo, want)), ...others.flatMap((o) => [o.s - it.w, o.s + o.w])].map(Math.round).filter(ok).sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0] ?? null;
  }
  function place(p, it, w, want) { for (const x of [w, ...walls(p).filter((v) => v !== w)]) { if (!has(p, x)) continue; const s = spot(p, it, x, x === w ? want : p.len[x] / 2); if (s !== null) { it.wall = x; it.s = s; if (!p.items.includes(it)) p.items.push(it); return true; } } return false; }
  const add = (p, k, w, mid) => place(p, { k, w: KINDS[k][1] }, w, mid - KINDS[k][1] / 2);
  function starter(shape) {
    const p = { shape, len: { ...LEN[shape] }, ceil: 96, items: [], island: 0, mat: "paint", style: "shaker", uppers: true }, b = p.len.back;
    const sinkAt = shape === "one" ? b * .42 : b / 2; add(p, "window", "back", sinkAt); add(p, "sink", "back", sinkAt); add(p, "dish", "back", sinkAt + 30);
    if (shape === "one") { add(p, "fridge", "back", 18); add(p, "stove", "back", b - 27); } else if (shape === "two") { add(p, "stove", "front", 60); add(p, "fridge", "front", 126); } else { add(p, "stove", "right", 69); add(p, "fridge", shape === "U" ? "left" : "right", p.len.right - 18); }
    return p;
  }
  function settle(p) {   // after the walls change, everything finds its nearest place again. Returns what no longer fits
    const old = p.items, lost = []; p.items = []; for (const it of old) if (!place(p, it, has(p, it.wall) ? it.wall : "back", it.s)) lost.push(KINDS[it.k][0]); return lost;
  }

  /* ---------- the cabinets that fill what is left ---------- */
  function gaps(p, w, from, block) {
    const cuts = p.items.filter((o) => o.wall === w && block(o)).sort((a, b) => a.s - b.s), out = []; let s = from;
    for (const c of [...cuts, { s: p.len[w], w: 0 }]) { if (c.s - s >= 9) out.push([s, c.s - s]); s = Math.max(s, c.s + c.w); } return out;
  }
  const upperH = (p) => (p.ceil >= 120 ? 48 : p.ceil === 108 ? 42 : 36);
  function cabinets(p) {
    const out = [], run = (key, w, g, h, d) => { for (const [s, len] of g) { const n = Math.ceil((len - .5) / 36), e = Math.floor(len / n * 2) / 2; for (let i = 0; i < n; i++) out.push({ key, wall: w, s: s + i * len / n, w: e, h, d }); } };
    for (const w of walls(p)) {
      const side = w === "left" || w === "right"; run("base", w, gaps(p, w, side ? 24 : 0, (o) => o.k !== "window"), 34.5, 24);
      for (const o of p.items) if (o.wall === w) { if (o.k === "sink") out.push({ key: "sink", wall: w, s: o.s, w: o.w, h: 34.5, d: 24 }); if (o.k === "pantry") out.push({ key: "pantry", wall: w, s: o.s, w: o.w, h: Math.min(96, (p.ceil || 96) - 6), d: 24 }); }
      if (p.uppers) run("upper", w, gaps(p, w, side ? 13 : 0, (o) => ["window", "door", "fridge", "pantry", "stove"].includes(o.k)), upperH(p), 13);
    }
    const st = p.items.find((o) => o.k === "stove"), near = st && out.filter((c) => c.key === "base" && c.wall === st.wall && (Math.abs(c.s + c.w - st.s) < 2 || Math.abs(c.s - st.s - st.w) < 2)).sort((a, b) => b.w - a.w)[0]; if (near) near.key = "drawers";   // pots and pans beside the stove
    if (p.island) out.push({ key: "island", wall: "", s: 0, w: p.island, h: 34.5, d: 36 });
    return out;
  }

  /* ---------- drawings ---------- */
  const INK = "#14203a", SOFT = "#5a6478", LINE = "#8791a5";
  const R = (x, y, w, h, fill, more = "") => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(0, w).toFixed(1)}" height="${Math.max(0, h).toFixed(1)}" fill="${fill}" stroke="${INK}" stroke-width=".7" ${more}/>`;
  const T = (x, y, t, fs, more = "") => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${fs.toFixed(1)}" fill="${INK}" text-anchor="middle" dominant-baseline="central" ${more}>${esc(t)}</text>`;
  const wood = (p) => Catalog.COLORS[p.mat || "paint"];
  const depth = (p) => Math.max(has(p, "left") ? p.len.left : 0, has(p, "right") ? p.len.right : 0, p.shape === "two" ? 24 + 48 + 24 + (p.island ? 72 : 0) : 0, p.island ? 24 + 40 + 36 + 36 : 84);
  function frame(p) { const W = Math.max(p.len.back, p.len.front || 0), D = depth(p), m = 26, fs = Math.max(W, D) * .036 + 1.6; return { W, D, m, fs, vb: [-m, -m, W + 2 * m, D + 2 * m] }; }
  const islandAt = (p) => { const { D } = frame(p); return [(p.len.back - (has(p, "right") && !has(p, "left") ? 24 : 0)) / 2 - p.island / 2, p.shape === "two" ? D / 2 - 18 : 24 + Math.min(42, Math.max(30, (D - 60) / 2))]; };
  const seat = (p, w, s, len, d) => { const { D } = frame(p); return w === "back" ? [s, 0, len, d] : w === "front" ? [s, D - d, len, d] : w === "left" ? [0, s, d, len] : [p.len.back - d, s, d, len]; };
  function planView(p, sel = -1, live = false) {
    const { W, D, m, fs, vb } = frame(p), c = wood(p), cab = cabinets(p), out = [], wall = (a) => out.push(`<rect x="${a[0]}" y="${a[1]}" width="${a[2]}" height="${a[3]}" fill="#3b465c"/>`), t = 5;
    out.push(`<rect x="0" y="0" width="${W}" height="${D}" fill="#f4f1ea"/>`);
    if (has(p, "back")) wall([-t, -t, p.len.back + 2 * t, t]); if (has(p, "left")) wall([-t, -t, t, p.len.left + t]); if (has(p, "right")) wall([p.len.back, -t, t, p.len.right + t]); if (has(p, "front")) wall([-t, D, p.len.front + 2 * t, t]);
    for (const q of cab.filter((x) => x.h < 40 && x.wall && x.d === 24)) out.push(R(...seat(p, q.wall, q.s, q.w, 24), c));
    for (const q of cab.filter((x) => x.key === "upper")) { const a = seat(p, q.wall, q.s, q.w, 13); out.push(`<rect x="${a[0]}" y="${a[1]}" width="${a[2]}" height="${a[3]}" fill="none" stroke="${LINE}" stroke-width=".8" stroke-dasharray="3 2.4"/>`); }
    if (p.island) { const [x, y] = islandAt(p); out.push(R(x, y, p.island, 36, c), T(x + p.island / 2, y + 18, "Island", fs, p.mat === "walnut" || p.mat === "cherry" ? 'style="fill:#fff"' : "")); }
    p.items.forEach((o, n) => {
      const win = o.k === "window", door = o.k === "door", a = win || door ? (() => { const b = seat(p, o.wall, o.s, o.w, 6), k = 5.5; return o.wall === "back" ? [b[0], -k, b[2], k + 1] : o.wall === "left" ? [-k, b[1], k + 1, b[3]] : o.wall === "right" ? [p.len.back - 1, b[1], k + 1, b[3]] : [b[0], D - 1, b[2], k + 1]; })() : seat(p, o.wall, o.s, o.w, o.k === "fridge" ? 28 : 25);
      const cx = a[0] + a[2] / 2, cy = a[1] + a[3] / 2, on = n === sel, side = o.wall === "left" || o.wall === "right"; let g = "";
      const fill = { window: "#a9d3ea", door: "#f4f1ea", pantry: c, fridge: "#d5dae0", sink: "#fff", stove: "#4a5160", dish: "#e8ebef" }[o.k]; g += R(...a, fill, on ? 'style="stroke:#d08a2e;stroke-width:2.6"' : "");
      if (o.k === "sink") g += side ? R(a[0] + 5, cy - 11, 14, 22, "#c5ccd4", 'rx="3"') : R(cx - 11, a[1] + 5, 22, 14, "#c5ccd4", 'rx="3"');
      if (o.k === "stove") for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g += `<circle cx="${cx + i * 6.4}" cy="${cy + j * 5.6}" r="3.6" fill="none" stroke="#fff" stroke-width="1"/>`;
      const inX = o.wall === "left" ? 1 : o.wall === "right" ? -1 : 0, inY = o.wall === "back" ? 1 : o.wall === "front" ? -1 : 0, name = SHORT[o.k] || KINDS[o.k][0];
      if (win || door) g += win ? "" : side ? `<path d="M${cx} ${a[1]}h${inX * o.w}A${o.w} ${o.w} 0 0 ${inX > 0 ? 1 : 0} ${cx} ${a[1] + o.w}" fill="none" stroke="${LINE}" stroke-width=".9"/>` : `<path d="M${a[0]} ${cy}v${inY * o.w}A${o.w} ${o.w} 0 0 ${inY > 0 ? 0 : 1} ${a[0] + o.w} ${cy}" fill="none" stroke="${LINE}" stroke-width=".9"/>`;
      const lx = win || door ? cx - inX * fs * 1.15 : o.k === "sink" || o.k === "stove" ? cx + inX * (13 + fs * .75) : cx, ly = win || door ? cy - inY * fs * 1.15 : o.k === "sink" || o.k === "stove" ? cy + inY * (13 + fs * .75) : cy, turn = side ? `transform="rotate(${o.wall === "left" ? -90 : 90} ${lx.toFixed(1)} ${ly.toFixed(1)})"` : "";
      g += T(lx, ly, name, fs * .82, `${turn} ${o.k === "pantry" && (p.mat === "walnut" || p.mat === "cherry") ? 'style="fill:#fff"' : ""}`);
      out.push(live ? `<g class="pl-item" data-n="${n}" tabindex="0" role="button" aria-label="${KINDS[o.k][0]}, ${WALLS[o.wall].toLowerCase()}. Use the arrow keys to move it."><rect x="${a[0] - 7}" y="${a[1] - 7}" width="${a[2] + 14}" height="${a[3] + 14}" fill="transparent"/>${g}</g>` : g);
    });
    const size = (w, x, y, turn) => T(x, y, ft(p.len[w]), fs, `font-weight="700" ${turn ? `transform="rotate(${turn} ${x} ${y})"` : ""}`), o1 = 18;
    if (has(p, "back")) out.push(size("back", 14 + fs, -o1)); if (has(p, "front")) out.push(size("front", 14 + fs, D + o1)); if (has(p, "left")) out.push(size("left", -o1, p.len.left - 14 - fs, -90)); if (has(p, "right")) out.push(size("right", p.len.back + o1, p.len.right - 14 - fs, 90));
    return { vb, svg: out.join("") };
  }
  function front(p, w, y0 = 0) {   // the wall as you face it
    const L = p.len[w], H = p.ceil || 96, c = wood(p), dark = "rgba(20,32,58,.16)", out = [`<rect x="0" y="${y0}" width="${L}" height="${H}" fill="#faf8f3" stroke="${LINE}" stroke-width=".8"/>`], flip = w === "left" || w === "front", X = (s, len) => (flip ? L - s - len : s), Y = (up) => y0 + H - up, B = (s, len, lo, hi, fill, more) => out.push(R(X(s, len), Y(hi), len, hi - lo, fill, more));
    const fronts = (s, len, lo, hi) => { const n = len <= 24 ? 1 : 2, e = len / n; for (let i = 0; i < n; i++) { const x = X(s, len) + i * e; out.push(R(x + .6, Y(hi) + .6, e - 1.2, hi - lo - 1.2, c)); if (p.style !== "slab") out.push(`<rect x="${x + 3}" y="${Y(hi) + 3}" width="${Math.max(0, e - 6)}" height="${Math.max(0, hi - lo - 6)}" fill="${dark}"/>`); } };
    for (const q of cabinets(p).filter((x) => x.wall === w)) {
      if (q.key === "upper") { fronts(q.s, q.w, 54, Math.min(H, 54 + q.h)); continue; } if (q.key === "pantry") { B(q.s, q.w, 0, q.h, c); fronts(q.s, q.w, 4, q.h * .62); fronts(q.s, q.w, q.h * .62, q.h); continue; }
      B(q.s, q.w, 0, 4, "#3b465c"); if (q.key === "drawers") for (const [a, b] of [[4, 15], [15, 26], [26, 34]]) { B(q.s, q.w, a, b, c); const x = X(q.s, q.w) + q.w / 2; out.push(`<path d="M${x - 3} ${Y((a + b) / 2)}h6" stroke="#a9793a" stroke-width="1.4"/>`); } else { B(q.s, q.w, 27, 34, c); fronts(q.s, q.w, 4, 27); }
      B(q.s, q.w, 34, 36, "#e7e9ec");
    }
    for (const o of p.items.filter((x) => x.wall === w)) {
      if (o.k === "window") B(o.s, o.w, 42, Math.min(H - 8, 80), "#cfe6f2"), B(o.s, o.w, 60.5, 61.5, "#fff"); if (o.k === "door") B(o.s, o.w, 0, 80, "#efeae0");
      if (o.k === "fridge") { B(o.s, o.w, 1, 70, "#d5dae0"); B(o.s, o.w, 24, 25, "#9aa3ae"); } if (o.k === "dish") { B(o.s, o.w, 4, 34, "#e2e6ea"); B(o.s, o.w, 0, 4, "#3b465c"); B(o.s, o.w, 34, 36, "#e7e9ec"); }
      if (o.k === "stove") { B(o.s, o.w, 0, 36, "#c9ced6"); B(o.s + 4, o.w - 8, 10, 24, "#3a4150"); B(o.s, o.w, 58, 64, "#c9ced6"); B(o.s + o.w / 2 - 5, 10, 64, H, "#c9ced6"); }
      if (o.k === "sink") out.push(`<path d="M${X(o.s, o.w) + o.w / 2} ${Y(36)}v-9q0-4 4-4t4 4v2" fill="none" stroke="#59636f" stroke-width="1.6"/>`);
    }
    return { W: L, H, svg: out.join("") };
  }
  const svg = (vb, inner, more = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map((n) => +n.toFixed(1)).join(" ")}" font-family="Archivo, Arial, sans-serif" ${more}>${inner}</svg>`;
  const planSvg = (p) => { const v = planView(p); return svg(v.vb, v.svg, 'role="img" aria-label="Kitchen plan"'); };
  const frontsHtml = (p) => walls(p).map((w) => { const f = front(p, w); return `<figure class="pl-front"><figcaption>${WALLS[w]}</figcaption>${svg([-1, -1, f.W + 2, f.H + 2], f.svg, 'aria-hidden="true"')}</figure>`; }).join("");
  /* the 3D part is big, so it is only fetched when it is needed */
  let lib3 = null; const from = (document.currentScript?.src || "").split("?")[1], load3 = () => (lib3 ||= import(new URL(`planner3d.js${from ? "?" + from : ""}`, document.baseURI).href).catch((e) => { lib3 = null; throw e; }));
  async function view3d(el, p) {
    el.innerHTML = `<p class="v3-wait">Building the 3D view</p>`;
    try { const m = await load3(); if (el.isConnected) return m.viewer(el, p); } catch (e) { console.error(e); if (el.isConnected) el.innerHTML = `<p class="v3-wait">The 3D view can't open in this browser. The front views still show the kitchen.</p>`; } return null;
  }
  async function picture(p) {   // one sheet for the email: the 3D view, the plan and every wall
    const v = planView(p), fs = walls(p).map((w) => [w, front(p, w)]), W = Math.max(v.vb[2], ...fs.map(([, f]) => f.W)) + 24; let y = 34, s = T(W / 2, 17, "Kitchen plan", 11, 'font-weight="700"') + `<g transform="translate(${(W - v.vb[2]) / 2 - v.vb[0]} ${y - v.vb[1]})">${v.svg}</g>`; y += v.vb[3] + 12;
    for (const [w, f] of fs) { s += T(W / 2, y + 6, `${WALLS[w]}, ${ft(p.len[w])}`, 8.5, 'font-weight="700"') + `<g transform="translate(${(W - f.W) / 2} ${y + 14})">${f.svg}</g>`; y += f.H + 32; }
    const k = 1300 / W, src = svg([0, 0, W, y], `<rect width="${W}" height="${y}" fill="#fff"/>${s}`, `width="${Math.round(W * k)}" height="${Math.round(y * k)}"`), im = new Image(); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(src); await im.decode();
    let top = null; try { top = (await Promise.race([load3(), new Promise((ok, no) => setTimeout(() => no(new Error("3D took too long")), 8000))])).still(p); } catch (e) { console.error(e); }
    const cv = document.createElement("canvas"), up = top ? top.height : 0; cv.width = Math.round(W * k); cv.height = Math.round(y * k) + up; const x2 = cv.getContext("2d"); x2.fillStyle = "#fff"; x2.fillRect(0, 0, cv.width, cv.height); if (top) x2.drawImage(top, 0, 0); x2.drawImage(im, 0, up); return new Promise((ok) => cv.toBlob(ok, "image/png"));
  }

  /* ---------- words and codes ---------- */
  const name = (list, k) => list.find((x) => x[0] === k)?.[1] || "";
  function words(p) {
    const side = (o) => { const x = o.wall === "left" || o.wall === "front" ? p.len[o.wall] - o.s - o.w : o.s; return `${WALLS[o.wall].toLowerCase()}, ${x < 1 ? "at the left end" : ft(x) + " from the left"}, ${Math.round(o.w)} in wide`; };
    return [`${SHAPES[p.shape][0]}${p.island ? ` with an island (${ft(p.island)} long)` : ""}`, ...walls(p).map((w) => `${WALLS[w]}: ${ft(p.len[w])}`), `Ceiling: ${name(CEIL, p.ceil)}`, ...p.items.map((o) => `${KINDS[o.k][0]}: ${side(o)}`), `Wall cabinets: ${p.uppers ? "yes" : "no"}`, `Material: ${name(WOODS, p.mat)}`, `Doors: ${name(STYLES, p.style)}`];
  }
  const encode = (p) => btoa(JSON.stringify([p.shape, walls(p).map((w) => Math.round(p.len[w])), p.ceil, p.island, p.mat, p.style, p.uppers ? 1 : 0, p.items.map((o) => [o.k, walls(p).indexOf(o.wall), Math.round(o.s), Math.round(o.w)])])).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  function decode(code) {   // anything can be in a link, so every value is checked
    try {
      const [shape, len, ceil, island, mat, style, uppers, items] = JSON.parse(atob(String(code).replace(/-/g, "+").replace(/_/g, "/"))); if (!Object.hasOwn(SHAPES, shape)) return null;
      const p = { shape, len: {}, ceil: CEIL.some((x) => x[0] === ceil) ? ceil : 96, island: ISLANDS.some((x) => x[0] === island) ? island : 0, mat: WOODS.some((x) => x[0] === mat) ? mat : "", style: STYLES.some((x) => x[0] === style) ? style : "", uppers: !!uppers, items: [] };
      walls(p).forEach((w, i) => { const n = +len[i]; if (!(n >= 48 && n <= 480)) throw 0; p.len[w] = n; });
      for (const [k, w, s, wide] of items.slice(0, 20)) if (Object.hasOwn(KINDS, k) && walls(p)[w] && s >= 0 && wide >= 12 && wide <= 96 && s + wide <= p.len[walls(p)[w]] + 1) p.items.push({ k, wall: walls(p)[w], s: +s, w: +wide });
      return p;
    } catch { return null; }
  }

  /* ---------- the page ---------- */
  let plan = null, using = false, sel = -1, root = null, msg = "", held = null, three = null;
  const keep = () => { try { sessionStorage.setItem("cm-plan", JSON.stringify([encode(plan), using])); } catch {} };
  const load = () => { if (plan) return; try { const [c, u] = JSON.parse(sessionStorage.getItem("cm-plan")); plan = decode(c); using = !!plan && u; } catch {} };
  const icon = (k) => `<svg viewBox="0 0 60 44" aria-hidden="true"><g fill="currentColor">${SHAPES[k][1].map((w) => ({ back: '<rect x="6" y="5" width="48" height="9"/>', left: '<rect x="6" y="5" width="9" height="34"/>', right: '<rect x="45" y="5" width="9" height="34"/>', front: '<rect x="6" y="30" width="48" height="9"/>' })[w]).join("")}</g></svg>`;
  const opts = (list, v) => list.map(([k, t]) => `<option value="${k}" ${String(k) === String(v) ? "selected" : ""}>${t}</option>`).join("");
  const tray = () => {
    const o = plan.items[sel];
    return `${o ? `<div class="pl-sel"><b>${KINDS[o.k][0]}</b><div><button type="button" data-p="back" aria-label="Move ${KINDS[o.k][0]} back along the wall">‹</button><button type="button" data-p="on" aria-label="Move ${KINDS[o.k][0]} along the wall">›</button></div>${walls(plan).length > 1 ? `<button type="button" class="pl-text" data-p="wall">Other wall</button>` : ""}<label>Width<input id="pl-w" type="number" min="12" max="96" value="${Math.round(o.w)}"><span>in</span></label><button type="button" class="pl-text" data-p="drop">Remove</button></div>` : `<p class="pl-tip">Drag things to where they go, or tap one to change it.</p>`}
      <div class="pl-adds"><span>Add</span>${Object.entries(KINDS).filter(([k]) => plan.items.filter((x) => x.k === k).length < (MAX[k] || 1)).map(([k, [t]]) => `<button type="button" class="chip" data-add="${k}">${t}</button>`).join("")}</div><p class="pl-msg" role="status">${esc(msg)}</p>`;
  };
  const look = () => `<img src="${Catalog.photo("base", { style: plan.style || "shaker", n: "2", mat: plan.mat || "paint" })}" alt="Example cabinet in this look" width="600" height="475">`;
  const sizes = () => walls(plan).map((w) => `<fieldset class="pl-len"><legend>${WALLS[w]}</legend><label><input type="number" inputmode="numeric" min="4" max="40" data-len="${w}" data-u="ft" value="${Math.floor(plan.len[w] / 12)}"> ft</label><label><input type="number" inputmode="numeric" min="0" max="11" data-len="${w}" data-u="in" value="${Math.round(plan.len[w] % 12)}"> in</label></fieldset>`).join("");
  function draw() {
    const v = planView(plan, sel, true), s = root.querySelector("#pl-plan"), f = document.activeElement?.closest?.(".pl-item[data-n]")?.dataset.n;
    s.setAttribute("viewBox", v.vb.map((n) => +n.toFixed(1)).join(" ")); s.innerHTML = v.svg; if (held) { held.setAttribute("opacity", 0); held.setAttribute("pointer-events", "none"); held.removeAttribute("data-n"); held.removeAttribute("tabindex"); held.setAttribute("aria-hidden", "true"); s.append(held); }   // the piece a finger is on has to stay in the page, or the phone stops reporting the finger
    root.querySelector("#pl-tray").innerHTML = tray(); root.querySelector("#pl-fronts").innerHTML = frontsHtml(plan); three?.update(plan); if (f !== undefined) s.querySelector(`[data-n="${f}"]`)?.focus({ preventScroll: true }); keep();
  }
  function page() {
    root.innerHTML = `<div class="page wrap plan"><div class="crumbs"><a href="#quote">Get a quote</a> / <a href="#quote-kitchen">Kitchen</a> / <span>Plan your kitchen</span></div><h1>Plan your kitchen</h1><p class="desc">Rough sizes are fine. We measure everything before we build.</p>
      <div class="pl"><div class="pl-a"><h2>Shape</h2><div class="pl-shapes">${Object.entries(SHAPES).map(([k, [t]]) => `<button type="button" data-shape="${k}" aria-pressed="${k === plan.shape}">${icon(k)}<span>${t}</span></button>`).join("")}</div>
          <h2>Size</h2><div class="pl-lens" id="pl-lens">${sizes()}</div><div class="pl-two"><label>Ceiling height<select data-o="ceil">${opts(CEIL, plan.ceil)}</select></label><label>Island<select data-o="island">${opts(ISLANDS, plan.island)}</select></label></div></div>
        <div class="pl-b"><h2>Layout</h2><svg id="pl-plan" xmlns="http://www.w3.org/2000/svg" font-family="inherit" role="group" aria-label="Kitchen from above"></svg><div id="pl-tray"></div></div>
        <div class="pl-c"><h2>Look</h2><div class="pl-look"><div id="pl-pic">${look()}</div><div><div class="woods">${WOODS.map(([k, t]) => `<label><input type="radio" name="pl-mat" data-o="mat" value="${k}" ${plan.mat === k ? "checked" : ""}><i ${k ? `style="background:${Catalog.COLORS[k]}"` : 'class="ask-me"'}>${k ? "" : "?"}</i><span>${t}</span></label>`).join("")}</div><label>Door style<select data-o="style">${opts(STYLES, plan.style)}</select></label><label>Cabinets on the wall<select data-o="uppers">${opts([[1, "Yes"], [0, "No"]], plan.uppers ? 1 : 0)}</select></label></div></div></div></div>
      <h2>How it could look</h2><p class="desc">Drag the picture to turn it. We work out the exact cabinets with you.</p><div class="v3" id="pl-3d"></div><div class="pl-fronts" id="pl-fronts"></div>
      <div class="pl-done"><button type="button" class="btn" data-p="use">Use this plan in my quote request</button><button type="button" class="pl-text" data-p="reset">Start over</button></div></div>`;
    const old = three?.kitchen, box = root.querySelector("#pl-3d"); three = null; draw(); old?.dispose(); view3d(box, plan).then((v) => { if (v && box.isConnected) { three = v; v.update(plan); } });
  }
  const nudge = (d) => { const o = plan.items[sel]; if (!o) return; const want = o.s + d, s = spot(plan, o, o.wall, want); if (s !== null && (s - o.s) * d > 0) o.s = s; else { const [lo, hi] = range(plan, o.wall), jump = plan.items.filter((x) => x !== o && x.wall === o.wall && clash(o.k, x.k)).map((x) => (d > 0 ? x.s + x.w : x.s - o.w)).filter((x) => (x - o.s) * d > 0 && x >= lo && x + o.w <= hi && spot(plan, o, o.wall, x) === Math.round(x)).sort((a, b) => (a - b) * d)[0]; if (jump !== undefined) o.s = Math.round(jump); } msg = ""; draw(); };
  function wire() {
    let drag = null;
    const at = (e) => { const s = root.querySelector("#pl-plan"), q = new DOMPoint(e.clientX, e.clientY).matrixTransform(s.getScreenCTM().inverse()); return [q.x, q.y]; };
    root.addEventListener("pointerdown", (e) => { const g = e.target.closest(".pl-item"); if (!g || e.button) return; e.preventDefault(); sel = +g.dataset.n; msg = ""; held = g; try { root.querySelector("#pl-plan").setPointerCapture(e.pointerId); } catch {} const o = plan.items[sel], [x, y] = at(e); drag = { o, off: (o.wall === "back" || o.wall === "front" ? x : y) - o.s, wall: o.wall }; draw(); });
    for (const k of ["touchstart", "touchmove"]) root.addEventListener(k, (e) => { if (drag || e.target.closest(".pl-item")) e.preventDefault(); }, { passive: false });   // the page stays still while something is dragged
    const move = (e) => {
      if (!drag || !root.isConnected) return; const [x, y] = at(e), o = drag.o, D = frame(plan).D, far = { back: y, left: x, right: plan.len.back - x, front: D - y };
      const near = walls(plan).slice().sort((a, b) => Math.abs(far[a]) - Math.abs(far[b]))[0], w = Math.abs(far[near]) + 10 < Math.abs(far[o.wall]) ? near : o.wall, off = w === drag.wall ? drag.off : o.w / 2, s = spot(plan, o, w, (w === "back" || w === "front" ? x : y) - off);
      if (s !== null && (w !== o.wall || s !== o.s)) { o.wall = w; o.s = s; draw(); }
    };
    if (!wire.on) { wire.on = true; addEventListener("pointermove", (e) => wire.move(e)); for (const k of ["pointerup", "pointercancel"]) addEventListener(k, () => wire.stop()); }
    wire.move = move; wire.stop = () => { drag = null; if (held) { held.remove(); held = null; } };
    root.addEventListener("keydown", (e) => { const g = e.target.closest(".pl-item"); if (!g) return; sel = +g.dataset.n; const d = { ArrowLeft: -3, ArrowUp: -3, ArrowRight: 3, ArrowDown: 3 }[e.key]; if (d) { e.preventDefault(); nudge(d); } else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); plan.items.splice(sel, 1); sel = -1; draw(); } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); draw(); } });
    root.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return; const a = b.dataset.p, o = plan.items[sel];
      if (b.dataset.shape) { const n = starter(b.dataset.shape); Object.assign(n, { ceil: plan.ceil, island: plan.island, mat: plan.mat, style: plan.style, uppers: plan.uppers }); plan = n; sel = -1; msg = ""; const y = scrollY; page(); scrollTo(0, y); root.querySelector(`[data-shape="${plan.shape}"]`).focus({ preventScroll: true }); }
      if (b.dataset.add) { const k = b.dataset.add, w = walls(plan).slice().sort((x, y) => plan.items.filter((i) => i.wall === x).length - plan.items.filter((i) => i.wall === y).length)[0]; if (add(plan, k, w, plan.len[w] / 2)) { sel = plan.items.length - 1; msg = ""; } else msg = `There's no room left for a ${KINDS[k][0].toLowerCase()}. Move or remove something first.`; draw(); }
      if (a === "back") { nudge(-6); root.querySelector('[data-p="back"]').focus(); } if (a === "on") { nudge(6); root.querySelector('[data-p="on"]').focus(); }
      if (a === "wall") { const all = walls(plan), from = all.indexOf(o.wall); let ok = false; for (let i = 1; i < all.length && !ok; i++) { const w = all[(from + i) % all.length], s = spot(plan, o, w, plan.len[w] / 2 - o.w / 2); if (s !== null) { o.wall = w; o.s = s; ok = true; } } msg = ok ? "" : "It doesn't fit on another wall."; draw(); root.querySelector('[data-p="wall"]')?.focus(); }
      if (a === "drop") { plan.items.splice(sel, 1); sel = -1; msg = ""; draw(); }
      if (a === "reset") { plan = starter("L"); using = false; sel = -1; msg = ""; page(); scrollTo(0, 0); }
      if (a === "use") { using = true; keep(); location.hash = "quote-kitchen"; }
    });
    root.addEventListener("input", (e) => {
      const el = e.target;
      if (el.dataset.len) { const w = el.dataset.len, v = (u) => root.querySelector(`[data-len="${w}"][data-u="${u}"]`).value, n = (+v("ft") || 0) * 12 + (+v("in") || 0), ok = n >= 48 && n <= 480; el.closest(".pl-len").classList.toggle("bad", !ok); if (!ok) { msg = "Walls can be 4 to 40 feet long."; root.querySelector(".pl-msg").textContent = msg; return; } }
      else if (el.dataset.o) { const k = el.dataset.o; plan[k] = k === "ceil" || k === "island" ? +el.value : k === "uppers" ? el.value === "1" : el.value; if (k === "mat" || k === "style") root.querySelector("#pl-pic").innerHTML = look(); msg = ""; draw(); }
    });
    root.addEventListener("change", (e) => {
      const el = e.target;
      if (el.dataset.len) { const w = el.dataset.len, v = (u) => root.querySelector(`[data-len="${w}"][data-u="${u}"]`).value, n = (+v("ft") || 0) * 12 + (+v("in") || 0); if (n < 48 || n > 480) return; plan.len[w] = n; const lost = settle(plan); sel = -1; msg = lost.length ? `Taken out because it no longer fits: ${lost.join(", ").toLowerCase()}.` : ""; draw(); }   // on change, so typing 12 doesn't pass through 1
      if (el.id === "pl-w") { const o = plan.items[sel], old = o.w, n = Math.round(+el.value); if (!(n >= 12 && n <= 96)) { el.value = old; return; } o.w = n; const s = spot(plan, o, o.wall, o.s); if (s === null) { o.w = old; msg = "There isn't room for that width here."; } else { o.s = s; msg = ""; } draw(); }
    });
  }
  window.Planner = {
    mount(el) { load(); plan ||= starter("L"); sel = -1; msg = ""; three = null; root = document.createElement("div"); el.replaceChildren(root); wire(); page(); },
    offer() {   // the box at the top of the kitchen quote form
      load(); return using ? `<div class="full pl-box has"><div>${planSvg(plan)}</div><div><b>Your kitchen plan is attached</b><p>${esc(words(plan).slice(0, 1 + walls(plan).length).join(". "))}.</p><a href="#quote-plan">Change the plan</a><button type="button" class="pl-text" data-unplan>Remove it</button></div></div>`
        : `<div class="full pl-box"><div>${icon("L")}</div><div><b>Want to plan your kitchen first?</b><p>Pick a shape, place the sink and stove, and choose a wood. It's optional.</p><a class="btn line" href="#quote-plan">Plan my kitchen</a></div></div>`;
    },
    attached: () => (load(), using ? plan : null), remove() { using = false; keep(); }, sent() { plan = null; using = false; try { sessionStorage.removeItem("cm-plan"); } catch {} },
    words, encode, decode, cabinets, planSvg, picture, view3d, islandAt, room: (p) => ({ D: frame(p).D, walls: walls(p) }),
  };
})();
