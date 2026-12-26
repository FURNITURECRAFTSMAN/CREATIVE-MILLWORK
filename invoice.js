/* Invoice maker (#invoice). Invoices are kept in this browser only: nothing is sent to the website or to anyone else. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const KEY = "cm-invoices", SETUP = "cm-invoice-setup";
  let all = [], cur = null, site = {}, root = null, canSave = true;
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); canSave = true; } catch { canSave = false; } };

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
  function fresh(from) {
    const s = read(SETUP, {}), last = Math.max(1000, ...all.map((v) => +(String(v.no).match(/\d+$/) || [0])[0]));
    const v = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), no: String(last + 1), date: iso(new Date()), terms: "30", due: "", name: s.name ?? site.name ?? "", address: s.address ?? "", phone: s.phone ?? site.phone ?? "", email: s.email ?? site.email ?? "", client: "", clientInfo: "", job: "", items: [row()], tax: s.tax ?? "", paid: "", notes: s.notes ?? "" };
    if (from) Object.assign(v, JSON.parse(JSON.stringify({ client: from.client, clientInfo: from.clientInfo, job: from.job, items: from.items, tax: from.tax, notes: from.notes, terms: from.terms || "30" })));
    applyTerms(v); return v;
  }
  const blank = (v) => !v.client && !v.clientInfo && !v.job && v.items.every((r) => !r.what && !r.price);
  function save() {
    const i = all.findIndex((v) => v.id === cur.id);
    if (i < 0) { if (blank(cur)) return; all.unshift(cur); } else all[i] = cur;
    write(KEY, all); write(SETUP, { name: cur.name, address: cur.address, phone: cur.phone, email: cur.email, tax: cur.tax, notes: cur.notes });
    drawList(); say(canSave ? "Saved in this browser" : "This browser isn't letting the page save. Save a PDF before you leave.", !canSave);
  }
  const say = (m, err) => { const n = root?.querySelector("#inv-note"); if (n) { n.textContent = m; n.classList.toggle("err", !!err); } };

  /* ---------- the editor, laid out like the printed page ---------- */
  const inp = (k, label, extra = "") => `<label>${label}<input id="inv-${k}" data-k="${k}" value="${esc(cur[k])}" ${extra}></label>`;
  const area = (k, label, ph) => `<label>${label}<textarea id="inv-${k}" data-k="${k}" rows="3" placeholder="${esc(ph)}">${esc(cur[k])}</textarea></label>`;
  const itemRow = (r, n) => `<div class="inv-row" data-n="${n}"><label><span>Description</span><textarea data-i="what" rows="1" placeholder="e.g. Shaker kitchen cabinets, painted">${esc(r.what)}</textarea></label><label><span>Qty</span><input data-i="qty" inputmode="decimal" value="${esc(r.qty)}"></label><label><span>Price each</span><input data-i="price" inputmode="decimal" placeholder="0.00" value="${esc(r.price)}"></label><div class="inv-amt"><span>Amount</span><b>${money(line(r))}</b></div><button type="button" data-act="drop" aria-label="Remove line ${n + 1}">×</button></div>`;
  const sums = () => { const t = totals(cur); return `<div><span>Subtotal</span><b>${money(t.sub)}</b></div><div><span>Sales tax</span><b>${money(t.tax)}</b></div><div><span>Total</span><b>${money(t.total)}</b></div><div><span>Paid so far</span><b>${money(t.paid)}</b></div><div class="due"><span>Balance due</span><b>${money(t.due)}</b></div>`; };
  function draw() {
    root.innerHTML = `<div class="page wrap inv"><h1>Invoice maker</h1><p class="desc">Fill in the invoice, then print it or save it as a PDF. Invoices stay on this device, in this browser.</p>
      <div class="inv-bar"><button type="button" class="btn" data-act="print">Print or save PDF</button><button type="button" class="btn line" data-act="new">New invoice</button><button type="button" class="btn line" data-act="copy">Duplicate</button><span id="inv-note" role="status"></span></div>
      <div class="inv-grid"><div class="inv-sheet">
        <div class="inv-cols"><fieldset><legend>From</legend>${inp("name", "Business name")}${area("address", "Address", "Street\nTown, state, ZIP")}${inp("phone", "Phone", 'type="tel"')}${inp("email", "Email", 'type="email"')}</fieldset>
        <fieldset><legend>Invoice</legend>${inp("no", "Invoice number")}${inp("date", "Invoice date", 'type="date"')}<label>Payment terms<select id="inv-terms" data-k="terms">${TERMS.map(([v, t]) => `<option value="${v}" ${v === cur.terms ? "selected" : ""}>${t}</option>`).join("")}</select></label>${inp("due", "Due date", 'type="date"')}</fieldset></div>
        <div class="inv-cols"><fieldset><legend>Bill to</legend>${inp("client", "Client name")}${area("clientInfo", "Client address and contact", "Street\nTown, state, ZIP\nPhone or email")}</fieldset><fieldset><legend>Project</legend>${area("job", "Job name or address", "e.g. Kitchen remodel, 12 Main Street")}</fieldset></div>
        <fieldset><legend>Work and materials</legend><div id="inv-items">${cur.items.map(itemRow).join("")}</div><button type="button" class="btn line" data-act="add">Add a line</button></fieldset>
        <div class="inv-cols"><fieldset><legend>Notes</legend>${area("notes", "Payment instructions or notes", "e.g. Make checks payable to Creative Millwork")}</fieldset>
        <fieldset><legend>Totals</legend><div class="inv-two">${inp("tax", "Sales tax %", 'inputmode="decimal" placeholder="0"')}${inp("paid", "Deposit or paid so far", 'inputmode="decimal" placeholder="0.00"')}</div><div class="inv-sums" id="inv-sums">${sums()}</div></fieldset></div>
      </div><aside><h2>Saved invoices</h2><div id="inv-list"></div></aside></div></div>`;
    root.querySelectorAll("textarea").forEach(grow); drawList();
  }
  const grow = (t) => { t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; };
  function drawList() {
    const el = root?.querySelector("#inv-list"); if (!el) return;
    el.innerHTML = all.length ? all.map((v) => { const t = totals(v); return `<div class="inv-item${v.id === cur.id ? " on" : ""}"><button type="button" data-act="open" data-id="${v.id}"><b>${esc(v.no)}</b> ${esc(v.client || "No client yet")}<small>${esc(nice(v.date))}, ${t.total > 0 && t.due <= 0 ? "paid" : money(t.due) + " due"}</small></button><button type="button" data-act="del" data-id="${v.id}" aria-label="Delete invoice ${esc(v.no)}">Delete</button></div>`; }).join("") : `<p>None yet. An invoice is saved here as soon as you start filling it in.</p>`;
  }

  /* ---------- the printed page ---------- */
  function paper() {
    const v = cur, t = totals(v), br = (s) => esc(s).replace(/\n/g, "<br>"), items = v.items.filter((r) => r.what.trim() || r.price);
    let p = document.getElementById("print"); if (!p) { p = document.createElement("div"); p.id = "print"; document.body.append(p); }
    p.innerHTML = `<header><div><h1>${esc(v.name)}</h1><p>${[br(v.address), esc(v.phone), esc(v.email)].filter(Boolean).join("<br>")}</p></div><div><h2>Invoice</h2><p>Number: <b>${esc(v.no)}</b><br>Date: ${nice(v.date)}${v.due ? `<br>Due: <b>${nice(v.due)}</b>` : ""}</p></div></header>
      <section><div><h3>Bill to</h3><p><b>${esc(v.client)}</b><br>${br(v.clientInfo)}</p></div>${v.job ? `<div><h3>Project</h3><p>${br(v.job)}</p></div>` : ""}</section>
      <table><thead><tr><th>Description</th><th>Qty</th><th>Price each</th><th>Amount</th></tr></thead><tbody>${items.map((r) => `<tr><td>${br(r.what)}</td><td>${esc(r.qty)}</td><td>${money(cents(r.price))}</td><td>${money(line(r))}</td></tr>`).join("")}</tbody></table>
      <div class="end"><div>${v.notes ? `<h3>Notes</h3><p>${br(v.notes)}</p>` : ""}</div><dl><dt>Subtotal</dt><dd>${money(t.sub)}</dd>${t.tax ? `<dt>Sales tax (${num(v.tax)}%)</dt><dd>${money(t.tax)}</dd>` : ""}<dt>Total</dt><dd>${money(t.total)}</dd>${t.paid ? `<dt>Paid</dt><dd>${money(-t.paid)}</dd>` : ""}<dt class="due">Balance due</dt><dd class="due">${money(t.due)}</dd></dl></div>`;
  }
  function print() {
    if (!cur.client.trim()) { root.querySelector("#inv-client").focus(); return say("Add the client's name first.", true); }
    if (!cur.items.some((r) => line(r))) { root.querySelector('[data-i="price"]').focus(); return say("Add at least one line with a price.", true); }
    if (window.claude || /claude/.test(location.hostname)) return say("Printing works on the live website, not in this preview.", true);
    paper(); const t = document.title; document.title = `Invoice ${cur.no} - ${cur.client}`.replace(/[\\/:*?"<>|]/g, " ");
    addEventListener("afterprint", () => { document.title = t; }, { once: true }); window.print();
  }

  function onInput(e) {
    const el = e.target, k = el.dataset.k, i = el.dataset.i; if (!k && !i) return;
    if (k) { cur[k] = el.value; if (k === "due") { cur.terms = ""; root.querySelector("#inv-terms").value = ""; } if (k === "terms" || k === "date") { applyTerms(cur); root.querySelector("#inv-due").value = cur.due; } }
    else { const r = el.closest(".inv-row"), it = cur.items[+r.dataset.n]; it[i] = el.value; r.querySelector("b").textContent = money(line(it)); }
    if (el.tagName === "TEXTAREA") grow(el);
    root.querySelector("#inv-sums").innerHTML = sums(); save();
  }
  function onClick(e) {
    const b = e.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act, find = () => all.find((v) => v.id === b.dataset.id);
    if (a === "print") print();
    if (a === "add") { cur.items.push(row()); items(); [...root.querySelectorAll('[data-i="what"]')].pop().focus(); }
    if (a === "drop") { cur.items.splice(+b.closest(".inv-row").dataset.n, 1); if (!cur.items.length) cur.items.push(row()); items(); save(); }
    if (a === "new") { cur = fresh(); draw(); root.querySelector("#inv-client").focus(); say("New invoice started"); }
    if (a === "copy") { cur = fresh(cur); draw(); save(); say(`Copied to invoice ${cur.no}`); }
    if (a === "open") { cur = find(); draw(); scrollTo(0, 0); }
    if (a === "del") {
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Delete for good?"; return; }
      const v = find(); all = all.filter((x) => x !== v); write(KEY, all); if (cur.id === v.id) { cur = fresh(); draw(); } else drawList(); say(`Invoice ${v.no} deleted`);
    }
  }
  function items() { root.querySelector("#inv-items").innerHTML = cur.items.map(itemRow).join(""); root.querySelectorAll("#inv-items textarea").forEach(grow); root.querySelector("#inv-sums").innerHTML = sums(); }

  window.Invoice = {
    mount(el, s) { site = s; all = read(KEY, []); if (!Array.isArray(all)) all = []; cur = (cur && all.find((v) => v.id === cur.id)) || cur || fresh(); root = document.createElement("div"); el.replaceChildren(root); root.addEventListener("input", onInput); root.addEventListener("click", onClick); draw(); },
  };
  addEventListener("beforeprint", () => { if (location.hash === "#invoice" && cur) { document.body.classList.add("print-invoice"); paper(); } });
  addEventListener("afterprint", () => document.body.classList.remove("print-invoice"));
})();
