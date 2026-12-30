/* The estimator's store: every product, its usual size and starting price, and a picture drawn to the size and material picked.
   how: cab = dollars per foot of width, adjusted for height and depth. len = per foot of length. area = per square foot. each = one price for any size.
   Starting prices are public guesses. The shop's own prices are typed into Shop rates and never go in this file. */
(function () {
  const GROUPS = [["kitchen", "Kitchen"], ["bathroom", "Bathroom"], ["built-in", "Built-ins"], ["closet", "Closets"], ["millwork", "Trim and doors"], ["commercial", "Commercial"]];
  const P = (group, key, name, how, rate, w, h, d, more) => ({ group, key, name, how, rate, w, h, d, ...more });
  const top = { top: true };
  const PRODUCTS = [
    P("kitchen", "base", "Base cabinet", "cab", 280, 30, 34.5, 24, { top: true, doors: true }), P("kitchen", "drawers", "Drawer base", "cab", 350, 30, 34.5, 24, top), P("kitchen", "sink", "Sink base", "cab", 280, 36, 34.5, 24, { top: true, doors: true }),
    P("kitchen", "upper", "Wall cabinet", "cab", 210, 30, 36, 13, { doors: true }), P("kitchen", "glasswall", "Glass wall cabinet", "cab", 280, 30, 36, 13, { doors: true }), P("kitchen", "pantry", "Pantry", "cab", 450, 30, 90, 24, { doors: true }),
    P("kitchen", "oven", "Oven cabinet", "cab", 450, 33, 90, 24), P("kitchen", "island", "Island", "cab", 380, 72, 34.5, 36, top), P("kitchen", "hood", "Range hood", "cab", 320, 36, 36, 20, { plain: true }), P("kitchen", "shelf", "Floating shelf", "cab", 40, 36, 2, 10, { plain: true }),
    P("bathroom", "vanity", "Single vanity", "cab", 420, 36, 34.5, 21, { top: true, doors: true }), P("bathroom", "vanity2", "Double vanity", "cab", 420, 72, 34.5, 21, top), P("bathroom", "floating", "Floating vanity", "cab", 450, 36, 20, 21, top), P("bathroom", "linen", "Linen cabinet", "cab", 450, 18, 84, 18, { doors: true }),
    P("built-in", "bookcase", "Bookcase", "cab", 350, 48, 90, 12, { plain: true }), P("built-in", "media", "Media wall", "cab", 450, 120, 90, 18), P("built-in", "mudroom", "Mudroom lockers", "cab", 420, 72, 84, 18, { plain: true }), P("built-in", "bench", "Window seat", "cab", 250, 60, 18, 20), P("built-in", "desk", "Built-in desk", "cab", 280, 72, 30, 24),
    P("closet", "walkin", "Hanging section", "cab", 210, 48, 84, 20, { plain: true }), P("closet", "tower", "Shelves and drawers", "cab", 320, 30, 84, 20), P("closet", "wardrobe", "Wardrobe with doors", "cab", 420, 48, 90, 24, { doors: true }), P("closet", "closetisland", "Closet island", "cab", 380, 48, 36, 30, top),
    P("millwork", "panel", "Wall paneling", "area", 18, 120, 42, 0, { plain: true }), P("millwork", "door", "Interior door", "each", 350, 30, 80, 0, { plain: true, doors: true }), P("millwork", "crown", "Crown moulding", "len", 7, 144, 0, 0, { plain: true }), P("millwork", "baseboard", "Baseboard", "len", 5.5, 144, 0, 0, { plain: true }), P("millwork", "casing", "Door and window casing", "len", 5.5, 204, 0, 0, { plain: true }),
    P("commercial", "desk2", "Reception desk", "cab", 630, 96, 42, 30, { plain: true }), P("commercial", "bar", "Bar", "cab", 560, 120, 42, 28, { plain: true }), P("commercial", "backbar", "Back bar", "cab", 525, 96, 90, 20),
  ];

  /* ---------- pictures: a front view with the side and top showing, in inches, then scaled to fit ---------- */
  const COLORS = { paint: "#eceeea", melamine: "#fafafa", laminate: "#a4a7a7", maple: "#e8cfa3", redoak: "#cf9663", cherry: "#8f4c32", whiteoak: "#d2b387", walnut: "#694733" };
  const mix = (c, k) => "#" + [1, 3, 5].map((i) => { const v = parseInt(c.slice(i, i + 2), 16); return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, "0"); }).join("");
  const VW = 240, VH = 190;
  function draw(key, o = {}) {
    const p = PRODUCTS.find((x) => x.key === key), c = COLORS[o.mat] || COLORS.paint, style = o.style || "shaker", lim = (v, a) => (v > 0 && v < 2000 ? v : a);
    let W = lim(o.w, p.w), H = lim(o.h, p.h) || 5, D = lim(o.d, p.d); const long = p.how === "len";
    const dark = mix(c, -.22), light = mix(c, .3), inside = mix(c, -.34), ink = mix(c, -.58), brass = "#a9793a", stone = "#dfe2e6", out = [];
    if (long) { W = 60; H = 22; D = 0; }
    const flat = key === "panel" || key === "door" || long || key === "hood", dx = flat ? 0 : D * .42, dy = flat ? 0 : D * .26;
    const over = p.top ? 1.5 : 0, faucet = /sink|vanity|floating/.test(key) ? 9 : 0, tall = key === "bench" ? 3 : 0;
    const s = Math.min((VW - 16) / (W + dx + 2 * over), (VH - 16) / (H + dy + over + faucet + tall)), ox = (VW - (W + dx) * s) / 2, oy = (VH + (H + dy + over + faucet + tall) * s) / 2 - H * s;
    const f = (n) => Math.round(n * 10) / 10, X = (x) => f(ox + x * s), Y = (y) => f(oy + y * s);
    const poly = (a, fill, extra = "") => out.push(`<path d="M${a.map(([x, y]) => X(x) + " " + Y(y)).join("L")}Z" fill="${fill}" ${extra}/>`);
    const box = (x, y, w, h, fill, extra) => w > 0 && h > 0 && poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, extra);
    const line = (x, y, x2, y2, col = ink, w = 1) => out.push(`<path d="M${X(x)} ${Y(y)}L${X(x2)} ${Y(y2)}" stroke="${col}" stroke-width="${w}" fill="none"/>`);
    const pull = (x, y, up) => out.push(`<rect x="${f(X(x) - (up ? 1.2 : 6))}" y="${f(Y(y) - (up ? 6 : 1.2))}" width="${up ? 2.4 : 12}" height="${up ? 12 : 2.4}" rx="1.2" fill="${brass}" stroke="none"/>`);
    const face = (x, y, w, h, st = style) => {   // one door or drawer front
      const g = .35; x += g; y += g; w -= 2 * g; h -= 2 * g; if (st === "inset") { box(x, y, w, h, light); x += .8; y += .8; w -= 1.6; h -= 1.6; } box(x, y, w, h, c);
      const r = Math.min(2.5, h * .22, w * .22); if (st === "slab" || st === "none") return; box(x + r, y + r, w - 2 * r, h - 2 * r, st === "raised" ? c : mix(c, -.06));
      if (st === "raised") box(x + r * 1.8, y + r * 1.8, w - 3.6 * r, h - 3.6 * r, light);
    };
    const doorsN = (w) => (p.doors && o.n ? +o.n : w <= 24 ? 1 : w <= 44 ? 2 : Math.ceil(w / 21));
    const doors = (x, y, w, h, low, glass) => { const n = doorsN(w), e = w / n; for (let i = 0; i < n; i++) { face(x + i * e, y, e, h); if (glass) { box(x + i * e + 2.8, y + 2.8, e - 5.6, h - 5.6, "#cfe0ea"); for (let k = 1; k < 3; k++) line(x + i * e + 2.8, y + h * k / 3, x + i * e + e - 2.8, y + h * k / 3, "#8aa3b3"); } const right = n === 1 || i % 2 === 0; pull(x + i * e + (right ? e - 1.8 : 1.8), low ? y + h - Math.min(6, h / 3) : y + Math.min(6, h / 3), true); } };
    const drawers = (x, y, w, h, n, wide = 40) => { const k = Math.max(1, Math.ceil(w / wide)), e = w / k, u = h / n; for (let i = 0; i < k; i++) for (let j = 0; j < n; j++) { face(x + i * e, y + j * u, e, u); pull(x + i * e + e / 2, y + j * u + u / 2); } };
    const shelves = (x, y, w, h, gap = 13) => { box(x, y, w, h, inside); const n = Math.max(1, Math.round(h / gap)); for (let i = 1; i < n; i++) box(x, y + h * i / n - .5, w, 1, c); };
    const bays = (n, y, h, fn) => { const e = (W - 1.2) / n; for (let i = 0; i < n; i++) fn(.6 + i * e + .6, y, e - 1.2, h, i); };
    const toe = 4, body = () => { box(0, 0, W, H, c); };
    if (!flat) { poly([[0, 0], [dx, -dy], [W + dx, -dy], [W, 0]], light); poly([[W, 0], [W + dx, -dy], [W + dx, H - dy], [W, H]], dark); body(); }
    const kick = () => box(0, H - toe, W, toe, mix(c, -.5));
    const topAt = (sinks = 0) => {   // a stone top, with a basin and faucet where there is one
      const o1 = over; poly([[-o1, 0], [dx - o1, -dy], [W + dx + o1, -dy], [W + o1, 0]], stone); poly([[W + o1, 0], [W + dx + o1, -dy], [W + dx + o1, 1.5 - dy], [W + o1, 1.5]], "#b9bec6"); box(-o1, 0, W + 2 * o1, 1.5, "#f1f3f5");
      for (let i = 0; i < sinks; i++) { const cx = W * (i + .5) / sinks + dx / 2, cy = -dy / 2; out.push(`<ellipse cx="${X(cx)}" cy="${Y(cy)}" rx="${f(Math.min(8, W / sinks / 3) * s)}" ry="${f(dy * .27 * s)}" fill="#9aa3ae"/><path d="M${X(cx)} ${Y(-dy * .86)}v${f(-7 * s)}q0 ${f(-2 * s)} ${f(-2.5 * s)} ${f(-1 * s)}v${f(2 * s)}" fill="none" stroke="#59636f" stroke-width="2"/>`); }
    };
    const y0 = p.top ? 1.5 : 0, base = H - toe - y0, dr = Math.min(6.5, base * .3);
    const K = {
      base() { kick(); const n = doorsN(W), e = W / n; for (let i = 0; i < n; i++) { face(i * e, y0, e, dr); pull(i * e + e / 2, y0 + dr / 2); } doors(0, y0 + dr, W, base - dr); topAt(); },
      drawers() { kick(); drawers(0, y0, W, base, 3); topAt(); },
      sink() { kick(); face(0, y0, W, dr); doors(0, y0 + dr, W, base - dr); topAt(1); },
      upper() { doors(0, 0, W, H, true); }, glasswall() { doors(0, 0, W, H, true, true); },
      pantry() { kick(); const a = (H - toe) * .62; doors(0, 0, W, a, true); doors(0, a, W, H - toe - a); },
      oven() { kick(); const h = H - toe, a = h * .3, o2 = Math.min(29, h * .4); doors(0, 0, W, a, true); box(1.5, a + 1, W - 3, o2 - 2, "#2b3038"); box(4, a + o2 * .32, W - 8, o2 * .52, "#4c5663"); line(5, a + o2 * .24, W - 5, a + o2 * .24, "#c9ced6", 2.5); drawers(0, a + o2, W, h - a - o2, 2); },
      island() { kick(); drawers(0, y0, W * .34, base, 3); doors(W * .34, y0, W * .66, base); topAt(); },
      hood() { const a = H * .22; poly([[W * .24, 0], [W * .76, 0], [W * .8, a], [W * .97, H - 5], [W * .03, H - 5], [W * .2, a]], c); line(W * .5, 1, W * .5, H - 5, dark); line(W * .37, 1, W * .27, H - 5, dark); line(W * .63, 1, W * .73, H - 5, dark); box(0, H - 5, W, 5, dark); },
      shelf() {}, vanity() { kick(); const side = W > 28 ? W * .27 : 0; if (side) drawers(0, y0, side, base, 3); doors(side, y0, W - side, base); topAt(1); },
      vanity2() { kick(); const a = W * .38; doors(0, y0, a, base); drawers(a, y0, W - 2 * a, base, 3); doors(W - a, y0, a, base); topAt(2); },
      floating() { drawers(0, y0, W, H - y0, 2); topAt(1); },
      linen() { kick(); const h = H - toe; doors(0, 0, W, h * .42, true); shelves(1, h * .42 + .5, W - 2, h * .2 - 1, 9); doors(0, h * .62, W, h * .38); },
      bookcase() { bays(Math.max(1, Math.round(W / 30)), 1.5, H - 5.5, (x, y, w, h) => shelves(x, y, w, h)); },
      media() { const b = Math.min(20, H * .28), t = W * .23, h = H - b; shelves(1, 1.5, t - 1.5, h - 2); shelves(W - t + .5, 1.5, t - 1.5, h - 2); box(t + 1, 1.5, W - 2 * t - 2, h - 2, mix(c, -.1)); const tw = Math.min(W - 2 * t - 8, (h - 8) * 1.7), th = tw / 1.75; box((W - tw) / 2, (h - th) / 2, tw, th, "#1d2229"); kick(); doors(0, h, W, b - toe); },
      mudroom() { const b = Math.min(18, H * .25), t = Math.min(14, H * .18); bays(Math.max(1, Math.round(W / 20)), 0, H, (x, y, w) => { box(x, 1.5, w, t - 2, inside); box(x, t + .5, w, H - t - b - 1, mix(c, -.12)); for (const k of [.3, .7]) line(x + w * k, t + 8, x + w * k, t + 12, brass, 3); box(x, H - b + 2.5, w, b - 4, inside); }); box(-.5, H - b, W + 1, 2, light); },
      bench() { drawers(0, 0, W, H - 2, 1, 32); box(0, H - 2, W, 2, mix(c, -.5)); poly([[0, 0], [dx, -dy], [W + dx, -dy], [W + dx, -dy - 3], [dx, -dy - 3], [0, -3]], "#7f93b8"); poly([[0, -3], [dx, -dy - 3], [W + dx, -dy - 3], [W, -3]], "#a9b9d6"); box(0, -3, W, 3, "#7f93b8"); poly([[W, -3], [W + dx, -dy - 3], [W + dx, -dy], [W, 0]], "#67799c"); },
      desk() { const a = Math.min(18, W * .28); box(a, 1.5, W - 2 * a, H - 1.5, inside); drawers(0, 1.5, a, H - 1.5, 3); drawers(W - a, 1.5, a, H - 1.5, 3); box(-.5, 0, W + 1, 1.8, light); },
      walkin() { box(1, 1.5, W - 2, H - 3, inside); box(1, 12, W - 2, 1.2, c); line(1, 17, W - 1, 17, "#dfe3e8", 2.5); const n = Math.max(2, Math.floor((W - 6) / 5)), col = ["#5d7296", "#e9e4da", "#8c9a86", "#c98f6b", "#34415c"]; for (let i = 0; i < n; i++) { const x = 3.5 + i * (W - 7) / n, h = (H - 24) * [.62, .5, .7, .56][i % 4]; poly([[x + 1.8, 18], [x + 4, 21], [x + 4, 21 + h], [x, 21 + h], [x, 21]], col[i % 5]); } },
      tower() { kick(); const a = (H - toe) * .55; shelves(1, 1.5, W - 2, a - 2, 11); drawers(0, a, W, H - toe - a, 4); },
      wardrobe() { kick(); doors(0, 0, W, H - toe); }, closetisland() { kick(); drawers(0, y0, W, base, 3, 30); topAt(); },
      panel() { box(0, 0, W, H, c); const n = Math.max(1, Math.round(W / 24)), e = W / n; for (let i = 0; i < n; i++) { box(i * e + 3, 6, e - 6, H - 15, mix(c, -.07)); box(i * e + 4.4, 7.4, e - 8.8, H - 17.8, c); } box(0, 0, W, 2.5, light); box(0, H - 6, W, 6, light); },
      door() { box(0, 0, W, H, light); const n = +o.n || 1, w = (W - 6) / n; for (let i = 0; i < n; i++) { const x = 3 + i * w; box(x, 3, w, H - 3, c); box(x + w * .16, 3 + H * .07, w * .68, H * .36, mix(c, -.08)); box(x + w * .16, H * .56, w * .68, H * .36, mix(c, -.08)); out.push(`<circle cx="${X(x + (i ? 3 : w - 3))}" cy="${Y(H * .52)}" r="4" fill="${brass}"/>`); } },
      crown() { trim([[0, 0], [15, 0], [15, 2], [12, 3], [9, 8], [4, 12], [3, 15], [0, 15]]); }, baseboard() { trim([[0, 0], [2, 0], [3, 3], [5, 5], [5, 20], [0, 20]]); }, casing() { trim([[0, 6], [2, 3], [6, 3], [8, 5], [16, 5], [18, 7], [18, 11], [0, 11]]); },
      desk2() { const t = 1.8; box(0, H - 3, W, 3, mix(c, -.5)); const n = Math.max(2, Math.round(W / 24)), e = W / n; for (let i = 0; i < n; i++) box(i * e + 1, 4, e - 2, H - 9, mix(c, -.08)); poly([[-1, 0], [dx * .45 - 1, -dy * .45], [W + dx * .45 + 1, -dy * .45], [W + 1, 0]], "#f1f3f5"); box(-1, 0, W + 2, t, stone); },
      bar() { box(0, H - 4, W, 4, mix(c, -.5)); const n = Math.max(2, Math.round(W / 20)), e = W / n; for (let i = 0; i < n; i++) face(i * e + .5, 3, e - 1, H - 8); poly([[-3, 0], [dx - 3, -dy], [W + dx + 3, -dy], [W + 3, 0]], mix(c, -.4)); box(-3, 0, W + 6, 2.4, mix(c, -.5)); line(0, H - 7, W, H - 7, brass, 3); },
      backbar() { const b = Math.min(38, H * .42); kick(); bays(Math.max(1, Math.round(W / 36)), 1.5, H - b - 2, (x, y, w, h) => { shelves(x, y, w, h, 15); const n = Math.max(1, Math.round(h / 15)), col = ["#4f7a5b", "#b5803c", "#8fb0c4", "#7d3b2f"]; for (let r = 1; r <= n; r++) for (let i = 0; i * 5 + 5 < w; i++) { const yy = y + h * r / n - (r < n ? .5 : 0); box(x + 2 + i * 5, yy - 7, 2.6, 7, col[(i + r) % 4]); box(x + 2.8 + i * 5, yy - 10, 1, 3, col[(i + r) % 4]); } }); doors(0, H - b, W, b - toe); box(-.5, H - b - 1, W + 1, 1.8, light); },
    };
    function trim(a) { const sx = 1, off = [34, -8], q = a.map(([x, y]) => [x * sx + 4, y + 4]); for (let i = 0; i < q.length; i++) { const j = (i + 1) % q.length; if (q[i][0] === 4 && q[j][0] === 4) continue; poly([q[i], q[j], [q[j][0] + off[0], q[j][1] + off[1]], [q[i][0] + off[0], q[i][1] + off[1]]], i % 2 ? light : mix(c, .1)); } poly(q, dark); }
    K[key]();
    return `<svg viewBox="0 0 ${VW} ${VH}" aria-hidden="true"><g stroke="${ink}" stroke-width=".9" stroke-linejoin="round">${out.join("")}</g></svg>`;
  }
  // the realistic pictures: images/products/<product>-<door style>-<how many doors>-<material>.webp, leaving out what a product doesn't have
  const photo = (key, o) => { const p = PRODUCTS.find((x) => x.key === key); return `images/products/${[key, p.plain ? "" : o.style, p.doors ? o.n : "", o.mat].filter(Boolean).join("-")}.webp`; };
  window.Catalog = { GROUPS, PRODUCTS, COLORS, draw, photo };
})();
