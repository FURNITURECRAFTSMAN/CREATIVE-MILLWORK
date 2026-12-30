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

  /* ---------- the products are in catalog.js. Rates are built and finished, before installation ---------- */
  const { GROUPS, PRODUCTS, COLORS } = window.Catalog;
  const MATERIALS = [["paint", "Paint grade", 0], ["melamine", "Melamine", -20], ["laminate", "Laminate", -10], ["maple", "Maple", 10], ["redoak", "Red oak", 10], ["cherry", "Cherry", 25], ["whiteoak", "White oak", 25], ["walnut", "Walnut", 40]];
  const DOORS = [["shaker", "Shaker", 0], ["slab", "Slab", 0], ["raised", "Raised panel", 10], ["inset", "Inset", 20]];
  const JOBWIDE = [["second", "Second door on a cabinet, $", 50], ["install", "Installation, % of the work", 20], ["delivery", "Delivery, each job", 150], ["removal", "Removing old cabinets, each job", 300], ["minwidth", "Smallest cabinet width charged, inches", 18], ["spread", "Price range, plus or minus %", 15], ["taxrate", "Sales tax %", 6.625]];
  const START = {};
  for (const p of PRODUCTS) START[p.key] = p.rate; START.adjust = 0;   // adjust moves every price up or down together
  for (const p of [...MATERIALS, ...DOORS, ...JOBWIDE]) START[p[0]] = p[2];
  const cleanRates = (d) => { const o = {}; for (const k in START) if (d && d[k] !== "" && Number.isFinite(+d[k]) && Math.abs(+d[k]) < 1e6) o[k] = +d[k]; return o; };
  let mine = cleanRates(mem.get("localStorage", "cm-rates"));
  const rate = (k) => mine[k] ?? START[k];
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
  const short = (n) => feet(n).replace(/^(\d+) ft(?: (.*) in)?$/, (_, f, r) => { const [w, q] = String(r || 0).split(" "); return /\//.test(w) ? `${f * 12} ${w}` : `${f * 12 + +w}${q ? " " + q : ""}`; }).replace(/ in$/, "") + '"';   // cabinets are talked about in inches only
  const typed = (n) => short(n).slice(0, -1);

  /* ---------- the sums, in whole cents ---------- */
  const product = (k) => PRODUCTS.find((p) => p.key === k);
  const SIZES = { cab: [["w", "Width"], ["h", "Height"], ["d", "Depth"]], area: [["w", "Width"], ["h", "Height"]], each: [["w", "Width"], ["h", "Height"]], len: [["w", "Length"]] };
  const sizesOf = (it) => (it.p === "custom" ? [] : SIZES[product(it.p).how]);
  const badSize = (it, k) => !(inches(it[k]) > 0 && inches(it[k]) <= 2400);
  const qty = (it) => (/^\d{1,3}$/.test(String(it.qty).trim()) ? +it.qty : 0);
  function each(it) {   // price of one, or NaN when a size can't be read
    if (it.p === "custom") return Math.round(num(it.price) * 100);
    const p = product(it.p), up = (1 + (rate(it.mat) + (p.plain ? 0 : rate(it.style))) / 100) * Math.max(0, 1 + rate("adjust") / 100), two = p.doors && it.n === "2"; if (sizesOf(it).some(([k]) => badSize(it, k))) return NaN;
    const w = inches(it.w), h = inches(it.h), d = inches(it.d), r = rate(p.key) * 100 * up;
    if (p.how === "each") return Math.round(r * (two ? 2 : 1)); if (p.how === "len") return Math.round(r * w / 12); if (p.how === "area") return Math.round(r * w * h / 144);
    return Math.round(r * Math.max(w, rate("minwidth")) / 12 * Math.max(.5, 1 + (h / p.h - 1) / 2 + (d / p.d - 1) / 4) + (two ? rate("second") * 100 * Math.max(0, 1 + rate("adjust") / 100) : 0));   // half of any extra height and a quarter of any extra depth is charged
  }
  let est = null;
  const blank = () => ({ items: [], plans: [], mat: "paint", style: "shaker", install: true, delivery: true, removal: false, tax: false });
  function totals() {   // sales tax only when it is switched on for this job
    const work = est.items.reduce((n, it) => n + each(it) * qty(it), 0), cost = { install: Math.round(work * rate("install") / 100), delivery: work ? Math.round(rate("delivery") * 100) : 0, removal: work ? Math.round(rate("removal") * 100) : 0 };
    const before = work + ["install", "delivery", "removal"].reduce((n, k) => n + (est[k] ? cost[k] : 0), 0), tax = Math.round(before * rate("taxrate") / 100), total = before + (est.tax ? tax : 0), s = Math.min(90, Math.max(0, rate("spread"))) / 100, near = (c) => Math.round(c / 10000) * 10000; cost.tax = tax;
    return { work, ...cost, total, low: near(total * (1 - s)), high: near(total * (1 + s)) };
  }

  /* ---------- words and pictures for one item ---------- */
  const label = (list, k) => list.find((m) => m[0] === k)?.[1] || "";
  const nameOf = (it) => (it.p === "custom" ? it.what.trim() || "Custom work" : it.label || product(it.p).name);
  const sizeText = (it) => { if (it.p === "custom") return ""; const p = product(it.p); if (p.how === "len") return feet(inches(it.w)); return sizesOf(it).map(([k, n]) => `${short(inches(it[k]))} ${n.toLowerCase()}`).join(", "); };
  const lookText = (it) => (it.p === "custom" ? "" : label(MATERIALS, it.mat) + (product(it.p).plain ? "" : `, ${label(DOORS, it.style).toLowerCase()}`) + (product(it.p).doors ? (it.n === "2" ? ", double doors" : ", single door") : product(it.p).plain ? "" : " fronts"));
  const picture = (it) => (it.p === "custom" ? `<svg viewBox="0 0 240 190" aria-hidden="true"><rect x="60" y="35" width="120" height="120" rx="4" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="9 8"/><path d="M120 70v50M95 95h50" stroke="currentColor" stroke-width="5"/></svg>` : `<img src="${Catalog.photo(it.p, it)}" alt="" width="600" height="475" loading="lazy">`);
  const sketch = (it) => Catalog.draw(it.p, { w: inches(it.w), h: inches(it.h), d: inches(it.d), mat: it.mat, style: it.style, n: it.n });
  const usual = (p, w) => (p.doors ? (p.how === "each" || w <= 24 ? "1" : "2") : "");
  const start = (k) => { const p = product(k); return p ? { p: k, w: typed(p.w), h: p.h ? typed(p.h) : "", d: p.d ? typed(p.d) : "", qty: "1", mat: est.mat, style: est.style, n: usual(p, p.w), what: "", price: "" } : { p: "custom", w: "", h: "", d: "", qty: "1", mat: "paint", style: "", n: "", what: "", price: "" }; };

  /* ---------- the store ---------- */
  let sentPlan = null;   // a kitchen from the quote page, opened from the link in the email
  let root = null, site = {}, ratesOpen = false, group = "kitchen";
  const perUnit = (p) => money(Math.round(rate(p.key) * (1 + rate(est.mat) / 100) * Math.max(0, 1 + rate("adjust") / 100) * 100));
  const from = (p) => { const c = whole(each(start(p.key))); return p.how === "len" ? `${perUnit(p)} a foot` : p.how === "area" ? `${perUnit(p)} a square foot` : p.how === "each" ? c : `${c} at ${short(p.w)}`; };
  const goods = () => `${PRODUCTS.filter((p) => p.group === group).map((p) => `<button type="button" class="good" data-do="pick" data-k="${p.key}">${picture(start(p.key))}<b>${p.name}</b><span>${from(p)}</span></button>`).join("")}<button type="button" class="good" data-do="pick" data-k="custom">${picture({ p: "custom" })}<b>Something else</b><span>Your own price</span></button>`;
  const cart = () => est.items.map((it, n) => `<li><button type="button" class="cart-open" data-do="edit" data-n="${n}" aria-label="Change ${esc(nameOf(it))}">${picture(it)}<span><b>${qty(it) > 1 ? qty(it) + " x " : ""}${esc(nameOf(it))}</b><small>${[sizeText(it), lookText(it)].filter(Boolean).join("<br>")}</small></span><em>${whole(each(it) * qty(it))}</em></button><button type="button" class="cart-drop" data-do="remove" data-n="${n}" aria-label="Remove ${esc(nameOf(it))}">×</button></li>`).join("");
  const tick = (k, name) => `<label class="tick"><input type="checkbox" data-job="${k}" ${est[k] ? "checked" : ""}><span>${name}</span><b data-a="${k}">${whole(totals()[k])}</b></label>`;
  const count = () => est.items.reduce((n, it) => n + qty(it), 0);
  const priceBox = () => { const t = totals(); return `<div class="est-price"><b>${money(t.total)}</b><p>${t.total ? `Tell the client about ${whole(t.low)} to ${whole(t.high)}. ` : ""}${est.tax ? "Sales tax is included." : "No sales tax."}</p></div>`; };
  function panel() {
    if (!est.items.length) return `<h2>This job</h2><p class="est-none">Nothing here yet. Tap a picture to add it.</p>`;
    return `<h2>This job</h2><ul class="cart">${cart()}</ul><div class="est-ticks">${tick("install", "Installation")}${tick("delivery", "Delivery")}${tick("removal", "Remove old cabinets")}${tick("tax", "Sales tax")}${est.tax ? `<label class="tax-rate">Tax rate %<input data-rate="taxrate" inputmode="decimal" autocomplete="off" value="${rate("taxrate")}"></label>` : ""}</div>
      ${priceBox()}
      <div class="est-go"><button type="button" class="btn" data-do="Estimate">Make estimate</button><button type="button" class="btn line" data-do="Invoice">Make invoice</button><button type="button" class="est-clear" data-do="clear">Start over</button><span id="est-note" role="status"></span></div>`;
  }
  const rateBox = (k, name, unit) => `<label>${name}${unit ? `, ${unit}` : ""}<input data-rate="${k}" inputmode="${START[k] < 0 ? "text" : "decimal"}" autocomplete="off" value="${rate(k)}"></label>`;
  const UNIT = { cab: "$ per foot wide", len: "$ per foot", area: "$ per sq ft", each: "$ each" };
  const ratesHtml = () => `<details class="est-rates" ${ratesOpen ? "open" : ""}><summary>Shop rates</summary><p>These are starting numbers. Change them to what the shop charges. Rates cover building and finishing a usual size. Taller or deeper pieces cost more, and installation is added at the end. Changes stay on this device only, so save a file to use them on another one.</p>
    <div class="all-prices"><label>All prices, % up or down<input data-rate="adjust" inputmode="text" autocomplete="off" value="${rate("adjust")}"></label><p>Moves every product together. Type -10 to take 10% off, or 15 to add 15%.</p></div>
    <div class="inv-bar"><button type="button" class="btn line" data-do="rates-save">Save rates to a file</button><button type="button" class="btn line" data-do="rates-open">Open a rates file</button><button type="button" class="btn line" data-do="rates-reset">Back to starting rates</button><span id="rate-note" role="status"></span></div>
    ${GROUPS.map(([g, name]) => `<h3>${name}</h3><div class="est-grid">${PRODUCTS.filter((p) => p.group === g).map((p) => rateBox(p.key, p.name, UNIT[p.how])).join("")}</div>`).join("")}
    <h3>Materials, % added</h3><div class="est-grid">${MATERIALS.map((p) => rateBox(p[0], p[1])).join("")}</div><h3>Doors, % added</h3><div class="est-grid">${DOORS.map((p) => rateBox(p[0], p[1])).join("")}</div><h3>Whole job</h3><div class="est-grid">${JOBWIDE.map((p) => rateBox(p[0], p[1])).join("")}</div></details>`;
  const planItems = (p) => {   // equal cabinets become one line
    const out = []; for (const c of Planner.cabinets(p)) { const it = { ...start(c.key), w: typed(c.w), h: typed(c.h), d: typed(c.d), mat: p.mat || "paint", style: p.style || "shaker", n: usual(product(c.key), c.w), label: c.label || "" }, same = out.find((o) => ["p", "w", "h", "d", "label"].every((k) => o[k] === it[k])); if (same) same.qty = String(+same.qty + 1); else out.push(it); } return out;
  };
  const planBox = () => {
    if (!sentPlan) return ""; const p = sentPlan.plan; if (!p) return `<div class="plan-in"><p>This plan link is incomplete. Copy the whole link from the email and try again.</p></div>`;
    const n = Planner.cabinets(p).length, done = est.plans.includes(sentPlan.code);
    return `<div class="plan-in"><div>${Planner.planSvg(p)}<div class="v3" id="plan-3d"></div></div><div><h2>Customer's ${Planner.word(p)} plan</h2><ul>${Planner.words(p).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${done ? `<p><b>Added to this job.</b> Check the sizes before you quote.</p>` : `<button type="button" class="btn" data-do="add-plan">Add its ${n} ${n === 1 ? "piece" : "pieces"} to the job</button>`}</div><details class="plan-fronts" open><summary>Front views</summary><div class="pl-fronts">${Planner.frontsHtml(p)}</div></details></div>`;
  };
  function draw() {
    root.innerHTML = `<h1>Job estimator</h1><p class="desc">Tap a picture, type the size and add it to the job.</p>
      ${planBox()}<div class="est"><div><div class="chips" id="est-groups">${GROUPS.map(([k, n]) => `<button type="button" class="chip" data-do="group" data-k="${k}" aria-pressed="${k === group}">${n}</button>`).join("")}</div><div class="goods" id="est-goods">${goods()}</div>${ratesHtml()}</div>
      <aside class="est-sum" id="est-sum">${panel()}</aside></div>
      <button type="button" class="est-float" data-do="jump" ${est.items.length ? "" : "hidden"}><span id="est-count"></span><b id="est-float"></b></button>
      <dialog class="sizer" aria-labelledby="pick-name"></dialog>`;
    const dlg = root.querySelector("dialog"); dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); }); dlg.addEventListener("close", () => { now = null; }); float(); const d3 = root.querySelector("#plan-3d"); if (d3) Planner.view3d(d3, sentPlan.plan);
  }
  const keep = () => mem.set("sessionStorage", "cm-estimate", est);
  const float = () => { const f = root.querySelector(".est-float"), n = count(); f.hidden = !est.items.length; f.querySelector("span").textContent = `This job (${n})`; f.querySelector("b").textContent = money(totals().total); };
  const refresh = () => { root.querySelector("#est-sum").innerHTML = panel(); float(); keep(); };
  const tell = (id, m, err) => { const n = root.querySelector(id); n.textContent = m; n.classList.toggle("bad", !!err); };

  /* ---------- the window where the size is typed ---------- */
  let now = null, at = -1;
  const total1 = () => { const c = each(now) * qty(now); return Number.isNaN(c) || !c ? "" : money(c); };
  const remark = () => { if (now.p === "custom") return ""; const p = product(now.p), w = inches(now.w); return [p.how === "cab" && w > 0 && w < rate("minwidth") && `Priced as ${short(rate("minwidth"))} wide, the smallest width charged.`, p.how === "each" && "Same price for any size.", p.doors && p.how === "cab" && now.n === "1" && w > 24 && "That is wide for one door. Most single doors are 24 inches or less.", p.doors && p.how === "cab" && now.n === "2" && w > 0 && w < 21 && "That is narrow for two doors.", p.top && (/sink|vanity|floating/.test(p.key) ? "Countertop, sink and faucet are not included." : "Countertop is not included."), p.key === "oven" && "The oven is not included.", p.key === "media" && "The TV is not included."].filter(Boolean).join(" "); };
  const sizeNote = (k) => (badSize(now, k) ? "Type it like 30 1/2" : inches(now[k]) >= 48 ? feet(inches(now[k])) : "");
  function pick(it, n) {
    now = { ...it }; at = n; const p = product(it.p), dlg = root.querySelector("dialog");
    const size = ([k, name]) => `<label>${name}<span class="unit" data-unit="in"><input data-s="${k}" aria-label="${name}, in inches" autocomplete="off" ${/^\d*$/.test(now[k]) ? 'inputmode="text"' : ""} placeholder="0" value="${esc(now[k])}"></span><small data-h="${k}">${sizeNote(k)}</small></label>`;
    dlg.innerHTML = `<form class="pick-in" novalidate><button type="button" class="pick-x" data-do="close" aria-label="Close">×</button><div class="pick-pic"><div id="pick-pic">${picture(now)}</div>${p ? `<figure class="to-size"><div id="pick-sketch">${sketch(now)}</div><figcaption>Your size</figcaption></figure>` : ""}</div><div class="pick-form"><h2 id="pick-name">${p ? esc(nameOf(it)) : "Something else"}</h2>
      ${p ? `<div class="pick-sizes">${SIZES[p.how].map(size).join("")}</div><p class="pick-tip">Sizes in inches.</p>
      <fieldset><legend>Material</legend><div class="woods">${MATERIALS.map(([k, m]) => `<label><input type="radio" name="mat" data-s="mat" value="${k}" ${now.mat === k ? "checked" : ""}><i style="background:${COLORS[k]}"></i><span>${m}</span></label>`).join("")}</div></fieldset>
      ${p.doors ? `<fieldset><legend>${p.how === "each" ? "How many doors" : "Doors"}</legend><div class="pair">${[["1", "Single"], ["2", "Double"]].map(([k, m]) => `<label><input type="radio" name="n" data-s="n" value="${k}" ${now.n === k ? "checked" : ""}><span>${m}</span></label>`).join("")}</div></fieldset>` : ""}
      ${p.plain ? "" : `<label>${p.doors ? "Door style" : "Door and drawer style"}<select data-s="style">${DOORS.map(([k, m]) => `<option value="${k}" ${now.style === k ? "selected" : ""}>${m}</option>`).join("")}</select></label>`}` : `<label>What is it?<input data-s="what" placeholder="e.g. Dining table, repair" value="${esc(now.what)}"></label><label>Price for one<input data-s="price" inputmode="decimal" placeholder="0.00" value="${esc(now.price)}"></label>`}
      <div class="pick-end"><div class="many"><span>How many</span><div><button type="button" data-do="less" aria-label="One less">-</button><input data-s="qty" inputmode="numeric" aria-label="How many" value="${esc(now.qty)}"><button type="button" data-do="more" aria-label="One more">+</button></div></div><b id="pick-price">${total1()}</b></div>
      <p class="pick-tip" id="pick-remark">${remark()}</p><button class="btn">${n < 0 ? "Add to job" : "Save changes"}</button></div></form>`;
    dlg.querySelector("form").onsubmit = (e) => { e.preventDefault(); add(); }; dlg.showModal();
    const f = dlg.querySelector("[data-s]"); if (matchMedia("(pointer: fine)").matches) { f.focus(); f.select(); } else dlg.querySelector(".pick-x").focus();
  }
  function change() {
    const dlg = root.querySelector("dialog"); for (const h of dlg.querySelectorAll("[data-h]")) { h.textContent = sizeNote(h.dataset.h); h.classList.toggle("bad", badSize(now, h.dataset.h)); }
    dlg.querySelector("#pick-price").textContent = total1(); dlg.querySelector("#pick-remark").textContent = remark(); if (now.p !== "custom") { dlg.querySelector("#pick-sketch").innerHTML = sketch(now); const im = dlg.querySelector("#pick-pic img"), src = Catalog.photo(now.p, now); if (im.getAttribute("src") !== src) im.src = src; }
  }
  function add() {
    const dlg = root.querySelector("dialog"), bad = sizesOf(now).find(([k]) => badSize(now, k)), go = (k, m) => { dlg.querySelector(`[data-s="${k}"]`).focus(); dlg.querySelector("#pick-remark").textContent = m; };
    if (bad) return go(bad[0], `Check the ${bad[1].toLowerCase()} first.`); if (!qty(now)) return go("qty", "Type how many, from 1 to 999."); if (now.p === "custom" && !num(now.price)) return go("price", "Type a price first.");
    if (now.p !== "custom") { est.mat = now.mat; if (!product(now.p).plain) est.style = now.style; }   // the next picture starts with the same look
    if (at < 0) est.items.push({ ...now }); else est.items[at] = { ...now };
    dlg.close(); refresh(); root.querySelector("#est-goods").innerHTML = goods();
  }

  /* ---------- turn the job into an estimate or an invoice ---------- */
  function lines() {
    const t = totals(), out = est.items.map((it) => ({ what: [nameOf(it), sizeText(it), lookText(it)].filter(Boolean).join("\n"), qty: String(qty(it)), price: (each(it) / 100).toFixed(2) })), extra = (what, k) => { if (est[k] && t[k]) out.push({ what, qty: "1", price: (t[k] / 100).toFixed(2) }); };
    extra("Installation", "install"); extra("Delivery", "delivery"); extra("Removing old cabinets", "removal"); return out;
  }
  function send(kind, force) {
    if (!Invoice.from({ kind, items: lines(), tax: est.tax ? String(rate("taxrate")) : "" }, site, force)) { const n = root.querySelector("#est-note"); n.classList.remove("bad"); n.innerHTML = `The invoice maker has work that isn't saved. <button type="button" class="btn line" data-do="${kind}" data-force="1">Replace it</button> <a href="#tools-invoice">Go and save it</a>`; return; }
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
    if (d.s) {
      now[d.s] = el.value; const p = product(now.p);
      if (d.s === "n") { now.nPicked = true; if (p.how === "each") { const a = now.n === "2" ? p.w : p.w * 2; if (inches(now.w) === a) { now.w = typed(now.n === "2" ? p.w * 2 : p.w); root.querySelector('dialog [data-s="w"]').value = now.w; } } }
      if (d.s === "w" && p.doors && p.how === "cab" && !now.nPicked && inches(now.w) > 0) { now.n = usual(p, inches(now.w)); root.querySelector(`dialog [name="n"][value="${now.n}"]`).checked = true; }   // the usual number of doors for the width, until one is picked
      return change();
    }
    if (d.rate) { const s = el.value.replace(/[$,%\s]/g, ""), ok = /^-?(\d+(\.\d*)?|\.\d+)$/.test(s) && (d.rate === "adjust" ? +s >= -90 : MATERIALS.concat(DOORS).some((m) => m[0] === d.rate) || +s >= 0); el.setAttribute("aria-invalid", !ok); if (!ok) return; mine[d.rate] = +s; mem.set("localStorage", "cm-rates", mine); root.querySelector("#est-goods").innerHTML = goods(); if (el.closest("#est-sum")) { root.querySelector(".est-price").outerHTML = priceBox(); root.querySelector('[data-a="tax"]').textContent = whole(totals().tax); float(); const o = root.querySelector('.est-rates [data-rate="taxrate"]'); if (o) o.value = s; return; } return refresh(); }
    if (d.job) { est[d.job] = el.checked; refresh(); root.querySelector(`[data-job="${d.job}"]`).focus(); }
  }
  function onClick(e) {
    const b = e.target.closest("[data-do]"); if (!b) return; const a = b.dataset.do;
    if (a === "group") { group = b.dataset.k; root.querySelectorAll("#est-groups .chip").forEach((c) => c.setAttribute("aria-pressed", c === b)); root.querySelector("#est-goods").innerHTML = goods(); }
    if (a === "pick") pick(start(b.dataset.k), -1);
    if (a === "add-plan") { const p = sentPlan.plan; est.items.push(...planItems(p)); est.plans.push(sentPlan.code); if (p.mat) est.mat = p.mat; if (p.style) est.style = p.style; group = p.type; keep(); draw(); }
    if (a === "edit") pick(est.items[+b.dataset.n], +b.dataset.n);
    if (a === "close") root.querySelector("dialog").close();
    if (a === "less" || a === "more") { now.qty = String(Math.min(999, Math.max(1, qty(now) + (a === "more" ? 1 : -1)))); root.querySelector('dialog [data-s="qty"]').value = now.qty; change(); }
    if (a === "remove") { est.items.splice(+b.dataset.n, 1); refresh(); }
    if (a === "clear") { est = blank(); keep(); draw(); scrollTo(0, 0); }
    if (a === "jump") root.querySelector("#est-sum").scrollIntoView({ block: "start" });
    if (a === "Estimate" || a === "Invoice") send(a, !!b.dataset.force);
    if (a === "rates-save") saveRates();
    if (a === "rates-open") openRates();
    if (a === "rates-reset") { mine = {}; mem.set("localStorage", "cm-rates", null); ratesOpen = true; draw(); tell("#rate-note", "Starting rates are back"); }
  }

  /* ---------- the PIN ---------- */
  mem.set("sessionStorage", "cm-tools", null);   // an earlier version remembered the PIN
  let opened = false;   // never saved, so the PIN is asked for each time Tools is opened. Going from tool to tool doesn't ask again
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
      busy = b.disabled = false; if (ok) { opened = true; if (f.isConnected) go(); } else { i.value = ""; n.textContent = "That PIN isn't right. Try again."; i.focus(); }
    };
    f.onsubmit = (e) => { e.preventDefault(); go1(); }; i.oninput = () => { n.textContent = ""; if (i.value.length === 4) go1(); };
  }
  /* every tool has its own page. To add one, add a line here: the address is #tools-<key> */
  const LIST = [
    { key: "estimator", name: "Job estimator", text: "Pick products, type the sizes and get a price.", open: (box, s) => openEstimator(box, s) },
    { key: "invoice", name: "Invoice maker", text: "Fill in, save and print invoices and estimates.", open: (box, s) => Invoice.mount(box, s) },
  ];
  window.Tools = {
    inches, typed,
    title: (tab) => LIST.find((t) => "-" + t.key === tab.split("~")[0])?.name || "Tools",
    leave() { opened = false; },
    mount(el, s, tab) {
      site = s; if (!opened) return gate(el, () => this.mount(el, s, tab));
      const [page, code] = tab.split("~"); sentPlan = code ? { code, plan: Planner.decode(code) } : null; tab = page;
      const tool = LIST.find((t) => "-" + t.key === tab);
      el.innerHTML = `<div class="page wrap inv">${tool ? `<div class="crumbs"><a href="#tools">Tools</a> / <span>${tool.name}</span></div>` : ""}<div></div></div>`;
      const box = el.querySelector(".page > div:last-child"); if (tool) return tool.open(box, s);
      box.innerHTML = `<h1>Tools</h1><p class="desc">Pick a tool to open it.</p><div class="tool-list">${LIST.map((t) => `<a href="#tools-${t.key}"><h2>${t.name}</h2><p>${t.text}</p></a>`).join("")}</div>`;
    },
  };
  function openEstimator(box) {
      if (!est) {   // pick up where a refresh left off
      est = blank(); const d = mem.get("sessionStorage", "cm-estimate");
      if (d && Array.isArray(d.items)) { for (const k in est) if (typeof d[k] === typeof est[k] && k !== "items" && k !== "plans") est[k] = d[k]; est.plans = Array.isArray(d.plans) ? d.plans : []; est.items = d.items.filter((it) => it && (it.p === "custom" || product(it.p))).map((it) => ({ ...start(it.p), ...it, style: DOORS.some((x) => x[0] === it.style) ? it.style : "shaker" })).filter((it) => each(it) >= 0 && qty(it)); }
    }
    root = box; root.addEventListener("input", onInput); root.addEventListener("click", onClick); root.addEventListener("toggle", (e) => { if (e.target.matches(".est-rates")) ratesOpen = e.target.open; }, true); draw();
  }
})();
