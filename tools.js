/* Tools tab (#tools): a job estimator and the invoice maker, behind a PIN.
   The PIN keeps website visitors out. It is not strong security, because this code is public, so never put private prices or client details in these files.
   Shop rates stay in the browser they were typed in, and can be saved to a file. */
(function () {
  const SALT = "0e54bf421425bee5dbdff66a674ec405", HASH = "b88fbd535376ff0db06e8c216d3d3f48d3ed989b9eddb78b35f88e815e9bda12", ROUNDS = 600000;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const mem = { get: (s, k) => { try { return JSON.parse(window[s].getItem(k)); } catch { return null; } }, set: (s, k, v) => { try { v === null ? window[s].removeItem(k) : window[s].setItem(k, JSON.stringify(v)); } catch {} } };
  const num = (v) => { const n = parseFloat(String(v ?? "").replace(/[$,%\s]/g, "")); return Number.isFinite(n) && n > 0 ? n : 0; };
  const money = (c) => (c / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
  const whole = (c) => (c / 100).toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

  /* ---------- what can be priced: [key, name, unit, starting rate in dollars]. Rates are built and finished, before installation ---------- */
  const EXTRAS = [["drawer", "Drawers", "each", 150], ["pullout", "Pull-out shelves", "each", 200], ["glass", "Glass doors", "each", 150], ["end", "Finished end panels", "each", 150], ["light", "Cabinet lighting", "ft", 40], ["topcrown", "Cabinet crown", "ft", 20]];
  const JOBS = [
    { k: "kitchen", name: "Kitchen", cab: true, parts: [["base", "Base cabinets", "ft", 400], ["upper", "Wall cabinets", "ft", 300], ["pantry", "Pantry and tall cabinets", "ft", 650], ["island", "Island", "ft", 550]] },
    { k: "bathroom", name: "Bathroom", cab: true, parts: [["vanity", "Vanity", "ft", 600], ["linen", "Linen cabinet", "ft", 650]] },
    { k: "built-in", name: "Built-in", cab: true, parts: [["bookcase", "Bookcase", "ft", 500], ["media", "Media wall", "ft", 650], ["mudroom", "Mudroom lockers", "ft", 600], ["bench", "Bench or window seat", "ft", 350]] },
    { k: "closet", name: "Closet", cab: true, parts: [["walkin", "Open closet system", "ft", 300], ["wardrobe", "Wardrobe with doors", "ft", 600], ["closetisland", "Closet island", "ft", 550]] },
    { k: "millwork", name: "Millwork and trim", parts: [["panel", "Wall paneling", "sq ft", 25], ["crown", "Crown moulding", "ft", 10], ["baseboard", "Baseboard", "ft", 8], ["casing", "Door and window casing", "ft", 8], ["door", "Interior doors", "each", 500]] },
    { k: "commercial", name: "Commercial", cab: true, parts: [["desk", "Reception desk", "ft", 900], ["bar", "Bar", "ft", 800], ["backbar", "Back bar or wall unit", "ft", 750], ["storecab", "Base cabinets", "ft", 400]] },
    { k: "other", name: "Something else", parts: [] },
  ];
  const MATERIALS = [["paint", "Paint grade", 0], ["melamine", "Melamine", -20], ["laminate", "Laminate", -10], ["maple", "Maple", 10], ["redoak", "Red oak", 10], ["cherry", "Cherry", 25], ["whiteoak", "White oak", 25], ["walnut", "Walnut", 40]];
  const DOORS = [["shaker", "Shaker", 0], ["slab", "Slab", 0], ["raised", "Raised panel", 10], ["inset", "Inset", 20], ["none", "No doors", 0]];
  const JOBWIDE = [["install", "Installation, % of the work", 20], ["delivery", "Delivery, each job", 250], ["removal", "Removing old cabinets, each job", 500], ["spread", "Price range, plus or minus %", 15]];
  const START = {};
  for (const p of [...JOBS.flatMap((j) => j.parts), ...EXTRAS]) START[p[0]] = p[3];
  for (const p of [...MATERIALS, ...DOORS, ...JOBWIDE]) START[p[0]] = p[2];
  const cleanRates = (d) => { const o = {}; for (const k in START) if (d && d[k] !== "" && Number.isFinite(+d[k]) && Math.abs(+d[k]) < 1e6) o[k] = +d[k]; return o; };
  let mine = cleanRates(mem.get("localStorage", "cm-rates"));
  const rate = (k) => mine[k] ?? START[k];
  const jobOf = (r) => JOBS.find((j) => j.k === r.k);
  const partsOf = (j) => [...j.parts, ...(j.cab ? EXTRAS : [])];

  /* ---------- sizes: 126, 126 1/2, 10', 10' 6 1/2" or 10.5 ft. A plain number is inches ---------- */
  function inches(s) {
    let t = String(s ?? "").trim().toLowerCase().replace(/[’′]/g, "'").replace(/[”″]|''/g, '"').replace(/,/g, "").replace(/\s*(feet|foot|ft)\.?/g, "'").replace(/\s*(inches|inch|in)\.?/g, '"');
    if (!t) return 0;
    const N = String.raw`(\d+(?:\.\d+)?|\.\d+)?(?:[\s-]*(\d+)\/(\d+))?`, m = t.match(new RegExp(`^(?:(\\d+(?:\\.\\d+)?|\\.\\d+)\\s*'\\s*-?\\s*)?${N}\\s*"?$`)); if (!m) return NaN;
    let [, f, w, a, b] = m; if (b && !+b) return NaN;
    if (a && w && !/[\s-]\d+\/\d+\s*"?$/.test(t)) { w = undefined; a = t.match(/(\d+)\/\d+\s*"?$/)[1]; }   // 1/2 or 11/16 with no whole number in front
    return +(f || 0) * 12 + +(w || 0) + (a ? a / b : 0);
  }
  const feet = (n) => { let r = Math.round(n * 16) / 16; const f = Math.floor(r / 12); r -= f * 12; const w = Math.floor(r); let a = Math.round((r - w) * 16), b = 16; while (a && a % 2 === 0) { a /= 2; b /= 2; } const i = [w || (a ? "" : 0), a ? `${a}/${b}` : ""].filter((x) => x !== "").join(" "); return !f ? `${i} in` : r ? `${f} ft ${i} in` : `${f} ft`; };
  const read = (unit, v) => { if (!String(v ?? "").trim()) return 0; if (unit === "ft") return inches(v) / 12; const s = String(v).replace(/,/g, "").trim(); return /^(\d+(\.\d+)?|\.\d+)$/.test(s) ? +s : NaN; };

  /* ---------- the sums, in whole cents ---------- */
  let est = null;
  const blank = () => ({ rooms: [], install: true, delivery: true, removal: false, discount: "", tax: "" });
  const room = (k) => ({ k, label: "", mat: "paint", style: k === "closet" ? "none" : "shaker", q: {}, what: "", price: "" });
  function price(r, p) {
    const j = jobOf(r), q = read(p[2], r.q[p[0]]); if (!q) return q;   // 0 or not readable
    const main = j.parts.includes(p), up = main ? 1 + (rate(r.mat) + (j.cab ? rate(r.style) : 0)) / 100 : 1;
    return Math.round(q * rate(p[0]) * up * 100);
  }
  const roomTotal = (r) => r.k === "other" ? Math.round(num(r.price) * 100) : partsOf(jobOf(r)).reduce((n, p) => n + (price(r, p) || 0), 0);
  function totals() {
    const work = est.rooms.reduce((n, r) => n + roomTotal(r), 0), install = est.install ? Math.round(work * rate("install") / 100) : 0, delivery = est.delivery && work ? Math.round(rate("delivery") * 100) : 0, removal = est.removal && work ? Math.round(rate("removal") * 100) : 0;
    const before = work + install + delivery + removal, off = Math.round(before * Math.min(100, num(est.discount)) / 100), sub = before - off, tax = Math.round(sub * num(est.tax) / 100), total = sub + tax, s = Math.min(90, Math.max(0, rate("spread"))) / 100, near = (c) => Math.round(c / 10000) * 10000;
    return { work, install, delivery, removal, off, tax, total, low: near(total * (1 - s)), high: near(total * (1 + s)) };
  }

  /* ---------- the estimator page ---------- */
  let root = null, site = {}, ratesOpen = false;
  const pct = (n) => n ? ` (${n > 0 ? "+" : ""}${n}%)` : "";
  const pickList = (n, key, label, list) => `<label>${label}<select data-r="${n}" data-f="${key}">${list.map(([k, t]) => `<option value="${k}" ${est.rooms[n][key] === k ? "selected" : ""}>${t}${pct(rate(k))}</option>`).join("")}</select></label>`;
  const hint = (r, p) => { const q = read(p[2], r.q[p[0]]), c = price(r, p); if (Number.isNaN(q)) return p[2] === "ft" ? `Type it like 126 or 10' 6"` : "Type a number"; return q ? `${p[2] === "ft" ? feet(q * 12) + ", " : ""}${money(c)}` : ""; };
  const measure = (r, n, p) => `<label>${p[1]}<input data-r="${n}" data-q="${p[0]}" ${p[2] === "ft" ? "" : 'inputmode="decimal"'} autocomplete="off" placeholder="${p[2] === "ft" ? "Inches" : p[2] === "each" ? "How many" : "Square feet"}" value="${esc(r.q[p[0]])}"><small data-h="${n}-${p[0]}" class="${Number.isNaN(read(p[2], r.q[p[0]])) ? "bad" : ""}">${hint(r, p)}</small></label>`;
  function roomCard(r, n) {
    const j = jobOf(r), top = `<div class="est-top"><h2>${j.name}</h2><b data-t="${n}">${money(roomTotal(r))}</b><button type="button" data-do="remove" data-r="${n}" aria-label="Remove ${j.name}">×</button></div>`;
    if (r.k === "other") return `<section class="est-room">${top}<div class="est-grid two"><label>What is it?<input data-r="${n}" data-f="what" placeholder="e.g. Dining table, repair" value="${esc(r.what)}"></label><label>Your price<input data-r="${n}" data-f="price" inputmode="decimal" placeholder="0.00" value="${esc(r.price)}"></label></div></section>`;
    return `<section class="est-room">${top}<div class="est-grid"><label>Room name<input data-r="${n}" data-f="label" placeholder="Optional" value="${esc(r.label)}"></label>${pickList(n, "mat", "Material", MATERIALS)}${j.cab ? pickList(n, "style", "Doors", DOORS) : ""}</div>
      <div class="est-grid">${j.parts.map((p) => measure(r, n, p)).join("")}</div>${j.cab ? `<h3>Extras</h3><div class="est-grid">${EXTRAS.map((p) => measure(r, n, p)).join("")}</div>` : ""}</section>`;
  }
  const sums = () => {
    const t = totals(), line = (k, c, show) => show ? `<div><span>${k}</span><b>${money(c)}</b></div>` : "";
    return `${line("Work", t.work, true)}${line("Installation", t.install, est.install)}${line("Delivery", t.delivery, est.delivery)}${line("Removal", t.removal, est.removal)}${line("Discount", -t.off, t.off)}${line("Sales tax", t.tax, t.tax)}<div class="due"><span>Total</span><b>${money(t.total)}</b></div>${t.total ? `<p>Rough range to tell the client: <b>${whole(t.low)} to ${whole(t.high)}</b></p>` : ""}`;
  };
  const rateBox = ([k, name], unit, starting) => `<label>${name}${unit ? `, ${unit}` : ""}<input data-rate="${k}" inputmode="${starting < 0 ? "text" : "decimal"}" autocomplete="off" value="${rate(k)}"></label>`;
  const ratesHtml = () => `<details class="est-rates" ${ratesOpen ? "open" : ""}><summary>Shop rates</summary><p>These are starting numbers. Change them to what the shop charges. Rates cover building and finishing. Installation is added at the end. Changes stay on this device only, so save a file to use them on another one.</p>
    <div class="inv-bar"><button type="button" class="btn line" data-do="rates-save">Save rates to a file</button><button type="button" class="btn line" data-do="rates-open">Open a rates file</button><button type="button" class="btn line" data-do="rates-reset">Back to starting rates</button><span id="rate-note" role="status"></span></div>
    ${JOBS.filter((j) => j.parts.length).map((j) => `<h3>${j.name}</h3><div class="est-grid">${j.parts.map((p) => rateBox(p, "$ per " + (p[2] === "ft" ? "foot" : p[2] === "each" ? "piece" : p[2]))).join("")}</div>`).join("")}
    <h3>Extras</h3><div class="est-grid">${EXTRAS.map((p) => rateBox(p, "$ per " + (p[2] === "ft" ? "foot" : "piece"))).join("")}</div>
    <h3>Materials, % added</h3><div class="est-grid">${MATERIALS.map((p) => rateBox(p, "", p[2])).join("")}</div><h3>Doors, % added</h3><div class="est-grid">${DOORS.map((p) => rateBox(p, "", p[2])).join("")}</div><h3>Whole job</h3><div class="est-grid">${JOBWIDE.map((p) => rateBox(p, "")).join("")}</div></details>`;
  const tick = (k, label) => `<label class="tick"><input type="checkbox" data-job="${k}" ${est[k] ? "checked" : ""}>${label}</label>`;
  function draw() {
    root.innerHTML = `<h1>Job estimator</h1><p class="desc">Add each part of the job and type the sizes in inches, or like 10' 6". Measure cabinets along the wall.</p>
      <div class="est"><div><h2 class="est-ask">${est.rooms.length ? "Add another" : "What are you pricing?"}</h2><div class="chips est-add">${JOBS.map((j) => `<button type="button" class="chip" data-do="add" data-k="${j.k}">+ ${j.name}</button>`).join("")}</div>
        ${est.rooms.map(roomCard).join("")}${ratesHtml()}</div>
      <aside class="est-sum" id="est-sum"><h2>Estimate</h2><div class="est-ticks">${tick("install", "Installation")}${tick("delivery", "Delivery")}${tick("removal", "Remove old cabinets")}</div>
        <div class="inv-two"><label>Discount %<input data-job="discount" inputmode="decimal" placeholder="0" value="${esc(est.discount)}"></label><label>Sales tax %<input data-job="tax" inputmode="decimal" placeholder="0" value="${esc(est.tax)}"></label></div>
        <div class="inv-sums" id="est-sums">${sums()}</div>
        <div class="est-go"><button type="button" class="btn" data-do="Estimate">Make an estimate for the client</button><button type="button" class="btn line" data-do="Invoice">Make an invoice</button><button type="button" class="btn line" data-do="clear">Start over</button><span id="est-note" role="status"></span></div></aside></div>
      <button type="button" class="est-float" data-do="jump"><span>Total</span><b id="est-float">${money(totals().total)}</b></button>`;
  }
  const keep = () => mem.set("sessionStorage", "cm-estimate", est);
  function refresh() {
    root.querySelector("#est-sums").innerHTML = sums(); root.querySelector("#est-float").textContent = money(totals().total);
    est.rooms.forEach((r, n) => { root.querySelector(`[data-t="${n}"]`).textContent = money(roomTotal(r)); if (r.k !== "other") for (const p of partsOf(jobOf(r))) { const h = root.querySelector(`[data-h="${n}-${p[0]}"]`); h.textContent = hint(r, p); h.classList.toggle("bad", Number.isNaN(read(p[2], r.q[p[0]]))); } });
    keep();
  }
  const tell = (id, m, err) => { const n = root.querySelector(id); n.textContent = m; n.classList.toggle("bad", !!err); };

  /* ---------- turn the numbers into an estimate or an invoice ---------- */
  function lines() {
    const t = totals(), out = [], add = (what, c) => out.push({ what, qty: "1", price: (c / 100).toFixed(2) });
    for (const r of est.rooms) {
      const c = roomTotal(r), j = jobOf(r); if (!c) continue;
      if (r.k === "other") { add(r.what.trim() || "Custom work", c); continue; }
      const mat = MATERIALS.find((m) => m[0] === r.mat)[1], door = DOORS.find((d) => d[0] === r.style)[1];
      const list = partsOf(j).filter((p) => price(r, p)).map((p) => { const q = read(p[2], r.q[p[0]]); return `${p[1]}: ${p[2] === "ft" ? feet(q * 12) : p[2] === "each" ? q : q + " sq ft"}`; });
      add(`${r.label.trim() || j.name}\n${mat}${j.cab && r.style !== "none" ? `, ${door.toLowerCase()} doors` : ""}\n${list.join("\n")}`, c);
    }
    if (t.install) add("Installation", t.install); if (t.delivery) add("Delivery", t.delivery); if (t.removal) add("Removing old cabinets", t.removal); if (t.off) add(`Discount (${num(est.discount)}%)`, -t.off);
    return out;
  }
  function send(kind, force) {
    const bad = root.querySelector("small.bad"); if (bad) { bad.parentElement.querySelector("input").focus(); return tell("#est-note", "Fix the size marked in red first.", true); }
    if (!totals().total) return tell("#est-note", "Add a job and its sizes first.", true);
    if (!Invoice.from({ kind, items: lines(), tax: String(num(est.tax) || "") }, site, force)) { const n = root.querySelector("#est-note"); n.classList.remove("bad"); n.innerHTML = `The invoice maker has work that isn't saved. <button type="button" class="btn line" data-do="${kind}" data-force="1">Replace it</button> <a href="#tools-invoice">Go and save it</a>`; return; }
    location.hash = "tools-invoice";
  }
  function saveRates() { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ creativeMillworkRates: 1, ...START, ...mine }, null, 1)], { type: "application/json" })); a.download = "Creative Millwork rates.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); tell("#rate-note", "Rates file saved"); }
  function openRates() {
    const i = document.createElement("input"); i.type = "file"; i.accept = ".json,application/json"; i.onchange = async () => {
      try { const d = JSON.parse(await i.files[0].text()); if (!d.creativeMillworkRates) throw 0; mine = cleanRates(d); mem.set("localStorage", "cm-rates", mine); ratesOpen = true; draw(); tell("#rate-note", "Rates loaded"); } catch { tell("#rate-note", "That isn't a rates file from this page.", true); }
    }; i.click();
  }
  function onInput(e) {
    const el = e.target, d = el.dataset;
    if (d.rate) { const s = el.value.replace(/[$,%\s]/g, ""), ok = /^-?(\d+(\.\d*)?|\.\d+)$/.test(s) && (START[d.rate] < 0 || MATERIALS.concat(DOORS).some((m) => m[0] === d.rate) || +s >= 0); el.setAttribute("aria-invalid", !ok); if (ok) { mine[d.rate] = +s; mem.set("localStorage", "cm-rates", mine); for (const o of root.querySelectorAll(`option[value="${d.rate}"]`)) o.textContent = MATERIALS.concat(DOORS).find((m) => m[0] === d.rate)[1] + pct(+s); } }
    else if (d.job) est[d.job] = el.type === "checkbox" ? el.checked : el.value;
    else if (d.q) est.rooms[+d.r].q[d.q] = el.value;
    else if (d.f) est.rooms[+d.r][d.f] = el.value;
    else return;
    refresh();
  }
  function onClick(e) {
    const b = e.target.closest("[data-do]"); if (!b) return; const a = b.dataset.do;
    if (a === "add") { est.rooms.push(room(b.dataset.k)); keep(); draw(); const c = [...root.querySelectorAll(".est-room")].pop(); c.scrollIntoView({ block: "start" }); c.querySelector(b.dataset.k === "other" ? "input" : "[data-q]").focus({ preventScroll: true }); }
    if (a === "remove") { est.rooms.splice(+b.dataset.r, 1); keep(); draw(); }
    if (a === "clear") { est = blank(); keep(); draw(); scrollTo(0, 0); }
    if (a === "jump") root.querySelector("#est-sum").scrollIntoView({ block: "start" });
    if (a === "Estimate" || a === "Invoice") send(a, !!b.dataset.force);
    if (a === "rates-save") saveRates();
    if (a === "rates-open") openRates();
    if (a === "rates-reset") { mine = {}; mem.set("localStorage", "cm-rates", null); ratesOpen = true; draw(); tell("#rate-note", "Starting rates are back"); }
  }

  /* ---------- the PIN ---------- */
  const isOpen = () => mem.get("sessionStorage", "cm-tools") === HASH || opened;
  let opened = false;
  async function check(pin) {
    const hex = (s) => Uint8Array.from(s.match(/../g), (x) => parseInt(x, 16)), key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: hex(SALT), iterations: ROUNDS, hash: "SHA-256" }, key, 256));
    return [...bits].map((x) => x.toString(16).padStart(2, "0")).join("") === HASH;
  }
  function gate(el, go) {
    el.innerHTML = `<div class="page wrap pin"><h1>Tools</h1><p class="desc">For Creative Millwork only. Enter the PIN to open the tools.</p><form class="pin-form" novalidate><label>PIN<input type="password" inputmode="numeric" maxlength="4" autocomplete="off" autofocus></label><button class="btn">Open tools</button><p role="status"></p></form></div>`;
    const f = el.querySelector("form"), i = f.querySelector("input"), n = f.querySelector("p"), b = f.querySelector("button"); let busy = false; i.focus({ preventScroll: true });
    const go1 = async () => {
      if (busy) return; const pin = i.value.trim(); if (!/^\d{4}$/.test(pin)) { n.textContent = "Enter the 4-digit PIN."; return; }
      busy = b.disabled = true; n.textContent = "Checking"; let ok = false;
      try { ok = await check(pin); } catch { n.textContent = "This browser can't check the PIN. Try a newer one."; busy = b.disabled = false; return; }
      busy = b.disabled = false; if (ok) { opened = true; mem.set("sessionStorage", "cm-tools", HASH); if (f.isConnected) go(); } else { i.value = ""; n.textContent = "That PIN isn't right. Try again."; i.focus(); }
    };
    f.onsubmit = (e) => { e.preventDefault(); go1(); }; i.oninput = () => { n.textContent = ""; if (i.value.length === 4) go1(); };
  }
  /* every tool has its own page. To add one, add a line here: the address is #tools-<key> */
  const LIST = [
    { key: "estimator", name: "Job estimator", text: "Price a job from its sizes, material and extras.", open: (box, s) => openEstimator(box, s) },
    { key: "invoice", name: "Invoice maker", text: "Fill in, save and print invoices and estimates.", open: (box, s) => Invoice.mount(box, s) },
  ];
  window.Tools = {
    title: (tab) => LIST.find((t) => "-" + t.key === tab)?.name || "Tools",
    mount(el, s, tab) {
      site = s; if (!isOpen()) return gate(el, () => this.mount(el, s, tab));
      const tool = LIST.find((t) => "-" + t.key === tab);
      el.innerHTML = `<div class="page wrap inv"><div class="tool-top">${tool ? `<div class="crumbs"><a href="#tools">Tools</a> / <span>${tool.name}</span></div>` : ""}<button type="button">Lock</button></div><div></div></div>`;
      el.querySelector(".tool-top button").onclick = () => { opened = false; mem.set("sessionStorage", "cm-tools", null); this.mount(el, s, tab); };
      const box = el.querySelector(".page > div:last-child"); if (tool) return tool.open(box, s);
      box.innerHTML = `<h1>Tools</h1><p class="desc">Pick a tool to open it.</p><div class="tool-list">${LIST.map((t) => `<a href="#tools-${t.key}"><h2>${t.name}</h2><p>${t.text}</p></a>`).join("")}</div>`;
    },
  };
  function openEstimator(box) {
      if (!est) { est = blank(); const d = mem.get("sessionStorage", "cm-estimate"); if (d && Array.isArray(d.rooms)) { est = { ...est, ...d }; est.rooms = d.rooms.filter((r) => JOBS.some((j) => j.k === r.k)).map((r) => ({ ...room(r.k), ...r, q: { ...r.q } })); } }
      root = box; root.addEventListener("input", onInput); root.addEventListener("click", onClick); root.addEventListener("toggle", (e) => { if (e.target.matches(".est-rates")) ratesOpen = e.target.open; }, true); draw();
  }
})();
