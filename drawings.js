/* Cabinet drawings. Units are inches, measured up from the floor.
   mode "line" = shop drawing, mode "built" = finished piece. Used until real photos are added. */
(function () {
  const pieces = (floor) => {
    const o = [];
    const rect = (x, y, w, h, c) => o.push(`<rect x="${x}" y="${+(floor - y - h).toFixed(2)}" width="${w}" height="${h}" class="${c}"/>`);
    const line = (x1, y1, x2, y2, c = "") => o.push(`<path d="M${x1} ${floor - y1}L${x2} ${floor - y2}" class="${c}"/>`);
    const door = (x, y, w, h, hinge = "l", m = "p", pull = "low") => {
      const s = Math.min(2.6, w / 5, h / 5);
      rect(x, y, w, h, m); rect(x + s, y + s, w - 2 * s, h - 2 * s, m + " in");
      const a = hinge === "l" ? x : x + w, b = hinge === "l" ? x + w : x, f = (n) => floor - n;
      o.push(`<path class="swing" d="M${b} ${f(y + h)}L${a} ${f(y + h / 2)}L${b} ${f(y)}"/>`);
      const px = hinge === "l" ? x + w - 1.7 : x + 1.1, py = pull === "low" ? y + 3 : pull === "mid" ? y + h / 2 - 5 : y + h - 8;
      rect(px, py, .6, pull === "mid" ? 10 : 5, "pull");
    };
    const pair = (x, y, w, h, m, pull) => { door(x, y, w / 2, h, "l", m, pull); door(x + w / 2, y, w / 2, h, "r", m, pull); };
    const drawer = (x, y, w, h, m = "p") => { const s = Math.min(1.8, h / 5); rect(x, y, w, h, m); rect(x + s, y + s, w - 2 * s, h - 2 * s, m + " in"); const l = Math.min(8, w / 3); rect(x + w / 2 - l / 2, y + h / 2 - .3, l, .6, "pull"); };
    const drawers = (x, y, w, hs, m) => { for (const h of hs) { drawer(x, y, w, h, m); y += h; } };
    const kick = (x, w) => rect(x, 0, w, 4, "kick");
    const books = (x, y, w, h, seed = 1) => { let n = seed; const cs = ["b1", "b2", "b3", "b4"]; let c = x; while (c < x + w) { n = (n * 7 + 3) % 23; const t = 1.2 + (n % 5) * .35; if (c + t > x + w) break; rect(+c.toFixed(2), y, t, h * (.72 + (n % 4) * .08), "obj " + cs[n % 4]); c += t; } };
    const vase = (x, y, h = 7) => { const f = floor - y; o.push(`<path class="obj b3" d="M${x} ${f}q-2.6 ${-h * .5} -.7 ${-h}h3.4q1.9 ${h * .5} -.7 ${h}z"/><path class="obj stem" d="M${x + 1} ${f - h}q-1 -5 -4 -8M${x + 1} ${f - h}q0 -6 1 -11M${x + 1} ${f - h}q2 -5 5 -7"/>`); };
    const shelf = (x, y, w, m = "o") => rect(x, y, w, 1, m);
    const text = (x, y, s) => o.push(`<text x="${x}" y="${floor - y}">${s}</text>`);
    const dim = (xs, y) => { line(xs[0], y, xs[xs.length - 1], y, "dim"); xs.forEach((x) => { line(x, y - 2, x, y + 2, "dim"); line(x - 1, y - 1, x + 1, y + 1, "dim"); }); for (let i = 1; i < xs.length; i++) text((xs[i] + xs[i - 1]) / 2, y + 1.2, xs[i] - xs[i - 1] + '"'); };
    return { o, rect, line, door, pair, drawer, drawers, kick, books, vase, shelf, dim, text };
  };
  const room = (d, w, h) => { d.rect(0, 0, w, h, "wall"); d.rect(0, -30, w, 30, "floor"); d.line(0, 0, w, 0, "base"); };

  const SCENES = {
    hero(d) {
      room(d, 290, 130);
      d.rect(86, 36, 150, 18, "tile");
      for (let y = 39; y < 54; y += 3) d.line(86, y, 236, y, "grout");
      d.rect(170, 54, 36, 14, "tile");
      // pantry and panelled fridge
      d.kick(14, 72); d.pair(14, 4, 36, 68, "p", "mid"); d.pair(14, 72, 36, 24, "p");
      d.door(50, 34, 36, 38, "l", "p", "low"); d.drawer(50, 4, 36, 30); d.pair(50, 72, 36, 24, "p");
      // base run
      d.kick(86, 150);
      d.drawers(86, 4, 24, [12, 12, 6.5]); d.pair(110, 4, 36, 24, "p", "top"); d.drawer(110, 28, 36, 6.5);
      d.door(146, 4, 24, 30.5, "l", "p", "top");
      d.rect(170, 2, 36, 33, "steel"); d.rect(173, 7, 30, 17, "glass dark"); d.rect(173, 25.5, 30, .8, "pull");
      for (let i = 0; i < 6; i++) d.rect(173.5 + i * 5.4, 29.5, 2, 2, "pull");
      d.drawers(206, 4, 30, [12, 12, 6.5]);
      d.rect(85.5, 34.5, 84.5, 1.5, "stone"); d.rect(206, 34.5, 30.5, 1.5, "stone"); d.rect(170, 35, 36, 1, "pull");
      // window over the sink
      d.rect(112, 44, 32, 46, "trim"); d.rect(114.5, 47, 27, 41, "glass"); d.line(128, 47, 128, 88, "mull"); d.line(114.5, 68, 141.5, 68, "mull"); d.rect(110.5, 42.5, 35, 2, "trim");
      d.o.push('<path class="tap" d="M128 77v-13q0 -4 4 -4t4 4v2"/>');
      // uppers and hood
      d.door(86, 54, 24, 42, "l"); d.door(146, 54, 24, 42, "r"); d.pair(206, 54, 30, 42, "p");
      d.rect(170, 68, 36, 5, "o"); d.o.push('<path class="o" d="M172 43L177 20H199L204 43z"/>');
      // oak bookcase
      d.kick(236, 40); d.pair(236, 4, 40, 28, "o", "top"); d.rect(236, 32, 40, 64, "o"); d.rect(238, 34, 36, 60, "o back");
      [48, 63, 78].forEach((y) => d.shelf(238, y, 36));
      d.books(239, 34, 20, 11, 4); d.vase(268, 34.9, 6); d.vase(243, 49.9, 5); d.books(253, 49, 20, 11, 9); d.books(239, 64, 26, 11, 13); d.books(250, 79, 23, 11, 6);
      d.rect(12, 96, 266, 4, "p"); d.line(12, 97.6, 278, 97.6); d.line(11.5, 98.8, 278.5, 98.8); d.rect(11, 100, 268, 1.5, "p");
      d.vase(92, 38, 6); d.rect(221.5, 39.2, 7, 8.4, "obj b3"); d.rect(214, 39.4, 9, 12.8, "obj o");
      d.dim([14, 50, 86, 110, 146, 170, 206, 236, 276], -8);
    },
    kitchen(d) {
      room(d, 120, 90); d.rect(6, 36, 108, 16, "tile"); d.kick(6, 108);
      d.drawers(6, 4, 30, [12, 12, 6.5]); d.rect(36, 2, 30, 33, "steel"); d.rect(39, 7, 24, 17, "glass dark"); d.rect(39, 26, 24, .8, "pull"); d.pair(66, 4, 48, 30.5, "p", "top");
      d.rect(5, 34.5, 110, 1.5, "stone"); d.pair(6, 52, 30, 30, "p"); d.o.push('<path class="o" d="M36 26L42 0H60L66 26z"/>'); d.rect(36, 52, 30, 4, "o"); d.pair(66, 52, 48, 30, "p"); d.vase(100, 36, 6);
    },
    island(d) { room(d, 120, 90); d.kick(18, 84); d.drawers(18, 4, 28, [12, 12, 6.5], "o"); d.pair(46, 4, 28, 30.5, "o", "top"); d.drawers(74, 4, 28, [12, 12, 6.5], "o"); d.rect(13, 34.5, 94, 2.5, "stone"); d.vase(92, 37, 8); [38, 80].forEach((x) => { d.line(x, 90, x, 72, "cord"); d.o.push(`<path class="pull" d="M${x - 7} 18q7 -12 14 0z"/>`); }); },
    tall(d) { room(d, 120, 90); d.kick(24, 72); [24, 60].forEach((x) => { d.pair(x, 4, 36, 54, "p", "mid"); d.pair(x, 58, 36, 20, "p"); }); d.rect(22, 78, 76, 4, "p"); },
    vanity(d) { room(d, 120, 90); d.kick(24, 72); d.pair(24, 4, 26, 28, "p", "top"); d.drawers(50, 4, 20, [10, 10, 8]); d.pair(70, 4, 26, 28, "p", "top"); d.rect(22, 32, 76, 2, "stone"); [37, 83].forEach((x) => { d.rect(x - 10, 44, 20, 32, "o"); d.rect(x - 8, 46, 16, 28, "glass"); d.o.push(`<path class="tap" d="M${x} 50v-7q0 -3 3 -3"/>`); }); d.rect(59, 60, 2, 9, "pull"); d.vase(59, 34, 5); },
    shelves(d) { room(d, 120, 90); d.kick(8, 104); [8, 42.6, 77.2].forEach((x, i) => { d.pair(x, 4, 34.6, 22, "p", "top"); d.rect(x, 26, 34.6, 54, "p"); d.rect(x + 2, 28, 30.6, 50, "p back"); [40, 53, 66].forEach((y) => d.shelf(x + 2, y, 30.6, "p")); d.books(x + 3, 28, 18, 10, 3 + i); d.books(x + 12, 41, 19, 10, 8 + i); d.vase(x + 6, 41, 4); d.books(x + 3, 54, 24, 10, 12 + i); d.vase(x + 24, 67, 3); }); d.rect(6, 80, 108, 4, "p"); },
    media(d) { room(d, 120, 90); d.kick(6, 108); for (let i = 0; i < 4; i++) d.door(6 + i * 27, 4, 27, 18, i % 2 ? "r" : "l", "p", "top"); d.rect(5, 22, 110, 1.6, "o"); d.rect(32, 32, 56, 32, "tv"); [6, 92].forEach((x, i) => { d.rect(x, 23.6, 22, 56.4, "p"); d.rect(x + 1.6, 25, 18.8, 53.5, "p back"); [42, 60].forEach((y) => d.shelf(x + 1.6, y, 18.8, "o")); d.books(x + 3, 25.2, 15, 12, 4 + i); d.vase(x + 9, 43, 6); d.books(x + 3, 61, 15, 12, 11 + i); }); d.rect(6, 80, 108, 4, "p"); },
    closet(d) { room(d, 120, 90); d.rect(6, 0, 108, 82, "o"); [[8, 34], [44, 32], [78, 34]].forEach(([x, w]) => d.rect(x, 4, w, 76, "o back")); d.shelf(8, 68, 34); d.shelf(78, 68, 34); d.shelf(78, 36, 34); d.line(8, 64, 42, 64, "rod"); d.line(78, 64, 112, 64, "rod"); d.line(78, 32, 112, 32, "rod"); const c = ["b1", "b2", "b3", "b4"]; for (let i = 0; i < 9; i++) d.rect(10 + i * 3.4, 22 + (i % 3) * 5, 2.9, 41 - (i % 3) * 5, "obj " + c[i % 4]); for (let i = 0; i < 9; i++) { d.rect(80 + i * 3.4, 41 + (i % 2) * 3, 2.9, 22 - (i % 2) * 3, "obj " + c[(i + 1) % 4]); d.rect(80 + i * 3.4, 10 + (i % 3) * 2, 2.9, 21 - (i % 3) * 2, "obj " + c[(i + 2) % 4]); } d.drawers(44, 4, 32, [10, 10, 9, 8], "o"); [54, 67].forEach((y) => d.shelf(44, y, 32)); d.vase(50, 41, 5); d.rect(60, 41, 11, 7, "obj b1"); d.rect(47, 55, 12, 6, "obj b2"); },
    panel(d) { room(d, 120, 90); d.rect(0, 0, 74, 46, "p"); for (let i = 0; i < 3; i++) d.rect(5 + i * 23, 10, 18, 30, "p in"); d.rect(0, 46, 74, 2.5, "p"); d.rect(0, 0, 74, 6, "p"); d.rect(74, 0, 42, 86, "trim"); d.rect(79, 0, 32, 81, "o"); d.rect(83, 44, 24, 32, "o in"); d.rect(83, 7, 24, 30, "o in"); d.rect(81, 39, 1.6, 5, "pull"); d.rect(18, 56, 30, 20, "trim"); d.rect(20, 58, 26, 16, "glass"); },
    desk(d) { room(d, 120, 90); d.rect(4, 24, 112, 66, "o back"); for (let x = 8; x < 116; x += 4) d.line(x, 24, x, 90, "slat"); d.rect(14, 0, 92, 40, "p"); for (let i = 0; i < 4; i++) d.rect(18 + i * 21.5, 6, 19.5, 28, "p in"); d.rect(11, 40, 98, 3, "stone"); d.rect(66, 43, 15, 10, "tv"); d.vase(28, 43, 7); d.rect(14, 0, 92, 3, "kick"); },
    bar(d) { room(d, 120, 90); [8, 60].forEach((x, i) => { d.rect(x, 48, 52, 34, "o"); d.rect(x + 2, 50, 48, 30, "o back"); d.shelf(x + 2, 64, 48); for (let j = 0; j < 9; j++) { d.rect(x + 5 + j * 5, 50, 2.4, 9 + (j + i) % 3, "obj b" + (1 + (j + i) % 4)); d.rect(x + 5 + j * 5, 65, 2.4, 8 + (j * 2 + i) % 4, "obj b" + (1 + (j * 3 + i) % 4)); } }); d.rect(8, 0, 104, 38, "p"); for (let i = 0; i < 5; i++) d.rect(12 + i * 20, 7, 17, 26, "p in"); d.rect(5, 38, 110, 3, "stone"); d.line(8, 5, 112, 5, "rod"); },
  };
  const MATCH = [[/island/i, "island"], [/pantr|linen|tall|wardrobe|mudroom|locker|laundry/i, "tall"], [/bath|vanit/i, "vanity"], [/media|tv|entertain|fireplace/i, "media"], [/closet|dressing/i, "closet"], [/recept|desk|office|commerc|retail|store/i, "desk"], [/bar|restaurant|wine|coffee/i, "bar"], [/panel|trim|mould|mold|door|wainscot|millwork/i, "panel"], [/kitchen|cabinet/i, "kitchen"], [/./, "shelves"]];
  window.Drawings = {
    svg(name, mode) {
      const hero = name === "hero", floor = hero ? 116 : 84, d = pieces(floor);
      SCENES[name](d);
      return `<svg class="dw ${mode}" viewBox="0 0 ${hero ? "290 130" : "120 90"}" preserveAspectRatio="xMidY${hero ? "Max" : "Mid"} slice" aria-hidden="true">${d.o.join("")}</svg>`;
    },
    pick: (name) => MATCH.find(([re]) => re.test(name))[1],
  };
})();
