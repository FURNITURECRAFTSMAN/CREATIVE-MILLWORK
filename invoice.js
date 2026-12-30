/* Invoice maker (#tools-invoice), also used for estimates. The website keeps nothing: an invoice is saved as a PDF on the person's own computer.
   The PDF also carries the invoice's details inside it, so Open can load the same file back for editing. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  let cur = null, dirty = false, site = {}, root = null;
  try { localStorage.removeItem("cm-invoices"); localStorage.removeItem("cm-invoice-setup"); } catch {}   // the first version kept invoices in the browser

  /* money is added up in whole cents */
  const num = (v) => { const n = parseFloat(String(v ?? "").replace(/[$,%\s]/g, "")); return Number.isFinite(n) ? n : 0; };
  const cents = (v) => Math.round((num(v) + Number.EPSILON) * 100);
  const money = (c) => (c / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
  const line = (r) => Math.round(num(r.qty) * cents(r.price));
  const totals = (v) => { const sub = v.items.reduce((n, r) => n + line(r), 0), tax = Math.round(sub * num(v.tax) / 100), paid = cents(v.paid); return { sub, tax, total: sub + tax, paid, due: sub + tax - paid }; };

  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const day = (s) => { const [y, m, d] = String(s).split("-").map(Number); return y ? new Date(y, m - 1, d) : null; };
  const nice = (s) => day(s)?.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) || "";
  const TERMS = [["0", "Due on receipt"], ["15", "Due in 15 days"], ["30", "Due in 30 days"], ["", "Pick a date"]];
  const applyTerms = (v) => { if (v.terms === "" || !day(v.date)) return; const d = day(v.date); d.setDate(d.getDate() + +v.terms); v.due = iso(d); };

  const row = () => ({ what: "", qty: "1", price: "" });
  let lastTax = "6.625";   // New Jersey rate, used when the tax switch is turned on
  const FIELDS = ["kind", "no", "date", "terms", "due", "name", "address", "phone", "email", "client", "clientInfo", "job", "tax", "paid", "notes"];
  const nextNo = (no) => String(no).replace(/\d+(?=\D*$)/, (d) => String(+d + 1).padStart(d.length, "0"));
  function fresh(last) {   // a new invoice keeps the business details, tax rate and notes of the one before it, and counts up
    const v = { kind: last?.kind || "Invoice", no: last?.no ? nextNo(last.no) : "", date: iso(new Date()), terms: "30", due: "", name: last?.name ?? site.name ?? "", address: last?.address ?? (site.address?.street ? `${site.address.street}\n${site.address.city}, ${site.address.state} ${site.address.zip}` : ""), phone: last?.phone ?? site.phone ?? "", email: last?.email ?? site.email ?? "", client: "", clientInfo: "", job: "", items: [row()], tax: "", paid: "", notes: last?.notes ?? "" };
    applyTerms(v); return v;
  }
  /* the same page makes an estimate or an invoice, with its own words */
  const EST_NOTE = "This is an estimate. The final price is set after we measure and you approve the drawings.";
  const isEst = (v) => v.kind === "Estimate";
  const word = () => (isEst(cur) ? "estimate" : "invoice");
  const terms = () => (isEst(cur) ? [["15", "15 days"], ["30", "30 days"], ["60", "60 days"], ["", "Pick a date"]] : TERMS);
  const say = (m, err) => { const n = root?.querySelector("#inv-note"); if (n) { n.textContent = m; n.classList.toggle("err", !!err); } };

  /* ---------- the editor, laid out like the printed page ---------- */
  const inp = (k, label, extra = "") => `<label>${label}<input id="inv-${k}" data-k="${k}" value="${esc(cur[k])}" ${extra}></label>`;
  const area = (k, label, ph) => `<label>${label}<textarea id="inv-${k}" data-k="${k}" rows="3" placeholder="${esc(ph)}">${esc(cur[k])}</textarea></label>`;
  const itemRow = (r, n) => `<div class="inv-row" data-n="${n}"><label><span>Description</span><textarea data-i="what" rows="1" placeholder="e.g. Shaker kitchen cabinets, painted">${esc(r.what)}</textarea></label><label><span>Qty</span><input data-i="qty" inputmode="decimal" value="${esc(r.qty)}"></label><label><span>Price each</span><input data-i="price" inputmode="decimal" placeholder="0.00" value="${esc(r.price)}"></label><div class="inv-amt"><span>Amount</span><b>${money(line(r))}</b></div><button type="button" data-act="drop" aria-label="Remove line ${n + 1}">×</button></div>`;
  const sums = () => { const t = totals(cur); return `<div><span>Subtotal</span><b>${money(t.sub)}</b></div>${cur.tax !== "" ? `<div><span>Sales tax</span><b>${money(t.tax)}</b></div>` : ""}<div><span>Total</span><b>${money(t.total)}</b></div><div><span>Paid so far</span><b>${money(t.paid)}</b></div><div class="due"><span>Balance due</span><b>${money(t.due)}</b></div>`; };
  function draw() {
    root.innerHTML = `<div><h1>Invoice maker</h1><p class="desc">Fill in the ${word()}, then save it to your computer or print it. This website doesn't keep a copy, so save before you leave.</p>
      <div class="inv-bar"><button type="button" class="btn" data-act="save">Save</button><button type="button" class="btn line" data-act="print">Print</button><button type="button" class="btn line" data-act="open">Open existing</button><button type="button" class="btn line" data-act="new">Start new</button><span id="inv-note" role="status"></span></div>
      <div class="inv-sheet">
        <div class="inv-cols"><fieldset><legend>From</legend>${inp("name", "Business name")}${area("address", "Address", "Street\nTown, state, ZIP")}${inp("phone", "Phone", 'type="tel"')}${inp("email", "Email", 'type="email"')}</fieldset>
        <fieldset><legend>Details</legend><label>Type<select id="inv-kind" data-k="kind">${["Invoice", "Estimate"].map((k) => `<option ${k === cur.kind ? "selected" : ""}>${k}</option>`).join("")}</select></label>${inp("no", `${cur.kind} number`, 'placeholder="e.g. 1001"')}${inp("date", `${cur.kind} date`, 'type="date"')}<label>${isEst(cur) ? "Good for" : "Payment terms"}<select id="inv-terms" data-k="terms">${terms().map(([v, t]) => `<option value="${v}" ${v === cur.terms ? "selected" : ""}>${t}</option>`).join("")}</select></label>${inp("due", isEst(cur) ? "Good until" : "Due date", 'type="date"')}</fieldset></div>
        <div class="inv-cols"><fieldset><legend>Bill to</legend>${inp("client", "Client name")}${area("clientInfo", "Client address and contact", "Street\nTown, state, ZIP\nPhone or email")}</fieldset><fieldset><legend>Project</legend>${area("job", "Job name or address", "e.g. Kitchen remodel, 12 Main Street")}</fieldset></div>
        <fieldset><legend>Work and materials</legend><div id="inv-items">${cur.items.map(itemRow).join("")}</div><button type="button" class="btn line" data-act="add">Add a line</button></fieldset>
        <div class="inv-cols"><fieldset><legend>Notes</legend>${area("notes", "Payment instructions or notes", "e.g. Make checks payable to Creative Millwork")}</fieldset>
        <fieldset><legend>Totals</legend><label class="tick"><input type="checkbox" id="inv-taxed" ${cur.tax !== "" ? "checked" : ""}><span>Charge sales tax</span></label><div class="inv-two">${cur.tax !== "" ? inp("tax", "Sales tax %", 'inputmode="decimal" placeholder="0"') : ""}${inp("paid", "Deposit or paid so far", 'inputmode="decimal" placeholder="0.00"')}</div><div class="inv-sums" id="inv-sums">${sums()}</div></fieldset></div>
      </div></div>`;
    root.querySelectorAll("textarea").forEach(grow);
  }
  const grow = (t) => { t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; };
  /* ---------- the printed page ---------- */
  function paper() {
    const v = cur, t = totals(v), br = (s) => esc(s).replace(/\n/g, "<br>"), items = v.items.filter((r) => r.what.trim() || r.price);
    let p = document.getElementById("print"); if (!p) { p = document.createElement("div"); p.id = "print"; document.body.append(p); }
    p.innerHTML = `<table class="sheet"><thead><tr><td></td></tr></thead><tfoot><tr><td></td></tr></tfoot><tbody><tr><td><header><div><svg class="logo" viewBox="10 16 210 208"><path fill="#234a9e" d="M114 16A104 104 0 0 0 114 224V215A95 95 0 0 1 114 25ZM114 35.5A84.5 84.5 0 0 0 114 204.5V195.5A75.5 75.5 0 0 1 114 44.5ZM114 55A65 65 0 0 0 114 185V176A56 56 0 0 1 114 64ZM114 74.5A45.5 45.5 0 0 0 114 165.5V156.5A36.5 36.5 0 0 1 114 83.5ZM114 94A26 26 0 0 0 114 146V137A17 17 0 0 1 114 103Z"/><path fill="#d79a4c" fill-rule="evenodd" d="M126 16H220V224H126ZM144.25 35.25V204.75H201.75V35.25ZM149.75 40.75H196.25V199.25H149.75ZM133 104V136H139V104Z"/></svg><h1>${esc(v.name)}</h1><p>${[br(v.address), esc(v.phone), v.email && `<span class="email">${esc(v.email)}</span>`].filter(Boolean).join("<br>")}</p></div><div><h2>${esc(v.kind)}</h2><p>Number: <b>${esc(v.no)}</b><br>Date: ${nice(v.date)}${v.due ? `<br>${isEst(v) ? "Good until" : "Due"}: <b>${nice(v.due)}</b>` : ""}</p></div></header>
      <section><div><h3>${isEst(v) ? "Prepared for" : "Bill to"}</h3><p><b>${esc(v.client)}</b><br>${br(v.clientInfo)}</p></div>${v.job ? `<div><h3>Project</h3><p>${br(v.job)}</p></div>` : ""}</section>
      <table class="lines"><thead><tr><th>Description</th><th>Qty</th><th>Price each</th><th>Amount</th></tr></thead><tbody>${items.map((r) => `<tr><td>${br(r.what)}</td><td>${esc(r.qty)}</td><td>${money(cents(r.price))}</td><td>${money(line(r))}</td></tr>`).join("")}</tbody></table>
      <div class="end"><div>${v.notes ? `<h3>Notes</h3><p>${br(v.notes)}</p>` : ""}</div><dl><dt>Subtotal</dt><dd>${money(t.sub)}</dd>${t.tax ? `<dt>Sales tax (${num(v.tax)}%)</dt><dd>${money(t.tax)}</dd>` : ""}${isEst(v) && !t.paid ? "" : `<dt>Total</dt><dd>${money(t.total)}</dd>`}${t.paid ? `<dt>Paid</dt><dd>${money(-t.paid)}</dd>` : ""}<dt class="due">${dueWord(v, t)}</dt><dd class="due">${money(t.due)}</dd></dl></div></td></tr></tbody></table>`;
  }
  const dueWord = (v, t) => (isEst(v) && !t.paid ? "Estimated total" : "Balance due");
  const fileName = () => `${cur.kind} ${cur.no} - ${cur.client}`.replace(/[\\/:*?"<>|\s]+/g, " ").trim();
  const preview = () => window.claude || /claude/.test(location.hostname);
  function ready() {
    if (!cur.no.trim()) { root.querySelector("#inv-no").focus(); say("Add the number first.", true); return false; }
    if (!cur.client.trim()) { root.querySelector("#inv-client").focus(); say("Add the client's name first.", true); return false; }
    if (!cur.items.some((r) => line(r))) { root.querySelector('[data-i="price"]').focus(); say("Add at least one line with a price.", true); return false; }
    return true;
  }
  function print() {
    if (!ready()) return;
    if (preview()) return say("Printing works on the live website, not in this preview.", true);
    const t = document.title; document.title = fileName(); addEventListener("afterprint", () => { document.title = t; }, { once: true }); window.print();
  }

  /* ---------- the PDF ---------- */
  let tools = null;
  const loadTools = () => (tools ||= (async () => {
    if (!window.jspdf) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "vendor/jspdf.umd.min.js"; s.onload = ok; s.onerror = () => no(new Error("The PDF maker didn't load. Check your connection and try again.")); document.head.append(s); });
    const b64 = async (f) => { const res = await fetch(f); if (!res.ok) throw new Error("The PDF font didn't load. Check your connection and try again."); return toB64(new Uint8Array(await res.arrayBuffer())); };
    return Promise.all([b64("vendor/archivo-400.ttf"), b64("vendor/archivo-700.ttf")]);
  })().catch((e) => { tools = null; throw e; }));
  const toB64 = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s); };
  const pack = (v) => "CMINVOICE:" + toB64(new TextEncoder().encode(JSON.stringify({ v: 1, ...v }))) + ":END";
  function unpack(bytes) {
    const m = new TextDecoder("latin1").decode(bytes).match(/CMINVOICE:([A-Za-z0-9+/=]+):END/); if (!m) return null;
    try {
      const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0)))), v = fresh();
      for (const k of FIELDS) v[k] = String(d[k] ?? "");
      if (v.kind !== "Estimate") v.kind = "Invoice";   // files saved before estimates existed
      v.items = (Array.isArray(d.items) ? d.items : []).slice(0, 500).map((r) => ({ what: String(r?.what ?? ""), qty: String(r?.qty ?? ""), price: String(r?.price ?? "") })); if (!v.items.length) v.items = [row()];
      return v;
    } catch { return null; }
  }
  async function pdf(v) {
    const [reg, bold] = await loadTools(), d = new window.jspdf.jsPDF({ unit: "pt", format: "letter" }), t = totals(v), L = 46, R = 566, BOT = 742, BLUE = [35, 74, 158];
    d.addFileToVFS("r.ttf", reg); d.addFont("r.ttf", "Archivo", "normal"); d.addFileToVFS("b.ttf", bold); d.addFont("b.ttf", "Archivo", "bold");
    d.setProperties({ title: `${v.kind} ${v.no}`, author: v.name, keywords: pack(v) });
    const set = (size, b, c = [20, 24, 34]) => { d.setFont("Archivo", b ? "bold" : "normal"); d.setFontSize(size); d.setTextColor(...c); };
    const up = (s) => (site.allCaps ? String(s).toLocaleUpperCase("en-US") : String(s)), put = d.text.bind(d); d.text = (s, x, y, o) => put(up(s), x, y, o);
    const wrap = (s, w) => String(s).split("\n").flatMap((x) => d.splitTextToSize(up(x.trimEnd()) || " ", w));
    const block = (s, x, y, w, lh, o) => { for (const l of wrap(s, w)) { d.text(l, x, y, o); y += lh; } return y; };
    const right = { align: "right" };
    const k = 52 / 210, X = (x) => L + (x - 10) * k, Y = (y) => 40 + (y - 16) * k, GOLD = [215, 154, 76];   // the logo: log rings and a cabinet door
    const poly = (p, c) => { d.setFillColor(...c); d.lines(p.slice(1).map((q, i) => [(q[0] - p[i][0]) * k, (q[1] - p[i][1]) * k]), X(p[0][0]), Y(p[0][1]), [1, 1], "F", true); };
    const arc = (r) => Array.from({ length: 49 }, (_, i) => [114 - r * Math.sin(Math.PI * i / 48), 120 - r * Math.cos(Math.PI * i / 48)]);
    for (const r of [104, 84.5, 65, 45.5, 26]) poly([...arc(r), ...arc(r - 9).reverse()], BLUE);
    const box = (x, y, x2, y2, c) => { d.setFillColor(...c); d.rect(X(x), Y(y), (x2 - x) * k, (y2 - y) * k, "F"); }, WHITE = [255, 255, 255];
    box(126, 16, 220, 224, GOLD); box(144.25, 35.25, 201.75, 204.75, WHITE); box(149.75, 40.75, 196.25, 199.25, GOLD); box(133, 104, 139, 136, WHITE);
    set(20, 1); let a = block(v.name || " ", L, 122, 300, 24); set(10); for (const s of [v.address, v.phone]) if (s.trim()) a = block(s.trim(), L, a, 300, 14); if (v.email.trim()) put(v.email.trim(), L, a), a += 14;
    set(20, 1, BLUE); d.text(v.kind, R, 62, right); set(10); let b = 86; for (const [k, s] of [["Number", v.no], ["Date", nice(v.date)], [isEst(v) ? "Good until" : "Due", nice(v.due)]]) if (s) { d.text(`${k}: ${s}`, R, b, right); b += 14; }
    let y = Math.max(a, b) + 4; d.setDrawColor(...BLUE); d.setLineWidth(2); d.line(L, y, R, y); y += 26;
    set(11, 1, BLUE); d.text(isEst(v) ? "Prepared for" : "Bill to", L, y); if (v.job.trim()) d.text("Project", 316, y); set(10, 1); a = block(v.client, L, y + 17, 250, 14); set(10); if (v.clientInfo.trim()) a = block(v.clientInfo.trim(), L, a, 250, 14); b = v.job.trim() ? block(v.job.trim(), 316, y + 17, 250, 14) : 0; y = Math.max(a, b) + 14;
    const head = () => { d.setFillColor(...BLUE); d.rect(L, y, R - L, 22, "F"); set(10, 1, [255, 255, 255]); d.text("Description", L + 8, y + 15); d.text("Qty", 398, y + 15, right); d.text("Price each", 478, y + 15, right); d.text("Amount", R - 8, y + 15, right); y += 22; };
    const page = () => { d.addPage(); y = 46; };
    head(); d.setLineWidth(.6);
    for (const r of v.items.filter((r) => r.what.trim() || r.price)) {
      set(10); const ls = wrap(r.what.trim() || " ", 290); let first = true;
      while (ls.length) {
        let fit = Math.floor((BOT - y - 14) / 14); if (fit < Math.min(ls.length, 2)) { page(); head(); fit = Math.floor((BOT - y - 14) / 14); }
        const part = ls.splice(0, fit); set(10); part.forEach((l, i) => d.text(l, L + 8, y + 17 + i * 14)); if (first) { d.text(r.qty, 398, y + 17, right); d.text(money(cents(r.price)), 478, y + 17, right); d.text(money(line(r)), R - 8, y + 17, right); first = false; }
        y += part.length * 14 + 12; d.setDrawColor(204, 211, 226); d.line(L, y, R, y); if (ls.length) { page(); head(); }
      }
    }
    const sum = [["Subtotal", t.sub], ...(t.tax ? [[`Sales tax (${num(v.tax)}%)`, t.tax]] : []), ...(isEst(v) && !t.paid ? [] : [["Total", t.total]]), ...(t.paid ? [["Paid", -t.paid]] : [])];
    if (y + 30 + sum.length * 18 + 30 > BOT) page(); y += 26; const top = y, from = d.getNumberOfPages();
    set(10); for (const [k, c] of sum) { d.text(k, 350, y); d.text(money(c), R - 8, y, right); y += 18; } set(14, 1); d.text(dueWord(v, t), isEst(v) && !t.paid ? 322 : 350, y + 8); d.text(money(t.due), R - 8, y + 8, right);
    if (v.notes.trim()) { d.setPage(from); set(11, 1, BLUE); d.text("Notes", L, top); set(10); y = top + 17; for (const l of wrap(v.notes.trim(), 255)) { if (y > BOT) { page(); y = 60; set(10); } d.text(l, L, y); y += 14; } }
    const n = d.getNumberOfPages(); if (n > 1) for (let i = 1; i <= n; i++) { d.setPage(i); set(9, 0, [90, 98, 115]); d.text(`${v.kind} ${v.no}, page ${i} of ${n}`, R, 768, right); }
    return d.output("blob");
  }

  /* ---------- save to and open from the person's own folders ---------- */
  const TYPE = [{ description: "Invoice PDF", accept: { "application/pdf": [".pdf"] } }];
  async function save() {
    if (!ready()) return false;
    if (preview()) { say("Saving works on the live website, not in this preview.", true); return false; }
    const name = fileName() + ".pdf", v = JSON.parse(JSON.stringify(cur)); let handle = null;
    try {
      if (window.showSaveFilePicker) handle = await window.showSaveFilePicker({ id: "invoices", startIn: "documents", suggestedName: name, types: TYPE });   // the computer's own "Save as" window
      say("Saving"); const file = await pdf(v);
      if (handle) { const w = await handle.createWritable(); await w.write(file); await w.close(); }
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
      dirty = JSON.stringify(cur) !== JSON.stringify(v); say(handle ? `Saved as ${handle.name}` : `Saved to your Downloads folder as ${name}`); return true;
    } catch (e) { if (e.name === "AbortError") say(""); else say(e.message || "The invoice couldn't be saved. Try again.", true); return false; }
  }
  async function pickFile() {
    if (window.showOpenFilePicker && !preview()) { const [h] = await window.showOpenFilePicker({ id: "invoices", startIn: "documents", types: TYPE }); return h.getFile(); }
    return new Promise((ok) => { const i = document.createElement("input"); i.type = "file"; i.accept = "application/pdf,.pdf"; i.onchange = () => ok(i.files[0]); i.click(); });
  }
  async function open() {
    try {
      const f = await pickFile(); if (!f) return;
      const v = unpack(new Uint8Array(await f.arrayBuffer())); if (!v) return say(`${f.name} can't be opened here. Pick an invoice that was made with the Save button on this page.`, true);
      cur = v; dirty = false; draw(); say(`Opened ${f.name}`);
    } catch (e) { if (e.name !== "AbortError") say("That file couldn't be opened. Try again.", true); }
  }
  const start = () => { cur = fresh(cur); dirty = false; draw(); root.querySelector(cur.no ? "#inv-client" : "#inv-no").focus(); say(`New ${word()}`); };
  function guard(next) {   // nothing is kept on the website, so ask before clearing work that isn't saved yet
    if (!dirty) return next === "open" ? open() : start();
    const n = root.querySelector("#inv-note"); n.classList.remove("err"); n.innerHTML = `This ${word()} isn't saved. <button type="button" class="btn" data-act="save">Save it</button> <button type="button" class="btn line" data-act="${next}-anyway">${next === "open" ? "Open another without saving" : "Start new without saving"}</button>`; n.querySelector("button").focus();
  }
  addEventListener("beforeunload", (e) => { if (dirty) e.preventDefault(); });

  function onInput(e) {
    const el = e.target, k = el.dataset.k, i = el.dataset.i;
    if (el.id === "inv-taxed") { if (!el.checked) lastTax = cur.tax || lastTax; cur.tax = el.checked ? lastTax : ""; dirty = true; draw(); return root.querySelector("#inv-taxed").focus(); }
    if (!k && !i) return;
    if (k === "kind") {
      cur.kind = el.value; if (isEst(cur) && cur.terms === "0") cur.terms = "30"; if (!isEst(cur) && cur.terms === "60") cur.terms = "30"; applyTerms(cur);
      if (isEst(cur) && !cur.notes.trim()) cur.notes = EST_NOTE; else if (!isEst(cur) && cur.notes.trim() === EST_NOTE) cur.notes = "";
      dirty = true; draw(); return root.querySelector("#inv-kind").focus();
    }
    if (k) { cur[k] = el.value; if (k === "due") { cur.terms = ""; root.querySelector("#inv-terms").value = ""; } if (k === "terms" || k === "date") { applyTerms(cur); root.querySelector("#inv-due").value = cur.due; } }
    else { const r = el.closest(".inv-row"), it = cur.items[+r.dataset.n]; it[i] = el.value; r.querySelector("b").textContent = money(line(it)); }
    if (el.tagName === "TEXTAREA") grow(el);
    root.querySelector("#inv-sums").innerHTML = sums(); dirty = true;
  }
  function onClick(e) {
    const b = e.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act;
    if (a === "save") save();
    if (a === "print") print();
    if (a === "open" || a === "new") guard(a);
    if (a === "open-anyway") open();
    if (a === "new-anyway") start();
    if (a === "add") { cur.items.push(row()); items(); [...root.querySelectorAll('[data-i="what"]')].pop().focus(); }
    if (a === "drop") { cur.items.splice(+b.closest(".inv-row").dataset.n, 1); if (!cur.items.length) cur.items.push(row()); items(); dirty = true; }
  }
  function items() { root.querySelector("#inv-items").innerHTML = cur.items.map(itemRow).join(""); root.querySelectorAll("#inv-items textarea").forEach(grow); root.querySelector("#inv-sums").innerHTML = sums(); }

  window.Invoice = {
    from(d, s, force) {   // numbers sent over by the job estimator
      if (dirty && !force) return false;
      site = s; cur = fresh(cur); cur.kind = d.kind; cur.items = d.items; cur.tax = d.tax; if (cur.notes.trim() === EST_NOTE) cur.notes = ""; if (isEst(cur) && !cur.notes.trim()) cur.notes = EST_NOTE; if (cur.terms !== "") applyTerms(cur); return dirty = true;
    },
    mount(el, s) { site = s; cur ||= fresh(); root = document.createElement("div"); el.replaceChildren(root); root.addEventListener("input", onInput); root.addEventListener("click", onClick); draw(); if (dirty) say("Not saved yet"); },
  };
  addEventListener("beforeprint", () => { if (document.body.classList.contains("on-invoice") && root?.isConnected && cur) { document.body.classList.add("print-invoice"); paper(); } });
  addEventListener("afterprint", () => document.body.classList.remove("print-invoice"));
})();
