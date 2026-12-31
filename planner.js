/* Room planner (#quote-plan-kitchen, -bathroom, -built-in, -closet): an optional step before the quote form. The customer sketches the room, and the plan goes out with the request.
   No prices show here. The email also carries a link that loads the same plan into the shop's estimator. All sizes are in inches. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const SHAPES = { one: ["One wall", ["back"]], L: ["L shape", ["back", "right"]], U: ["U shape", ["left", "back", "right"]], two: ["Two walls", ["back", "front"]] };
  const WALLS = { back: "Back wall", left: "Left wall", right: "Right wall", front: "Opposite wall" };
  /* what can go on a wall: name, width, depth, level. Level 1 is low, 2 is high on the wall, 3 is floor to top. Two things clash when they share a level */
  const KINDS = {
    base: ["Base cabinet", 30, 24, 1], drawers: ["Drawer cabinet", 24, 24, 1], upper: ["Wall cabinet", 30, 13, 2], sink: ["Sink cabinet", 36, 24, 1], stove: ["Stove", 30, 24, 3], fridge: ["Fridge", 36, 28, 3], dish: ["Dishwasher", 24, 24, 1], pantry: ["Pantry", 30, 24, 3],
    vanity: ["Single vanity", 36, 21, 1], vanity2: ["Double vanity", 60, 21, 1], linen: ["Linen cabinet", 18, 18, 3], wallcab: ["Wall cabinet", 24, 9, 2], toilet: ["Toilet", 30, 28, 1], tub: ["Tub", 60, 30, 1], shower: ["Shower", 36, 36, 3],
    combo: ["Cabinet with shelves", 36, 18, 3], shelves: ["Bookshelves", 36, 12, 3], tall: ["Tall cabinet", 30, 18, 3], tv: ["TV wall", 72, 18, 3], lockers: ["Mudroom lockers", 60, 18, 3], bench: ["Window seat", 60, 20, 1], desk: ["Desk", 60, 24, 1], ledge: ["Floating shelves", 48, 10, 2], fire: ["Fireplace", 54, 6, 3],
    hang: ["Hanging", 48, 20, 3], hang2: ["Double hanging", 36, 20, 3], racks: ["Shelves", 24, 14, 3], tower: ["Drawers and shelves", 30, 20, 3], shoes: ["Shoe shelves", 24, 14, 3], robe: ["Wardrobe with doors", 48, 24, 3],
    window: ["Window", 36, 0, 2], door: ["Door or opening", 32, 0, 3],
  };
  const MAX = { sink: 2, stove: 1, fridge: 1, dish: 1, vanity: 2, vanity2: 1, toilet: 1, tub: 1, shower: 1, fire: 1, tv: 1 };
  const SHORT = { base: "Cabinet", drawers: "Drawers", sink: "Sink", upper: "Wall cabinet", dish: "DW", door: "Door", vanity: "Vanity", lockers: "Lockers", bench: "Seat", combo: "Cabinet, shelves", tower: "Drawers, shelves", robe: "Wardrobe", linen: "Linen", ledge: "Shelves" };
  const PAINT = ["paint", "Painted"], WOOD = [["maple", "Maple"], ["redoak", "Red oak"], ["cherry", "Cherry"], ["whiteoak", "White oak"], ["walnut", "Walnut"]], LAM = ["laminate", "Laminate"], MEL = ["melamine", "White melamine"], ASK = ["", "Not sure yet"];
  const TINTS = { paint: [["", "White"], ["#e9e1cf", "Cream"], ["#c9c5bb", "Greige"], ["#9a9d9c", "Gray"], ["#4a4d50", "Charcoal"], ["#262729", "Black"], ["#2f3f58", "Navy"], ["#7e95a8", "Dusty blue"], ["#93a08a", "Sage"], ["#2f4a3c", "Deep green"], ["#7b3a35", "Barn red"]], laminate: [["", "Gray"], ["#f4f3ef", "White"], ["#d9cfbd", "Almond"], ["#b59a78", "Light wood tone"], ["#6b4c37", "Dark wood tone"], ["#55585c", "Dark gray"], ["#232426", "Black"], ["#34475f", "Blue"], ["#6f8270", "Green"]] };   // colors to pick from. The empty one is the usual color
  const STYLES = [["shaker", "Shaker"], ["slab", "Slab"], ["raised", "Raised panel"], ["inset", "Inset"], ASK];
  const TYPES = {
    kitchen: { name: "Kitchen", word: "kitchen", pic: "base", kinds: ["base", "drawers", "upper", "pantry", "sink", "stove", "fridge", "dish"], woods: [PAINT, ...WOOD, LAM, ASK], first: "L", room: 84, len: { one: { back: 168 }, L: { back: 144, right: 120 }, U: { left: 120, back: 156, right: 120 }, two: { back: 144, front: 144, across: 100 } }, islands: [0, 48, 60, 72, 84, 96], islandD: 36, islandH: 34.5, offer: "Pick a shape, add the cabinets you want, and see it in 3D." },
    bathroom: { name: "Bathroom", word: "bathroom", pic: "vanity", kinds: ["vanity", "vanity2", "linen", "wallcab", "toilet", "tub", "shower"], woods: [PAINT, ...WOOD, LAM, ASK], first: "L", room: 72, len: { one: { back: 108 }, L: { back: 96, right: 96 }, U: { left: 84, back: 96, right: 84 }, two: { back: 96, front: 96, across: 84 } }, offer: "Place the vanity, toilet and tub, and choose a wood." },
    "built-in": { name: "Built-in", word: "built-in", pic: "bookcase", kinds: ["combo", "shelves", "tall", "tv", "lockers", "bench", "desk", "ledge", "fire"], woods: [PAINT, ...WOOD, LAM, ASK], first: "books", room: 60, tall: 90, offer: "Start with a bookcase, media wall, mudroom, window seat or desk, and make it fit your wall." },
    closet: { name: "Closet", word: "closet", pic: "tower", kinds: ["hang", "hang2", "racks", "tower", "shoes", "robe"], woods: [PAINT, MEL, ...WOOD, ASK], first: "U", room: 60, tall: 84, len: { one: { back: 96 }, L: { back: 84, right: 72 }, U: { left: 84, back: 96, right: 84 }, two: { back: 96, front: 96, across: 84 } }, islands: [0, 36, 48, 60, 72], islandD: 30, islandH: 36, offer: "Set the size, then place hanging space, shelves and drawers." },
  };
  /* ready-made built-ins: name, picture, wall width, then what goes where */
  const READY = {
    books: ["Bookcase", "bookcase", 108, [["combo", 0, 36], ["combo", 36, 36], ["combo", 72, 36]]], media: ["Media wall", "media", 144, [["combo", 0, 36], ["tv", 36, 72], ["combo", 108, 36]]], mud: ["Mudroom", "mudroom", 96, [["lockers", 0, 72], ["tall", 72, 24]]],
    seat: ["Window seat", "bench", 132, [["combo", 0, 36], ["bench", 36, 60], ["window", 42, 48], ["combo", 96, 36]]], desk: ["Desk", "desk", 120, [["combo", 0, 30], ["desk", 30, 60], ["ledge", 30, 60], ["combo", 90, 30]]],
  };
  const Y0 = (p) => TYPES[p.type], walls = (p) => SHAPES[p.shape][1], has = (p, w) => walls(p).includes(w), lens = (p) => [...walls(p), ...(p.shape === "two" ? ["across"] : [])];
  const kindsOf = (p) => [...Y0(p).kinds, "window", "door"], deep = (o) => KINDS[o.k][2], level = (o) => KINDS[o.k][3], flip = (o) => o.wall === "left" || o.wall === "front";   // these walls run the other way when you face them
  const inch = (n) => Tools.typed(n) + '"', eighth = (n) => Math.round(n * 8) / 8, topOf = (p) => Math.min(p.ceil, p.tall || p.ceil);

  /* ---------- the floor: x runs along the back wall, y comes out from it ---------- */
  const depth = (p) => (p.shape === "two" ? p.len.across : Math.max(p.len.left || 0, p.len.right || 0, p.island ? 24 + 36 + Y0(p).islandD + 30 : 0, Y0(p).room));
  const seat = (p, w, s, len, d) => (w === "back" ? [s, 0, len, d] : w === "front" ? [s, depth(p) - d, len, d] : w === "left" ? [0, s, d, len] : [p.len.back - d, s, d, len]);
  const islandAt = (p) => { const d = Y0(p).islandD, D = depth(p); return [(p.len.back - (has(p, "right") && !has(p, "left") ? 24 : 0)) / 2 - p.island / 2, p.shape === "two" ? D / 2 - d / 2 : 24 + Math.min(42, Math.max(24, (D - 24 - d) / 2))]; };

  /* ---------- where things may go ---------- */
  const range = (p, w) => [0, p.len[w]];
  const blocks = (p, it, w) => p.items.filter((o) => o !== it && level(it) & level(o)).map((o) => {   // what is already taken along this wall, counting things that reach around a corner
    if (o.wall === w) return [o.s, o.s + o.w];
    const a = seat(p, w, 0, p.len[w], Math.max(2, deep(it))), b = seat(p, o.wall, o.s, o.w, Math.max(2, deep(o))), x0 = Math.max(a[0], b[0]), x1 = Math.min(a[0] + a[2], b[0] + b[2]), y0 = Math.max(a[1], b[1]), y1 = Math.min(a[1] + a[3], b[1] + b[3]);
    return x1 - x0 < .05 || y1 - y0 < .05 ? null : w === "back" || w === "front" ? [x0, x1] : [y0, y1];
  }).filter(Boolean);
  function spot(p, it, w, want) {   // the closest free place on a wall, or null
    const [lo, hi] = range(p, w), taken = blocks(p, it, w), ok = (s) => s >= lo - .01 && s + it.w <= hi + .01 && taken.every(([a, b]) => s + it.w <= a + .01 || s >= b - .01);
    return [Math.min(hi - it.w, Math.max(lo, want)), ...taken.flatMap(([a, b]) => [a - it.w, b])].map(eighth).filter(ok).sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0] ?? null;
  }
  function snap(p, it, w, want) {   // while dragging, line up with whatever is close
    const ends = [0, p.len[w] - it.w, ...blocks(p, it, w).flatMap(([a, b]) => [a - it.w, b]), ...p.items.filter((o) => o !== it && o.wall === w).flatMap((o) => [o.s, o.s + o.w - it.w])].map(eighth).filter((s) => Math.abs(s - want) < 2.5 && spot(p, it, w, s) === s).sort((a, b) => Math.abs(a - want) - Math.abs(b - want)); return ends[0] ?? spot(p, it, w, Math.round(want));
  }
  function free(p, it, w) {   // the open stretches of a wall for this kind of thing
    const out = []; let s = 0; for (const [a, b] of [...blocks(p, it, w).sort((x, y) => x[0] - y[0]), [p.len[w], p.len[w]]]) { if (a - s > .05) out.push([s, a - s]); s = Math.max(s, b); } return out;
  }
  function fill(p) {   // puts cabinets in every open stretch of a kitchen. They are ordinary pieces, so they can be moved or removed
    let n = 0; for (const k of ["base", "upper"]) for (const w of walls(p)) for (const [s, len] of free(p, { k, w: 1 }, w)) { if (len < 9) continue; const m = Math.ceil((len - .5) / 36), e = Math.floor(len / m * 8) / 8; for (let i = 0; i < m; i++) { p.items.push({ k, wall: w, s: eighth(s + i * e), w: e }); n++; } }
    const st = p.items.find((o) => o.k === "stove"), near = st && !p.items.some((o) => o.k === "drawers") && p.items.filter((o) => o.k === "base" && o.wall === st.wall && (Math.abs(o.s + o.w - st.s) < 2 || Math.abs(o.s - st.s - st.w) < 2)).sort((a, b) => b.w - a.w)[0]; if (near) near.k = "drawers";   // pots and pans beside the stove
    return n;
  }
  function place(p, it, w, want) { for (const x of [w, ...walls(p).filter((v) => v !== w)]) { if (!has(p, x)) continue; const s = spot(p, it, x, x === w ? want : p.len[x] / 2); if (s !== null) { it.wall = x; it.s = s; if (!p.items.includes(it)) p.items.push(it); return true; } } return false; }
  const add = (p, k, w, mid, wide = KINDS[k][1]) => place(p, { k, w: wide }, w, mid - wide / 2);
  function starter(type, shape = TYPES[type].first) {
    const Y = TYPES[type], ready = type === "built-in" && READY[shape], p = { type, shape: ready ? "one" : shape, start: shape, len: ready ? { back: ready[2] } : { ...Y.len[shape] }, ceil: 96, tall: Y.tall || 0, items: [], island: 0, mat: "paint", color: "", note: "", style: "shaker", uppers: true, float: false }, b = p.len.back, A = (...a) => add(p, ...a);
    if (ready) { p.items = ready[3].map(([k, s, w]) => ({ k, wall: "back", s, w })); return p; }
    if (type === "kitchen") {
      const at = shape === "one" ? b * .42 : b / 2; A("window", "back", at); A("sink", "back", at); A("dish", "back", at + 30);
      if (shape === "one") { A("fridge", "back", 18); A("stove", "back", b - 27); } else if (shape === "two") { A("stove", "front", 60); A("fridge", "front", 126); } else { A("stove", "right", 69); A("fridge", shape === "U" ? "left" : "right", p.len.right - 18); }
    }
    if (type === "bathroom") {
      if (shape === "one") { A("linen", "back", 9); A("vanity", "back", 45, 48); A("toilet", "back", 90); } else if (shape === "two") { A("vanity2", "back", 30); A("linen", "back", 87); A("tub", "front", 30); A("toilet", "front", 80); }
      else if (shape === "L") { A("tub", "right", 66); A("vanity", "back", 18); A("toilet", "back", 60); } else { A("vanity", "back", 45); A("tub", "right", 54); A("toilet", "left", 60); }
    }
    if (type === "closet") {
      if (shape === "one") { A("hang", "back", 18, 36); A("tower", "back", 51); A("hang2", "back", 81, 30); } else if (shape === "two") { A("hang", "back", 24); A("hang2", "back", 72, 48); A("racks", "front", 12); A("tower", "front", 39); A("shoes", "front", 66); }
      else if (shape === "L") { A("hang", "back", 24); A("tower", "right", 57); A("racks", "right", 30); } else { A("hang", "left", 54, 60); A("hang2", "right", 54, 60); A("tower", "back", 48); A("racks", "back", 20); }
    }
    return p;
  }
  function settle(p) {   // after the room changes: whatever still fits stays exactly where it is. Only the rest is moved to the closest open place, or taken out when there is none
    const old = p.items, moved = [], lost = [], stay = new Set(); p.items = [];
    for (const it of old) if (has(p, it.wall) && spot(p, it, it.wall, it.s) === it.s) { p.items.push(it); stay.add(it); }
    for (const it of old) if (!stay.has(it)) (place(p, it, has(p, it.wall) ? it.wall : "back", it.s) ? moved : lost).push(KINDS[it.k][0].toLowerCase());
    p.items = old.filter((it) => p.items.includes(it)); return [moved.length && `Moved to fit: ${moved.join(", ")}.`, lost.length && `Taken out because the room is too small: ${lost.join(", ")}.`].filter(Boolean).join(" ");
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), untouched = (p) => same(p.items, starter(p.type, p.start || undefined).items);
  function reshape(p, shape) {   // another room shape. Sizes that were typed and pieces that were placed carry over
    const n = starter(p.type, shape), base = TYPES[p.type].len[p.shape], fresh = untouched(p); for (const w of lens(n)) if (p.len[w] && p.len[w] !== base[w]) n.len[w] = p.len[w]; if (!fresh) n.items = p.items; return n;
  }

  /* ---------- the cabinets, as products for the estimator. i is the piece each one belongs to ---------- */
  const upperH = (p) => (p.ceil < 96 ? Math.max(18, Math.floor(p.ceil - 60)) : Math.min(60, 36 + 6 * Math.floor((p.ceil - 96) / 12)));
  function cabinets(p) {
    const out = [], H = topOf(p); let at = 0;
    const put = (o, key, h, d = deep(o), label = "") => out.push({ i: at, key, wall: o.wall, s: o.s, w: o.w, h, d, label });
    const PIECE = {
        base: (o) => put(o, "base", 34.5), drawers: (o) => put(o, "drawers", 34.5), upper: (o) => put(o, "upper", upperH(p)), sink: (o) => put(o, "sink", 34.5), pantry: (o) => put(o, "pantry", Math.min(96, p.ceil - 6)),
        vanity: (o) => put(o, p.float ? "floating" : "vanity", p.float ? 20 : 34.5), vanity2: (o) => put(o, p.float ? "floating" : "vanity2", p.float ? 20 : 34.5, 21, p.float ? "Floating double vanity" : ""), linen: (o) => put(o, "linen", Math.min(84, p.ceil - 6)), wallcab: (o) => put(o, "upper", 30),
        combo: (o) => { put(o, "base", 30, 18, "Lower cabinet"); put(o, "bookcase", H - 30, 12, "Shelves above cabinet"); }, shelves: (o) => put(o, "bookcase", H), tall: (o) => put(o, "wardrobe", H, 18, "Tall cabinet"), tv: (o) => put(o, "media", H), lockers: (o) => put(o, "mudroom", Math.min(H, 84)), bench: (o) => put(o, "bench", 18), desk: (o) => put(o, "desk", 30), ledge: (o) => { put(o, "shelf", 2); put(o, "shelf", 2); },
        hang: (o) => put(o, "walkin", H), hang2: (o) => put(o, "walkin", H, 20, "Double hanging section"), racks: (o) => put(o, "bookcase", H, 14, "Closet shelves"), shoes: (o) => put(o, "bookcase", H, 14, "Shoe shelves"), tower: (o) => put(o, "tower", H), robe: (o) => put(o, "wardrobe", H),
      };
    p.items.forEach((o, i) => { at = i; PIECE[o.k]?.(o); });
    if (p.island) out.push({ i: -1, key: p.type === "closet" ? "closetisland" : "island", wall: "", s: 0, w: p.island, h: Y0(p).islandH, d: Y0(p).islandD });
    return out;
  }

  /* ---------- drawings ---------- */
  const INK = "#14203a", SOFT = "#5a6478", LINE = "#8791a5", CLOTH = ["#5d7296", "#e9e4da", "#8c9a86", "#c98f6b", "#34415c"];
  const R = (x, y, w, h, fill, more = "") => `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${Math.max(0, w).toFixed(2)}" height="${Math.max(0, h).toFixed(2)}" fill="${fill}" ${more.includes("stroke=") ? "" : `stroke="${INK}"`} ${more.includes("stroke-width") ? "" : 'stroke-width=".7"'} ${more}/>`;
  const T = (x, y, t, fs, more = "") => `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-size="${fs.toFixed(2)}" text-anchor="middle" dominant-baseline="central" ${more.includes("fill=") ? "" : `fill="${INK}"`} ${more}>${esc(t)}</text>`;
  const fitT = (x, y, t, fs, room, more) => T(x, y, t, Math.max(fs * .5, Math.min(fs, room / (t.length * .66))), more);   // smaller letters where the piece is narrow
  const wood = (p) => p.color || Catalog.COLORS[p.mat || "paint"], isDark = (p) => { const c = wood(p); return parseInt(c.slice(1, 3), 16) * .3 + parseInt(c.slice(3, 5), 16) * .59 + parseInt(c.slice(5, 7), 16) * .11 < 125; };
  function frame(p) { const W = Math.max(p.len.back, p.len.front || 0), D = depth(p), fs = Math.max(W, D) * .036 + 1.2, m = 10 + fs * 2.4; return { W, D, m, fs, vb: [-m, -m, W + 2 * m, D + 2 * m] }; }
  const FILL = { window: "#a9d3ea", door: "#f4f1ea", fridge: "#d5dae0", sink: "#fff", stove: "#4a5160", dish: "#e8ebef", toilet: "none", tub: "#fff", shower: "#e3eef3", fire: "#c9c5bd", ledge: "none", wallcab: "none", upper: "none", bench: "#a9b9d6" };
  function planView(p, sel = -1, live = false) {
    const { W, D, m, fs, vb } = frame(p), c = wood(p), white = isDark(p) ? 'fill="#fff"' : "", out = [], wall = (...a) => out.push(R(...a, "#3b465c", 'stroke="none"')), t = 5, L = p.len;
    out.push(R(0, 0, W, D, "#f4f1ea", 'stroke="none"'));
    if (has(p, "back")) wall(-t, -t, L.back + 2 * t, t); if (has(p, "left")) wall(-t, -t, t, L.left + t); if (has(p, "right")) wall(L.back, -t, t, L.right + t); if (has(p, "front")) wall(-t, D, L.front + 2 * t, t);
    if (p.island) { const [x, y] = islandAt(p), d = Y0(p).islandD; out.push(R(x, y, p.island, d, c), T(x + p.island / 2, y + d / 2, "Island", fs, white)); }
    const order = p.items.map((o, n) => n).sort((a, b) => (level(p.items[a]) === 2) - (level(p.items[b]) === 2));   // things high on the wall are drawn last
    order.forEach((n) => {
      const o = p.items[n], win = o.k === "window", door = o.k === "door", side = o.wall === "left" || o.wall === "right", inX = o.wall === "left" ? 1 : o.wall === "right" ? -1 : 0, inY = o.wall === "back" ? 1 : o.wall === "front" ? -1 : 0, d = deep(o) + (["sink", "stove", "dish"].includes(o.k) ? 1 : 0);
      const at = (s, out0, len, dd) => { const S = o.s + s; return o.wall === "back" ? [S, out0, len, dd] : o.wall === "front" ? [S, D - out0 - dd, len, dd] : o.wall === "left" ? [out0, S, dd, len] : [L.back - out0 - dd, S, dd, len]; };   // a box given along the wall and out from it
      const a = win || door ? at(0, -5.5, o.w, 6.5) : at(0, 0, o.w, d), cx = a[0] + a[2] / 2, cy = a[1] + a[3] / 2, mid = o.w / 2; let g = R(...a, FILL[o.k] || c, n === sel ? 'stroke="#d08a2e" stroke-width="2.4"' : o.k === "toilet" ? 'stroke="none"' : o.k === "ledge" || o.k === "wallcab" || o.k === "upper" ? 'stroke-dasharray="3 2"' : "");
      if (o.k === "sink") g += R(...at(mid - 11, 5, 22, 14), "#c5ccd4", 'rx="3"');
      if (o.k === "stove") for (const i of [-1, 1]) for (const j of [-1, 1]) g += `<circle cx="${cx + i * 6.4}" cy="${cy + j * 5.6}" r="3.6" fill="none" stroke="#fff" stroke-width="1"/>`;
      if (o.k === "toilet") g += R(...at(mid - 9, 0, 18, 8), "#fff", 'rx="1.5"') + R(...at(mid - 7, 8, 14, 19), "#fff", 'rx="6.5"');
      if (o.k === "tub") g += R(...at(4, 4, o.w - 8, d - 8), "#dfe9ee", 'rx="8"');
      if (o.k === "shower") g += `<path d="M${a[0]} ${a[1]}l${a[2]} ${a[3]}M${a[0] + a[2]} ${a[1]}l${-a[2]} ${a[3]}" stroke="${LINE}" stroke-width=".7"/>`;
      if (o.k === "vanity" || o.k === "vanity2") for (const q of o.k === "vanity2" ? [.25, .75] : [.5]) g += R(...at(o.w * q - 8, 4, 16, 11), "#fff", 'rx="5"');
      if (o.k === "hang" || o.k === "hang2") for (let s = 3; s < o.w - 1; s += 3) g += R(...at(s, 2, .01, d - 4), "none", `stroke="${isDark(p) ? "#fff" : INK}" stroke-opacity=".35" stroke-width=".7"`);
      if (o.k === "tv") g += R(...at(o.w * .12, 5, o.w * .76, 2.5), "#23272e");
      if (door) g += side ? `<path d="M${cx} ${a[1]}h${inX * o.w}A${o.w} ${o.w} 0 0 ${inX > 0 ? 1 : 0} ${cx} ${a[1] + o.w}" fill="none" stroke="${LINE}" stroke-width=".9"/>` : `<path d="M${a[0]} ${cy}v${inY * o.w}A${o.w} ${o.w} 0 0 ${inY > 0 ? 0 : 1} ${a[0] + o.w} ${cy}" fill="none" stroke="${LINE}" stroke-width=".9"/>`;
      const push = win || door ? -fs * 1.15 : ["sink", "stove", "vanity", "vanity2", "wallcab", "toilet"].includes(o.k) ? d / 2 + fs * .75 : ["desk", "base", "drawers", "dish"].includes(o.k) ? d * .26 : o.k === "tv" ? 3 : 0, lx = cx + inX * push, ly = cy + inY * push, onWood = (!push || ["desk", "tv", "base", "drawers"].includes(o.k)) && !FILL[o.k];
      g += fitT(lx, ly, SHORT[o.k] || KINDS[o.k][0], fs * .82, o.w - 2, `${side ? `transform="rotate(${o.wall === "left" ? -90 : 90} ${lx.toFixed(2)} ${ly.toFixed(2)})"` : ""} ${onWood ? white : ""}`);
      out.push(live ? `<g class="pl-item" data-n="${n}" tabindex="0" role="button" aria-label="${KINDS[o.k][0]}, ${WALLS[o.wall].toLowerCase()}. Use the arrow keys to move it."><rect x="${a[0] - 5}" y="${a[1] - 5}" width="${a[2] + 10}" height="${a[3] + 10}" fill="transparent"/>${g}</g>` : g);
    });
    const o1 = m * .68, size = (n, x, y, turn) => out.push(T(x, y, inch(n), fs, `font-weight="700" ${turn ? `transform="rotate(${turn} ${x} ${y})"` : ""}`));
    if (has(p, "back")) size(L.back, L.back > 60 ? 6 + fs * 1.6 : L.back / 2, -o1); if (has(p, "front")) size(L.front, 6 + fs * 1.6, D + o1); if (has(p, "left")) size(L.left, -o1, L.left - 6 - fs * 1.6, -90); if (has(p, "right")) size(L.right, L.back + o1, L.right - 6 - fs * 1.6, 90);
    if (p.shape === "two") { out.push(`<path d="M${W + 9} 0V${D}M${W + 6} 0h6M${W + 6} ${D}h6" stroke="${LINE}" stroke-width=".8"/>`); size(D, W + o1 + 3, D / 2, 90); }
    return { vb, svg: out.join("") };
  }
  function front(p, w) {   // the wall as you face it, with the widths written along the bottom and top
    const y0 = 11, L = p.len[w], H = p.ceil, c = wood(p), shade = "rgba(20,32,58,.16)", IN = isDark(p) ? "rgba(10,14,24,.42)" : "rgba(20,32,58,.24)", out = [R(0, y0, L, H, "#faf8f3", `stroke="${LINE}"`)], back = w === "left" || w === "front", X = (s, len) => (back ? L - s - len : s), Y = (up) => y0 + H - up, B = (s, len, lo, hi, fill, more) => out.push(R(X(s, len), Y(hi), len, hi - lo, fill, more)), Tp = topOf(p);
    const pull = (x, y, up) => out.push(`<path d="M${x} ${y}${up ? "v5" : "m-3 0h6"}" stroke="#a9793a" stroke-width="1.2"/>`);
    const fronts = (s, len, lo, hi, high) => { const n = len <= 24 ? 1 : len <= 48 ? 2 : 2 * Math.ceil(len / 48), e = len / n; for (let i = 0; i < n; i++) { const x = X(s, len) + i * e; out.push(R(x + .5, Y(hi) + .5, e - 1, hi - lo - 1, c)); if (p.style !== "slab") out.push(R(x + 3, Y(hi) + 3, e - 6, hi - lo - 6, shade, 'stroke="none"')); pull(x + (n === 1 || i % 2 === 0 ? e - 1.7 : 1.7), high ? Y(lo) - 8 : Y(hi) + 3, true); } };
    const drawer = (s, len, lo, hi) => { B(s, len, lo, hi, c); if (p.style !== "slab" && len > 9 && hi - lo > 6) B(s + 2.2, len - 4.4, lo + 1.8, hi - 1.8, shade, 'stroke="none"'); pull(X(s, len) + len / 2, Y((lo + hi) / 2)); };
    const open = (s, len, lo, hi, n) => { B(s, len, lo, hi, c); const e = (hi - lo - .8) / n; for (let i = 0; i < n; i++) B(s + .8, len - 1.6, lo + .8 + i * e, lo + (i + 1) * e, IN, 'stroke-width=".4"'); };
    const cloth = (s, len, up, drop) => { B(s + 1, len - 2, up - .6, up + .6, "#9aa3ae", 'stroke-width=".3"'); for (let i = 0, n = Math.floor((len - 4) / 3); i < n; i++) B(s + 2.2 + i * 3, 2.4, up - 2 - drop * [.92, .74, 1, .82][i % 4], up - 2, CLOTH[(i * 3) % 5], 'stroke-width=".3"'); }, faucet = (x, up) => out.push(`<path d="M${x} ${Y(up)}v-7q0-3.5 3.5-3.5t3.5 3.5v1.6" fill="none" stroke="#59636f" stroke-width="1.4"/>`);
    const mine = p.items.filter((o) => o.wall === w), cabs = p.type === "kitchen" ? cabinets(p).filter((q) => q.wall === w) : [];
    for (const q of cabs) {
      if (q.key === "upper") { fronts(q.s, q.w, 54, Math.min(H, 54 + q.h), true); continue; } B(q.s, q.w, 0, 4, "#3b465c"); if (q.key === "pantry") { fronts(q.s, q.w, 4, q.h * .62); fronts(q.s, q.w, q.h * .62, q.h, true); continue; }
      if (q.key === "drawers") for (const [a, b] of [[4, 15], [15, 26], [26, 34]]) drawer(q.s, q.w, a, b); else { if (q.key === "sink") B(q.s, q.w, 27, 34, c); else drawer(q.s, q.w, 27, 34); fronts(q.s, q.w, 4, 27); } B(q.s, q.w, 34, 36, "#e7e9ec");
    }
    for (const o of mine) {
      const s = o.s, n = o.w, x = X(s, n) + n / 2, kick = () => B(s, n, 0, 4, "#3b465c");
      ({
        window: () => { B(s, n, 42, Math.min(H - 8, 80), "#cfe6f2"); B(s, n, 60.5, 61.5, "#fff"); }, door: () => B(s, n, 0, 80, "#efeae0"), fridge: () => { B(s, n, 1, 70, "#d5dae0"); B(s, n, 24, 25, "#9aa3ae"); }, dish: () => { kick(); B(s, n, 4, 34, "#e2e6ea"); B(s, n, 34, 36, "#e7e9ec"); },
        stove: () => { B(s, n, 0, 36, "#c9ced6"); B(s + 4, n - 8, 10, 24, "#3a4150"); B(s, n, 58, 64, "#c9ced6"); B(s + n / 2 - 5, 10, 64, H, "#c9ced6"); }, sink: () => faucet(x, 36), linen: () => { const t = Math.min(84, H - 6), a = t * .4, b = t * .6; kick(); fronts(s, n, 4, a); open(s, n, a, b, 1); fronts(s, n, b, t, true); }, wallcab: () => fronts(s, n, 54, 84, true),
        toilet: () => out.push(R(x - 9, Y(30), 18, 14, "#fff", 'rx="1.5"'), R(x - 5, Y(13), 10, 13, "#fff", 'rx="2"'), R(x - 7, Y(17), 14, 5, "#fff", 'rx="2"')), tub: () => { B(s, n, 0, 20, "#fff", 'rx="2"'); B(s, n, 17, 20, "#fff", 'rx="1.5"'); }, shower: () => { B(s, n, 0, 4, "#fff"); B(s, n, 4, 78, "#e3eef3"); out.push(`<path d="M${x} ${Y(76)}v5m-4 0h8" stroke="#59636f" stroke-width="1.4"/>`); },
        combo: () => { kick(); fronts(s, n, 4, 30); open(s, n, 30, Tp, Math.max(2, Math.round((Tp - 30) / 14))); }, shelves: () => open(s, n, 0, Tp, Math.max(3, Math.round(Tp / 14))), racks: () => open(s, n, 0, Tp, Math.max(3, Math.round(Tp / 14))), shoes: () => open(s, n, 0, Tp, Math.max(4, Math.round(Tp / 8))), tall: () => { kick(); fronts(s, n, 4, Tp * .4); fronts(s, n, Tp * .4, Tp, true); }, robe: () => { kick(); fronts(s, n, 4, Tp); },
        tv: () => { kick(); B(s, n, 20, Tp, c); fronts(s, n, 4, 20); B(s, n, Tp - 4, Tp, c); const wd = Math.min(n - 10, (Tp - 34) * 1.7), ht = wd / 1.75, m0 = (Tp + 18) / 2; B(s + (n - wd) / 2, wd, m0 - ht / 2, m0 + ht / 2, "#23272e"); },
        lockers: () => { const t = Math.min(Tp, 84), k = Math.max(1, Math.round(n / 20)), e = n / k; for (let i = 0; i < k; i++) { open(s + i * e, e, 0, 18, 1); B(s + i * e, e, 18, t - 14, c); open(s + i * e, e, t - 14, t, 1); for (const h of [.33, .67]) pull(X(s + i * e, e) + e * h, Y(t - 20), true); } B(s, n, 17, 19, c); },
        bench: () => { const k = Math.max(1, Math.round(n / 32)); B(s, n, 0, 2, "#3b465c"); for (let i = 0; i < k; i++) drawer(s + i * n / k, n / k, 2, 18); B(s, n, 18, 21.5, "#a9b9d6", 'rx="1"'); }, desk: () => { const e = Math.min(18, n * .3); for (const q of [s, s + n - e]) for (let i = 0; i < 3; i++) drawer(q, e, i * 9.4, (i + 1) * 9.4); B(s, n, 28.2, 30, c); }, ledge: () => { for (const h of [54, 68]) B(s, n, h, h + 2, c); },
        fire: () => { B(s, n, 0, 52, "#d9d5cd"); B(s + 9, n - 18, 0, 34, "#2b2a29"); B(s, n, 50, 54, c); }, hang: () => { open(s, n, 0, Tp, 1); B(s + .8, n - 1.6, Tp - 13, Tp - 12, c); cloth(s, n, Tp - 16, Math.min(44, Tp - 34)); }, hang2: () => { open(s, n, 0, Tp, 1); B(s + .8, n - 1.6, Tp - 13, Tp - 12, c); cloth(s, n, Tp - 16, Math.min(27, Tp / 2 - 14)); B(s + .8, n - 1.6, Tp / 2 - 7, Tp / 2 - 6, c); cloth(s, n, Tp / 2 - 9, Math.min(27, Tp / 2 - 13)); },
        tower: () => { kick(); const m0 = Tp * .46; for (let i = 0; i < 4; i++) drawer(s, n, 4 + i * (m0 - 4) / 4, 4 + (i + 1) * (m0 - 4) / 4); open(s, n, m0, Tp, 3); },
        vanity: () => bath([.5]), vanity2: () => bath([.25, .75]),
      })[o.k]?.();   // a pantry is drawn with the kitchen cabinets above
      function bath(sinks) {
        const lo = p.float ? 14 : 4, two = sinks.length > 1, third = (a, b) => { for (let i = 0; i < 3; i++) drawer(a, b, lo + i * 9.66, lo + (i + 1) * 9.66); }; if (!p.float) kick();
        if (p.float) { drawer(s, n, lo, 23.5); drawer(s, n, 23.5, 33); } else if (two) { const e = n * .37; fronts(s, e, lo, 33); fronts(s + n - e, e, lo, 33); third(s + e, n - 2 * e); } else if (n > 30) { third(s, n * .3); fronts(s + n * .3, n * .7, lo, 33); } else fronts(s, n, lo, 33);
        B(s, n, 33, 34.5, "#e7e9ec"); for (const k of sinks) { const at = X(s, n) + n * k, wide = Math.min(two ? n * .4 : n * .8, 36); if (!mine.some((q) => q.k === "window" && q.s < s + n && q.s + q.w > s)) out.push(R(at - wide / 2, Y(76), wide, 32, "#dcebf1")); faucet(at, 34.5); }
      }
    }
    const row = (list, y) => { for (const [s, n] of list) { const x = X(s, n); out.push(`<path d="M${x} ${y - 2.6}v5.2M${x + n} ${y - 2.6}v5.2" stroke="${SOFT}" stroke-width=".5"/>`, fitT(x + n / 2, y, inch(n), 5, n - 1.5)); } };   // sizes in inches
    row(mine.filter((o) => level(o) !== 2).map((q) => [q.s, q.w]), y0 + H + 5.5); row(mine.filter((o) => level(o) === 2).map((q) => [q.s, q.w]), 5.5);
    return { W: L, H: y0 + H + 11, svg: out.join("") };
  }
  const svg = (vb, inner, more = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map((n) => +n.toFixed(1)).join(" ")}" font-family="Archivo, Arial, sans-serif" ${more}>${inner}</svg>`;
  const planSvg = (p) => { const v = planView(p); return svg(v.vb, v.svg, 'role="img" aria-label="Floor plan"'); }, title = (p, w) => `${WALLS[w]}, ${inch(p.len[w])} wide, ${inch(p.ceil)} high`;
  const frontsHtml = (p) => walls(p).map((w) => { const f = front(p, w); return `<figure class="pl-front"><figcaption>${title(p, w)}</figcaption>${svg([-1, 0, f.W + 2, f.H], f.svg, 'aria-hidden="true"')}</figure>`; }).join("");
  /* the 3D part is big, so it is only fetched when it is needed */
  let lib3 = null; const from = (document.currentScript?.src || "").split("?")[1], load3 = () => (lib3 ||= import(new URL(`planner3d.js${from ? "?" + from : ""}`, document.baseURI).href).catch((e) => { lib3 = null; throw e; }));
  async function view3d(el, p, hooks) {
    el.innerHTML = `<p class="v3-wait">Building the 3D view</p>`;
    try { const m = await load3(); if (el.isConnected) return m.viewer(el, p, hooks); } catch (e) { console.error(e); if (el.isConnected) el.innerHTML = `<p class="v3-wait">The 3D view can't open in this browser, so here is the layout from above.</p>`; } return null;
  }
  async function picture(p) {   // one sheet for the email: the 3D view, the plan and every wall
    const v = planView(p), fs = walls(p).map((w) => [w, front(p, w)]), W = Math.max(v.vb[2], ...fs.map(([, f]) => f.W)) + 24; let y = 26, s = T(W / 2, 14, `${Y0(p).name} plan`, 9, 'font-weight="700"') + `<g transform="translate(${(W - v.vb[2]) / 2 - v.vb[0]} ${y - v.vb[1]})">${v.svg}</g>`; y += v.vb[3] + 10;
    for (const [w, f] of fs) { s += T(W / 2, y + 5, title(p, w), 6.2, 'font-weight="700"') + `<g transform="translate(${(W - f.W) / 2} ${y + 12})">${f.svg}</g>`; y += f.H + 24; }
    const k = 1300 / W, src = svg([0, 0, W, y], `<rect width="${W}" height="${y}" fill="#fff"/>${s}`, `width="${Math.round(W * k)}" height="${Math.round(y * k)}"`), im = new Image(); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(src); await im.decode();
    let top = null; try { top = await (await Promise.race([load3(), new Promise((ok, no) => setTimeout(() => no(new Error("3D took too long")), 12000))])).still(p); } catch (e) { console.error(e); }
    const cv = document.createElement("canvas"), up = top ? top.height : 0; cv.width = Math.round(W * k); cv.height = Math.round(y * k) + up; const x2 = cv.getContext("2d"); x2.fillStyle = "#fff"; x2.fillRect(0, 0, cv.width, cv.height); if (top) x2.drawImage(top, 0, 0); x2.drawImage(im, 0, up); return new Promise((ok) => cv.toBlob(ok, "image/png"));
  }

  /* ---------- words and codes ---------- */
  const named = (list, k) => list.find((x) => x[0] === k)?.[1] || "", allWoods = [PAINT, MEL, LAM, ...WOOD, ASK], fromLeft = (p, o) => (flip(o) ? p.len[o.wall] - o.s - o.w : o.s);
  const tintName = (p) => { const n = named(TINTS[p.mat], p.color); return n ? n.toLowerCase() + (p.color ? ` (${p.color})` : "") : `their own color (${p.color})`; };
  const words = (p) => [`${p.type === "built-in" ? "Built-in on one wall" : SHAPES[p.shape][0]}${p.island ? ` with an island ${inch(p.island)} by ${inch(Y0(p).islandD)}` : ""}`, ...walls(p).map((w) => `${WALLS[w]}: ${inch(p.len[w])}`), ...(p.shape === "two" ? [`Between the walls: ${inch(p.len.across)}`] : []), `Ceiling: ${inch(p.ceil)}`, ...(p.tall ? [`${p.type === "closet" ? "Shelving" : "Built-in"} height: ${inch(topOf(p))}`] : []),
    ...p.items.map((o) => `${KINDS[o.k][0]}: ${walls(p).length > 1 ? WALLS[o.wall].toLowerCase() + ", " : ""}${inch(o.w)} wide, ${inch(fromLeft(p, o))} from the left`), ...(p.type === "bathroom" ? [`Vanity: ${p.float ? "floating" : "on the floor"}`] : []), `Material: ${named(allWoods, p.mat)}${TINTS[p.mat] ? `, ${tintName(p)}` : ""}`, ...(p.note ? [`${p.mat === "laminate" ? "Laminate" : "Paint"} they asked for: ${p.note}`] : []), `Doors and drawers: ${named(STYLES, p.style)}`];
  const encode = (p) => btoa(JSON.stringify([4, p.type, p.shape, lens(p).map((w) => p.len[w]), p.ceil, p.tall, p.island, p.mat, p.style, (p.uppers ? 1 : 0) + (p.float ? 2 : 0), p.items.map((o) => [o.k, walls(p).indexOf(o.wall), o.s, o.w]), p.start || "", p.color, p.note]).replace(/[^\x00-\x7f]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  function decode(code) {   // anything can be in a link, so every value is checked
    try {
      let a = JSON.parse(atob(String(code).replace(/-/g, "+").replace(/_/g, "/"))); if (Object.hasOwn(SHAPES, a[0])) a = [2, "kitchen", a[0], a[0] === "two" ? [...a[1], a[3] ? 168 : 100] : a[1], a[2] || 96, 0, a[3], a[4], a[5], a[6], a[7], a[0]];   // links from the first version
      const [v, type, shape, len, ceil, tall, island, mat, style, bits, items, start, color, note] = a, num = (x, lo, hi) => { if (typeof x !== "number" || !(x >= lo && x <= hi)) throw 0; return x; }; if (![2, 3, 4].includes(v) || !Object.hasOwn(TYPES, type) || !Object.hasOwn(SHAPES, shape)) return null;
      const Y = TYPES[type], p = { type, shape, start: String(start || ""), len: {}, ceil: num(ceil, 72, 180), tall: Y.tall ? num(tall, 30, 180) : 0, island: (Y.islands || []).includes(island) ? island : 0, mat: allWoods.some((x) => x[0] === mat) ? mat : "", style: STYLES.some((x) => x[0] === style) ? style : "", color: TINTS[mat] && /^#[0-9a-f]{6}$/.test(color) ? color : "", note: TINTS[mat] ? String(note || "").slice(0, 120) : "", uppers: !!(bits & 1), float: !!(bits & 2), items: [] };
      lens(p).forEach((w, i) => { p.len[w] = num(len[i], 24, 480); });
      for (const [k, w, s, wide] of items.slice(0, 60)) if (kindsOf(p).includes(k) && walls(p)[w] && num(s, 0, 480) + num(wide, 6, 240) <= p.len[walls(p)[w]] + 1) p.items.push({ k, wall: walls(p)[w], s, w: wide });
      if (v === 2 && type === "kitchen") { const up = p.items.length; fill(p); if (!p.uppers) p.items = p.items.filter((o, i) => i < up || o.k !== "upper"); }   // older links left the cabinets out, because they were filled in by themselves
      return p;
    } catch { return null; }
  }

  /* ---------- the page ---------- */
  const saved = {};   // one plan for each kind of room
  let plan = null, sel = -1, root = null, msg = "", roomMsg = "", sure = "", undo = null, held = null, three = null, drag = null, last = null, tints = {};
  const load = (type) => (saved[type] ||= (() => { try { const [c, u] = JSON.parse(sessionStorage.getItem("cm-plan-" + type)), p = decode(c); return { plan: p, using: !!p && u }; } catch { return { plan: null, using: false }; } })());
  const keep = (type = plan.type) => { try { sessionStorage.setItem("cm-plan-" + type, JSON.stringify([encode(saved[type].plan), saved[type].using])); } catch {} };
  const icon = (k) => `<svg viewBox="0 0 60 44" aria-hidden="true"><g fill="currentColor">${SHAPES[k][1].map((w) => ({ back: '<rect x="6" y="5" width="48" height="9"/>', left: '<rect x="6" y="5" width="9" height="34"/>', right: '<rect x="45" y="5" width="9" height="34"/>', front: '<rect x="6" y="30" width="48" height="9"/>' })[w]).join("")}</g></svg>`;
  const opts = (list, v) => list.map(([k, t]) => `<option value="${k}" ${String(k) === String(v) ? "selected" : ""}>${esc(t)}</option>`).join("");
  function tray() {
    const o = plan.items[sel], nm = o && KINDS[o.k][0];
    return `${sel === -2 ? `<div class="pl-sel"><b>Island, ${inch(plan.island)}</b><button type="button" class="pl-text" data-p="drop">Remove</button></div>` : o ? `<div class="pl-sel"><b>${nm}</b><div><button type="button" data-p="back" aria-label="Move ${nm} left">‹</button><button type="button" data-p="on" aria-label="Move ${nm} right">›</button></div><label>Width<span class="unit" data-unit="in"><input data-f="w" autocomplete="off" aria-label="Width, in inches" value="${esc(Tools.typed(o.w))}"></span></label><label>From left<span class="unit" data-unit="in"><input data-f="s" autocomplete="off" aria-label="Distance from the left, in inches" value="${esc(Tools.typed(fromLeft(plan, o)))}"></span></label>${walls(plan).length > 1 ? `<button type="button" class="pl-text" data-p="wall">Other wall</button>` : ""}<button type="button" class="pl-text" data-p="drop">Remove</button></div>` : `<p class="pl-tip">${plan.type === "kitchen" && !plan.items.some((x) => ["base", "drawers", "upper"].includes(x.k)) ? "Now add the cabinets you want." : "Pick a piece to type its exact size or remove it."}</p>`}
      ${plan.items.length || plan.island ? `<label class="pl-pick">Pieces<select data-piece><option value="-1">Pick one to change</option>${plan.items.map((x, n) => `<option value="${n}" ${n === sel ? "selected" : ""}>${KINDS[x.k][0]}, ${inch(x.w)}${walls(plan).length > 1 ? ", " + WALLS[x.wall].toLowerCase() : ""}</option>`).join("")}${plan.island ? `<option value="-2" ${sel === -2 ? "selected" : ""}>Island, ${inch(plan.island)}</option>` : ""}</select></label>` : ""}
      <div class="pl-adds"><span>Add</span>${kindsOf(plan).filter((k) => plan.items.filter((x) => x.k === k).length < (MAX[k] || 30)).map((k) => `<button type="button" class="chip" data-add="${k}">${KINDS[k][0]}</button>`).join("")}${plan.type === "kitchen" ? `<button type="button" class="chip pl-fill" data-p="fill">Fill the empty space</button>` : ""}</div><p class="pl-msg${last ? " ok" : ""}" role="status">${esc(msg)}${last ? ` <button type="button" class="pl-text" data-p="undrop">Undo</button>` : ""}</p>`;
  }
  const look = () => { const src = Catalog.photo(Y0(plan).pic, { style: plan.style || "shaker", n: "2", mat: plan.color ? "paint" : plan.mat || "paint" }), mask = src.replace("products/", "planner/mask-").replace("-paint.", "."); return `<img src="${src}" alt="Example of this look" width="600" height="475">${plan.color ? `<i style="background:${plan.color};-webkit-mask-image:url(${mask});mask-image:url(${mask})"></i>` : ""}`; };
  function colors() {   // paint and laminate come in any color
    const list = TINTS[plan.mat], lam = plan.mat === "laminate"; if (!list) return ""; const own = plan.color && !list.some(([c]) => c === plan.color), text = `<label>${lam ? "Color or laminate you want" : "Paint name or number, if you have one"}<input data-note maxlength="120" autocomplete="off" placeholder="${lam ? "Brand, name or number" : "Brand, name or number"}" value="${esc(plan.note)}"></label>`;
    return `${lam ? text : ""}<fieldset><legend>${lam ? "Closest color, to see it in the picture" : "Paint color"}</legend><div class="pl-tints">${list.map(([c, n]) => `<button type="button" data-tint="${c}" aria-label="${n}" title="${n}" aria-pressed="${c === plan.color}" style="background:${c || Catalog.COLORS[plan.mat]}"></button>`).join("")}<label class="pl-any" aria-pressed="${!!own}" title="Any color" ${own ? `style="background:${plan.color}"` : ""}><input type="color" data-any aria-label="Any other color" value="${plan.color || Catalog.COLORS[plan.mat]}"></label></div><p class="pl-tip">${own ? "Your own color" : list.find(([c]) => c === plan.color)[1]}. The last box opens every color.</p></fieldset>${lam ? "" : text}`;
  }
  const recolor = () => { root.querySelector("#pl-pic").innerHTML = look(); for (const b of root.querySelectorAll("[data-tint]")) b.setAttribute("aria-pressed", b.dataset.tint === plan.color); const any = root.querySelector(".pl-any"), own = plan.color && !TINTS[plan.mat].some(([c]) => c === plan.color); any.setAttribute("aria-pressed", !!own); any.style.background = own ? plan.color : ""; root.querySelector(".pl-colors .pl-tip").textContent = `${own ? "Your own color" : named(TINTS[plan.mat], plan.color)}. The last box opens every color.`; draw(); };
  function remove() {   // takes out the picked piece, and offers it back
    if (sel === -2) { last = { island: plan.island }; plan.island = 0; const i = root.querySelector('[data-o="island"]'); if (i) i.value = 0; msg = "Island removed."; } else { const o = plan.items[sel]; if (!o) return; last = { o, at: sel }; plan.items.splice(sel, 1); msg = `${KINDS[o.k][0]} removed.`; } sel = -1; draw();
  }
  function unremove() { const l = last; last = null; msg = ""; if (!l) return; if (l.island) { plan.island = l.island; const i = root.querySelector('[data-o="island"]'); if (i) i.value = l.island; sel = -2; } else { plan.items.splice(l.at, 0, l.o); sel = l.at; } draw(); }
  const field = (k, label, v) => `<label class="pl-len">${label}<span class="unit" data-unit="inches"><input autocomplete="off" aria-label="${label}, in inches" data-len="${k}" value="${esc(Tools.typed(v))}"></span></label>`;
  const sizes = () => walls(plan).map((w) => field(w, plan.type === "built-in" ? "Wall width" : WALLS[w], plan.len[w])).join("") + (plan.shape === "two" ? field("across", "Between the walls", plan.len.across) : "") + field("ceil", "Ceiling height", plan.ceil) + (plan.tall ? field("tall", plan.type === "built-in" ? "Built-in height" : "Shelving height", plan.tall) : "");
  function draw() {
    const v = planView(plan, sel, true), s = root.querySelector("#pl-plan") || document.createElementNS("http://www.w3.org/2000/svg", "svg"), f = document.activeElement?.closest?.(".pl-item[data-n]")?.dataset.n;
    s.setAttribute("viewBox", v.vb.map((n) => +n.toFixed(1)).join(" ")); s.innerHTML = v.svg;
    if (held) { held.setAttribute("opacity", 0); held.setAttribute("pointer-events", "none"); held.removeAttribute("data-n"); held.removeAttribute("tabindex"); held.setAttribute("aria-hidden", "true"); s.append(held); }   // the piece a finger is on has to stay in the page, or the phone stops reporting the finger
    for (const x of root.querySelectorAll(".pl-tray")) x.innerHTML = tray(); three?.update(plan, sel); const cb = root.querySelector(".pl-clear"); if (cb) { if (plan.items.length) undo = null; cb.hidden = !plan.items.length && !undo; cb.textContent = plan.items.length ? "Clear all" : "Undo clear"; } const rm = root.querySelector(".pl-roommsg"); if (rm) rm.textContent = roomMsg; if (f !== undefined) s.querySelector(`[data-n="${f}"]`)?.focus({ preventScroll: true }); keep();
  }
  function page() {
    const Y = Y0(plan), ready = plan.type === "built-in", shapes = ready ? Object.entries(READY).map(([k, [n, pic]]) => `<button type="button" data-shape="${k}" aria-pressed="${k === plan.start}"><img src="${Catalog.photo(pic, { style: "shaker", mat: "whiteoak" })}" alt="" width="600" height="475"><span>${n}</span></button>`) : Object.entries(SHAPES).map(([k, [n]]) => `<button type="button" data-shape="${k}" aria-pressed="${k === plan.shape}">${icon(k)}<span>${n}</span></button>`);
    root.innerHTML = `<div class="page wrap plan"><div class="crumbs"><a href="#quote">Get a quote</a> / <a href="#quote-${plan.type}">${Y.name}</a> / <span>Plan your ${Y.word}</span></div><h1>Plan your ${Y.word}</h1><p class="desc">Type sizes in inches, like 96 or 96 1/2. Close is fine. We measure everything before we build.</p>
      <div class="pl"><div class="pl-a"><h2>1. ${ready ? "Start with" : "Your room"}</h2><div class="pl-room"><div class="pl-shapes${ready ? " pics" : ""}">${shapes.join("")}</div>
          <div><div class="pl-lens">${sizes()}${Y.islands ? `<label class="pl-len">Island<select data-o="island">${opts(Y.islands.map((n) => [n, n ? inch(n) + " long" : "None"]), plan.island)}</select></label>` : ""}</div><p class="pl-tip">You can change the size later. Your pieces stay where they are as long as they fit.</p><p class="pl-msg pl-roommsg" role="status"></p></div></div></div>
        <div class="pl-b"><h2>2. Build it</h2><div class="pl-stage"><div class="v3" id="pl-3d"></div><button type="button" class="pl-clear" data-p="empty"></button></div><div id="pl-flat"></div><p class="pl-how">Tap a piece, then drag it to move it. Drag anywhere else to turn the room.<span class="keys"> Press Delete to remove the one you picked.</span></p><div class="pl-tray"></div></div>
        <div class="pl-c"><h2>3. Pick the look</h2><div class="pl-look"><div id="pl-pic">${look()}</div><div><div class="woods">${Y.woods.map(([k, n]) => `<label><input type="radio" name="pl-mat" data-o="mat" value="${k}" ${plan.mat === k ? "checked" : ""}><i ${k ? `style="background:${Catalog.COLORS[k]}"` : 'class="ask-me"'}>${k ? "" : "?"}</i><span>${n}</span></label>`).join("")}</div><div class="pl-colors">${colors()}</div><label>Door and drawer style<select data-o="style">${opts(STYLES, plan.style)}</select></label>${plan.type === "bathroom" ? `<label>Vanity<select data-o="float">${opts([[0, "On the floor"], [1, "Floating"]], plan.float ? 1 : 0)}</select></label>` : ""}</div></div></div></div>
      <div class="pl-done"><button type="button" class="btn" data-p="use">Use this plan in my quote request</button><button type="button" class="pl-text" data-p="reset">Start over</button></div></div>`;
    const old = three?.kitchen, box = root.querySelector("#pl-3d"); three = null; draw(); old?.dispose(); view3d(box, plan, {   // what a tap or a drag in the 3D view does
      pick(n) { sel = n; msg = ""; last = null; draw(); }, size: (n) => plan.items[n],
      move(n, w, want) { const o = plan.items[n]; if (!o) return; const s = snap(plan, o, w, want); if (s !== null && (w !== o.wall || s !== o.s)) { o.wall = w; o.s = s; last = null; draw(); } },
    }).then((v) => { if (!box.isConnected) return; if (v) { three = v; v.update(plan, sel); return; }
      root.querySelector("#pl-flat").innerHTML = `<svg id="pl-plan" xmlns="http://www.w3.org/2000/svg" font-family="inherit" role="group" aria-label="${Y.name} from above"></svg>`; root.querySelector(".pl-how").textContent = "Drag things to where they go, or tap one to change it."; draw();   // without 3D, the flat layout takes its place
    });
  }
  function nudge(d) {   // steps along the wall, and jumps over whatever is in the way
    const o = plan.items[sel]; if (!o) return; const s = spot(plan, o, o.wall, o.s + d);
    if (s !== null && (s - o.s) * d > 0) o.s = s; else { const [lo, hi] = range(plan, o.wall), jump = blocks(plan, o, o.wall).map(([a, b]) => (d > 0 ? b : a - o.w)).filter((x) => (x - o.s) * d > 0 && x >= lo && x + o.w <= hi && spot(plan, o, o.wall, x) === eighth(x)).sort((a, b) => (a - b) * d)[0]; if (jump !== undefined) o.s = eighth(jump); }
    msg = ""; draw();
  }
  const roomForIsland = () => { const need = 96 + Y0(plan).islandD; if (plan.island && plan.shape === "two" && plan.len.across < need) plan.len.across = need; };
  const LIMIT = { ceil: [72, 180], tall: [30, 180], across: [48, 480] }, check = (el) => { const n = eighth(Tools.inches(el.value)), [lo, hi] = LIMIT[el.dataset.len] || [24, 480]; return [n >= lo && n <= hi, n, `Type a size from ${lo} to ${hi} inches.`]; };
  const at = (e) => { const s = root.querySelector("#pl-plan"), q = new DOMPoint(e.clientX, e.clientY).matrixTransform(s.getScreenCTM().inverse()); return [q.x, q.y]; };
  const stop = () => { drag = null; if (held) { held.remove(); held = null; } };
  addEventListener("keydown", (e) => {   // Delete works wherever you are on the page, except while typing in a box
    if (!root?.isConnected || e.defaultPrevented || e.target.closest?.("input:not([type=radio]), textarea, dialog")) return;
    if ((e.key === "Delete" || e.key === "Backspace") && sel !== -1) { e.preventDefault(); remove(); } else if (e.key.toLowerCase() === "z" && (e.ctrlKey || e.metaKey) && last) { e.preventDefault(); unremove(); }
  });
  addEventListener("pointerup", stop); addEventListener("pointercancel", stop);
  addEventListener("pointermove", (e) => {
    if (!drag || !root?.isConnected) return; const [x, y] = at(e), o = drag.o, far = { back: y, left: x, right: plan.len.back - x, front: depth(plan) - y };
    const near = walls(plan).slice().sort((a, b) => Math.abs(far[a]) - Math.abs(far[b]))[0], w = Math.abs(far[near]) + 10 < Math.abs(far[o.wall]) ? near : o.wall, off = w === drag.wall ? drag.off : o.w / 2, s = snap(plan, o, w, (w === "back" || w === "front" ? x : y) - off);
    if (s !== null && (w !== o.wall || s !== o.s)) { o.wall = w; o.s = s; draw(); }
  });
  function wire() {
    root.addEventListener("pointerdown", (e) => { const g = e.target.closest(".pl-item"); if (!g || e.button) return; e.preventDefault(); document.activeElement?.blur?.(); sel = +g.dataset.n; msg = ""; held = g; try { root.querySelector("#pl-plan").setPointerCapture(e.pointerId); } catch {} const o = plan.items[sel], [x, y] = at(e); drag = { o, off: (o.wall === "back" || o.wall === "front" ? x : y) - o.s, wall: o.wall }; draw(); });
    for (const k of ["touchstart", "touchmove"]) root.addEventListener(k, (e) => { if (drag || e.target.closest(".pl-item")) e.preventDefault(); }, { passive: false });   // the page stays still while something is dragged
    root.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target.matches("input[data-len], input[data-f]")) return e.target.blur();
      const g = e.target.closest(".pl-item"); if (!g) return; sel = +g.dataset.n; const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
      if (d) { e.preventDefault(); nudge(d); } else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); remove(); } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); draw(); }
    });
    root.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return; const a = b.dataset.p, o = plan.items[sel], boxes = [...root.querySelectorAll(".pl-tray")], which = Math.max(0, boxes.indexOf(b.closest(".pl-tray"))), again = (k) => boxes[which].querySelector(`[data-p="${k}"]`)?.focus({ preventScroll: true });
      if (b.dataset.shape) {
        const k = b.dataset.shape, ready = plan.type === "built-in"; if (k === (ready ? plan.start : plan.shape) && !(ready && !untouched(plan))) return;
        if (ready && !untouched(plan) && sure !== k) { sure = k; roomMsg = `${READY[k][0]} replaces what you built. Tap it again to go ahead.`; return draw(); }
        const n = ready ? starter(plan.type, k) : reshape(plan, k); for (const x of ["ceil", "tall", "island", "mat", "color", "note", "style", "float"]) n[x] = plan[x]; saved[plan.type].plan = plan = n; roomForIsland(); sel = -1; msg = ""; sure = ""; roomMsg = settle(plan); const y = scrollY; page(); scrollTo(0, y); root.querySelector(`[data-shape="${k}"]`).focus({ preventScroll: true }); return;
      }
      if (b.dataset.tint !== undefined) { plan.color = b.dataset.tint; return recolor(); }
      if (a !== "undrop") last = null; if (sure || roomMsg) { sure = ""; roomMsg = ""; }
      if (b.dataset.add) {   // goes into the first open stretch that fits, against its neighbor. Windows and doors go in the middle
        const k = b.dataset.add, full = KINDS[k][1], mid = k === "window" || k === "door"; let ok = false;
        for (const wide of [full, full * .75, full * .5].map(Math.round)) { if (ok) break; const it = { k, w: wide }, open = walls(plan).flatMap((w) => free(plan, it, w).filter(([, n]) => n >= wide - .01).map(([s, n]) => [w, s, n])).sort((x, y) => (mid ? y[2] - x[2] : 0))[0]; if (open) { const [w, s, n] = open; ok = place(plan, it, w, mid ? s + (n - wide) / 2 : s); } }
        if (ok) { sel = plan.items.length - 1; msg = ""; } else msg = `There's no room left for ${/^[aeiou]/i.test(KINDS[k][0]) ? "an" : "a"} ${KINDS[k][0].toLowerCase()}. Move, narrow or remove something first.`; draw(); boxes[which].querySelector(`[data-add="${k}"]`)?.focus({ preventScroll: true });
      }
      if (a === "empty") { if (plan.items.length) { undo = plan.items; plan.items = []; } else if (undo) { plan.items = undo; undo = null; roomMsg = settle(plan); } sel = -1; msg = ""; draw(); }
      if (a === "fill") { const n = fill(plan); sel = -1; msg = n ? "" : "There's no empty space left to fill."; draw(); again("fill"); }
      if (a === "back" || a === "on") { nudge((a === "on" ? 1 : -1) * (flip(o) ? -1 : 1)); again(a); }
      if (a === "wall") { const all = walls(plan), i0 = all.indexOf(o.wall); let ok = false; for (let i = 1; i < all.length && !ok; i++) { const w = all[(i0 + i) % all.length], s = spot(plan, o, w, plan.len[w] / 2 - o.w / 2); if (s !== null) { o.wall = w; o.s = s; ok = true; } } msg = ok ? "" : "It doesn't fit on another wall."; draw(); again("wall"); }
      if (a === "drop") return remove(); if (a === "undrop") return unremove();
      if (a === "reset") { saved[plan.type] = { plan: starter(plan.type), using: false }; plan = saved[plan.type].plan; sel = -1; undo = last = null; tints = {}; msg = roomMsg = sure = ""; page(); scrollTo(0, 0); }
      if (a === "use") { saved[plan.type].using = true; keep(); location.hash = "quote-" + plan.type; }
    });
    root.addEventListener("input", (e) => {
      const el = e.target, k = el.dataset.o; if (el.matches("[data-note]")) { plan.note = el.value.trim().slice(0, 120); return keep(); } if (el.matches("[data-any]")) { plan.color = el.value.toLowerCase(); return recolor(); }
      if (el.dataset.len) { const [ok, , m] = check(el); el.setAttribute("aria-invalid", !ok); root.querySelector(".pl-roommsg").textContent = ok ? "" : m; }
      if (k) { last = null; if (k === "mat") { tints[plan.mat] = [plan.color, plan.note]; [plan.color, plan.note] = tints[el.value] || ["", ""]; } plan[k] = k === "island" ? +el.value : k === "float" ? el.value === "1" : el.value; roomMsg = ""; if (k === "island") { roomForIsland(); const x = root.querySelector('[data-len="across"]'); if (x) x.value = Tools.typed(plan.len.across); } if (k === "mat" || k === "style") root.querySelector("#pl-pic").innerHTML = look(); if (k === "mat") root.querySelector(".pl-colors").innerHTML = colors(); if (k === "island" && sel === -2 && !plan.island) sel = -1; msg = ""; draw(); }
    });
    root.addEventListener("change", (e) => {   // on change, so typing 120 doesn't pass through 12
      const el = e.target, k = el.dataset.len; if (k || el.dataset.f) last = null; if (el.matches("[data-piece]")) { sel = +el.value; msg = ""; last = null; draw(); return root.querySelector("[data-piece]")?.focus({ preventScroll: true }); }
      if (k) { const [ok, n] = check(el); if (!ok) return; if (k === "ceil" || k === "tall") plan[k] = n; else plan.len[k] = n; const held0 = plan.items[sel]; roomMsg = settle(plan); sel = plan.items.indexOf(held0); msg = ""; draw(); }
      if (!el.dataset.f) return; const o = plan.items[sel]; if (!o) return; const n = eighth(Tools.inches(el.value)), left = fromLeft(plan, o);
      if (el.dataset.f === "w") { if (!(n >= 6 && n <= 240)) msg = "Type a width from 6 to 240 inches."; else { const old = o.w; o.w = n; const s = spot(plan, o, o.wall, flip(o) ? plan.len[o.wall] - left - n : left); if (s === null) { o.w = old; msg = "There isn't room for that width on this wall."; } else { o.s = s; msg = ""; } } }
      else if (!(n >= 0)) msg = "Type the distance in inches."; else { const want = flip(o) ? plan.len[o.wall] - n - o.w : n, s = spot(plan, o, o.wall, want); if (s !== null) o.s = s; msg = s === null || Math.abs(s - want) > .06 ? "That spot is taken, so it went to the closest open one." : ""; }
      draw();
    });
  }
  window.Planner = {
    types: Object.keys(TYPES), title: (type) => `Plan your ${TYPES[type].word}`,
    mount(el, type) { const s = load(type); s.plan ||= starter(type); plan = s.plan; sel = -1; undo = last = null; tints = {}; msg = roomMsg = sure = ""; three = null; root = document.createElement("div"); el.replaceChildren(root); wire(); page(); },
    offer(type) {   // the box at the top of the quote form
      const s = load(type), Y = TYPES[type]; return s.using ? `<div class="full pl-box has"><div>${planSvg(s.plan)}</div><div><b>Your ${Y.word} plan is attached</b><p>${esc(words(s.plan).slice(0, 1 + lens(s.plan).length).join(". "))}.</p><a href="#quote-plan-${type}">Change the plan</a><button type="button" class="pl-text" data-unplan>Remove it</button></div></div>`
        : `<div class="full pl-box"><div>${type === "built-in" ? `<img src="${Catalog.photo("bookcase", { mat: "whiteoak" })}" alt="" width="600" height="475">` : icon(Y.first)}</div><div><b>Want to plan your ${Y.word} first?</b><p>${Y.offer} It's optional.</p><a class="btn line" href="#quote-plan-${type}">Plan my ${Y.word}</a></div></div>`;
    },
    attached: (type) => { const s = Object.hasOwn(TYPES, type) && load(type); return s && s.using ? s.plan : null; }, remove(type) { load(type).using = false; keep(type); }, sent() { for (const k in TYPES) { delete saved[k]; try { sessionStorage.removeItem("cm-plan-" + k); } catch {} } },
    words, encode, decode, cabinets, planSvg, frontsHtml, picture, view3d, islandAt, starter, fill, settle, reshape, name: (p) => Y0(p).name, word: (p) => Y0(p).word, room: (p) => ({ D: depth(p), walls: walls(p), top: topOf(p) }),
  };
})();
