/* Creative Millwork site. Text comes from content.json, photos from gallery.json (built from the photos folder). */
(function () {
  let C, cats = [], homeItems = [], route = {}, like = "";
  const $ = (s, r = document) => r.querySelector(s), app = $("#app");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const slug = (s) => String(s).toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const url = (p) => String(p || "").split("/").map(encodeURIComponent).join("/");
  const count = (c) => c.items.reduce((n, i) => n + i.photos.length, 0);
  const plural = (n) => n + (n === 1 ? " photo" : " photos");
  const catLink = (c) => "#work-" + slug(c.name), itemLink = (c, i) => catLink(c) + "--" + slug(i.name);
  const servicePage = (c) => (C.services || []).find((s) => s.category === c.name);   // each service has its own page, made by .github/build_pages.py
  const allPhotos = () => cats.flatMap((c) => c.items.flatMap((i) => i.photos.map((p) => ({ ...p, c, i, find: [c.name, i.name, c.description, i.description, p.file].join(" ").toLowerCase() }))));

  /* ---------- quote form: one short set of questions per kind of project ---------- */
  const STYLE = ["Door style", ["Not sure yet", "Shaker", "Flat panel", "Raised panel", "Inset", "Glass or open shelves"]];
  const FINISH = ["Finish", ["Not sure yet", "Painted", "Stained wood", "Natural wood", "Laminate"]];
  const TYPES = [
    { k: "kitchen", name: "Kitchen", text: "Full kitchens, islands and pantries", ask: [["Room size", 'Inches, e.g. 144" x 168", 96" ceiling'], STYLE, FINISH, ["Countertops", ["Not sure yet", "Keeping what I have", "Need new ones too"]]] },
    { k: "bathroom", name: "Bathroom", text: "Vanities, linen cabinets and storage", ask: [["Vanity size", 'e.g. 60" wide, double sink'], STYLE, FINISH] },
    { k: "built-in", name: "Built-in", text: "Bookcases, media walls and mudrooms", ask: [["Wall size", "Width and ceiling height in inches"], ["What will it hold?", "Books, a TV, coats and shoes"], FINISH] },
    { k: "closet", name: "Closet", text: "Walk-in closets and wardrobes", ask: [["Closet size", "Width, depth and height in inches"], ["What do you need?", "Hanging, drawers, shoes, island"], FINISH] },
    { k: "millwork", name: "Millwork and trim", text: "Wall paneling, doors, trim and mouldings", ask: [["Rooms or areas", "e.g. dining room and stairs"], ["Approximate length or area", "Rough numbers are fine"], FINISH] },
    { k: "commercial", name: "Commercial", text: "Reception desks, bars, shops and offices", ask: [["Business name", ""], ["Do you have plans?", ["Not yet", "Yes, architect's drawings", "Yes, a sketch"]], ["Size", "Approximate is fine"]] },
    { k: "other", name: "Something else", text: "Furniture, a repair or an idea of your own", ask: [["Approximate size", "Rough numbers are fine"], FINISH] },
  ];
  const typeFor = (name) => ([[/vanit|bath|linen/i, "bathroom"], [/recept|commerc|bar|restaur|office|retail/i, "commercial"], [/closet|wardrobe/i, "closet"], [/panel|trim|door|mould|mold/i, "millwork"], [/built|book|media|mudroom|shel|laundry/i, "built-in"], [/kitchen|island|pantr/i, "kitchen"]].find(([r]) => r.test(name)) || [0, "other"])[1];

  /* ---------- sample photos: files named sample-... are stand-ins, explained in one line on the page, and drop out once a folder has a real photo ---------- */
  const isSample = (src) => /(^|\/)sample[-_ ]?\d*\.\w+$/i.test(src || "");
  const STOCK = `<p class="stock">Photos show examples of the style of work we build. Finished projects are coming soon.</p>`;
  const note = (list) => list.some((p) => isSample(p.src)) ? STOCK : "";
  const quotePic = (t) => cats.filter((c) => typeFor(c.name) === t.k).map((c) => c.cover).find((s) => s && !isSample(s.replace(/^thumbs\//, ""))) || `images/quote/${t.k}.jpg`;   // a real project photo replaces the stand-in by itself
  function sortSamples(list) {
    const homeReal = list.some((c) => /^home ?page$/i.test(c.name.trim()) && c.items.some((i) => i.photos.some((p) => !isSample(p.src))));
    for (const c of list) {
      const home = /^home ?page$/i.test(c.name.trim());
      for (const i of c.items) {
        if (C.site.samplePhotos === false || i.photos.some((p) => !isSample(p.src)) || (home && homeReal)) i.photos = i.photos.filter((p) => !isSample(p.src));
        i.cover = (i.photos.find((p) => p.file === i.coverFile) || i.photos[0])?.thumb || "";
      }
      const covers = c.items.map((i) => i.cover).filter(Boolean); c.cover = covers.find((x) => !isSample(x)) || covers[0] || "";
    }
  }

  /* ---------- pieces ---------- */
  const art = (name) => Drawings.svg(Drawings.pick(name));
  const pic = (src, name) => `<div class="pic">${src ? `<img src="${url(src)}" alt="${esc(name)}" loading="lazy">` : art(name)}</div>`;
  const card = (href, src, name, text, draw) => `<a class="card" href="${href}">${pic(src, draw || name)}<h3>${esc(name)}</h3><p>${esc(text)}</p></a>`;
  const catCards = (list, toService) => `<div class="cards">${list.map((c) => card(toService && servicePage(c) ? servicePage(c).file + ".html" : catLink(c), c.cover, c.name, c.items.map((i) => i.name).filter((n) => n !== c.name).join(", "))).join("")}</div>`;
  const itemCards = (c, list) => `<div class="cards">${list.map((i) => card(itemLink(c, i), i.cover, i.name, i.photos.length ? (isSample(i.cover) ? "Photos coming soon" : plural(i.photos.length)) : "Photos coming soon")).join("")}</div>`;
  const figures = (list, caption) => `<div class="photos">${list.map((p) => `<figure><button type="button" data-photo="${p.n}" aria-label="Open photo: ${esc(p.label)}"><img src="${url(p.thumb)}" ${p.w ? `width="${p.w}" height="${p.h}"` : ""} alt="${esc(p.label)}" loading="lazy"></button>${caption ? `<figcaption>${esc(p.label)}</figcaption>` : ""}</figure>`).join("")}</div>`;
  const quoteBtn = (name) => `<p class="after"><a class="btn" href="#quote-${typeFor(name)}" data-like="${esc(name)}">Get a quote for something like this</a></p>`;

  /* ---------- pages ---------- */
  function picks() {   // photos/Homepage first, then "featured" in content.json, then one photo from each project
    if (homeItems.length) return homeItems.slice(0, 9);
    const all = allPhotos(), chosen = (C.featured || []).map((n) => all.find((p) => p.file === n || p.path === n)).filter(Boolean);
    return chosen.length ? chosen.slice(0, 9).map((p) => ({ title: p.i.name, photos: [p] })) : cats.flatMap((c) => c.items.filter((i) => i.photos.length).map((i) => ({ title: i.name, photos: i.photos }))).slice(0, 5);
  }
  function home() {
    const h = C.hero, p = picks(), ig = String(C.site.instagram || "").replace(/^@/, "");
    return `<section class="hero"><h1>${esc(h.title)}</h1><div class="show">
      ${h.image ? `<div class="stage"><img src="${url(h.image)}" alt=""></div>` : `<div class="stage" id="stage">${Drawings.hero()}<div class="built"><img src="images/kitchen.jpg" srcset="images/kitchen-phone.jpg 1800w, images/kitchen.jpg 2400w" sizes="(max-width: 900px) 100vw, 1300px" alt="Finished kitchen with gray and white shaker cabinets, a walnut island, brass pulls and a wood-trimmed range hood" draggable="false"></div>
        <input type="range" id="reveal" min="0" max="100" step="0.5" value="50" aria-label="Slide left to turn the kitchen drawing into the finished kitchen">
        <div class="grip"><svg viewBox="0 0 54 54"><path d="M21 19l-8 8 8 8M33 19l8 8-8 8"/></svg></div></div>
      <p class="hint">Drag across the kitchen to go from shop drawing to finished cabinets.${C.site.samplePhotos === false ? "" : " This kitchen is an example of the style we build."}</p>`}</div></section>
    <section class="sec"><div class="wrap"><div class="head"><h2>${esc(C.work.title)}</h2><div><p>${esc(C.work.text)}</p>${note(allPhotos())}</div></div>
      ${p.length ? `<div class="picks${p.length < 4 ? " few" : ""}">${p.map((x, n) => `<button type="button" class="pick" data-pick="${n}"><img src="${url(x.photos[0].thumb)}" alt="" loading="lazy"><span>${esc(x.title)}</span></button>`).join("")}</div>` : ""}
      ${catCards(cats, true)}<p class="after"><a class="btn line" href="#work">See all projects</a></p></div></section>
    ${ig ? `<section class="wrap" style="padding-bottom:80px"><div class="ig" id="ig"></div><a class="btn line" href="https://www.instagram.com/${encodeURIComponent(ig)}/" target="_blank" rel="noopener">Follow @${esc(ig)} on Instagram</a></section>` : ""}
    <section class="wrap about" id="about" style="padding-bottom:clamp(60px,8vw,108px)">${pic(C.about.image, "Media wall")}<div><h2>${esc(C.about.title)}</h2><div class="body">${esc(C.about.text)}</div></div></section>
    <section class="band sec" id="process"><div class="wrap"><h2>${esc(C.process.title)}</h2><ol class="steps">${C.process.steps.map((s) => `<li><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join("")}</ol></div></section>
    <section class="ask"><div class="wrap"><div><h2>${esc(C.quote.title)}</h2><p>${esc(C.quote.text)}</p></div><a class="btn" href="#quote">Get a quote</a></div></section>`;
  }

  let filter = "All", query = "", shown = [];
  function results() {
    const q = query.trim().toLowerCase(), all = allPhotos(), inCat = (c) => filter === "All" || c.name === filter;
    if (!all.length) {
      const list = cats.filter((c) => inCat(c) && (!q || [c.name, ...c.items.map((i) => i.name)].join(" ").toLowerCase().includes(q)));
      return list.length ? catCards(list) + `<p class="empty">Photos of finished projects are coming soon.</p>` : `<p class="empty">Nothing matches “${esc(query.trim())}”. Try another word or category.</p>`;
    }
    shown = all.filter((p) => inCat(p.c) && (!q || p.find.includes(q)));
    if (!shown.length) return `<p class="empty">Nothing matches “${esc(query.trim())}”. Try another word or category.</p>`;
    const list = shown.map((p, n) => ({ ...p, n, label: p.i.name }));
    return cats.filter((c) => list.some((p) => p.c === c)).map((c) => `<section class="group"><h2><a href="${catLink(c)}">${esc(c.name)}</a></h2>${figures(list.filter((p) => p.c === c), true)}</section>`).join("");
  }
  function work() {
    const any = cats.some(count), list = cats.filter((c) => !any || count(c));
    return `<div class="page wrap"><h1>${esc(C.work.title)}</h1><p class="desc">${esc(C.work.text)}</p>${note(allPhotos())}
      <div class="bar"><input type="search" id="search" value="${esc(query)}" placeholder="Search projects: vanity, oak, bookcase" aria-label="Search projects">
      <div class="chips">${["All", ...list.map((c) => c.name)].map((n) => `<button type="button" class="chip" data-filter="${esc(n)}" aria-pressed="${n === filter}">${esc(n)}</button>`).join("")}</div></div>
      <div id="results" aria-live="polite">${results()}</div></div>`;
  }
  function category(c) {
    const withPhotos = c.items.filter((i) => i.photos.length);
    return `<div class="page wrap"><div class="crumbs"><a href="#work">Work</a> / <span>${esc(c.name)}</span></div><h1>${esc(c.name)}</h1><p class="desc">${esc(c.description)}</p>${note(c.items.flatMap((i) => i.photos))}<div style="height:28px"></div>
      ${itemCards(c, withPhotos.length ? withPhotos : c.items)}${quoteBtn(c.name)}</div>`;
  }
  function item(c, i) {
    shown = i.photos; const more = c.items.filter((x) => x !== i && (x.photos.length || !count(c)));
    return `<div class="page wrap"><div class="crumbs"><a href="#work">Work</a> / <a href="${catLink(c)}">${esc(c.name)}</a> / <span>${esc(i.name)}</span></div><h1>${esc(i.name)}</h1><p class="desc">${esc(i.description)}</p>${note(i.photos)}<div style="height:28px"></div>
      ${i.photos.length ? figures(i.photos.map((p, n) => ({ ...p, n, label: i.name })), false) : `<p class="empty" style="margin:0">Photos of ${esc(i.name.toLowerCase())} are coming soon.</p>`}${quoteBtn(i.name)}
      ${more.length ? `<div class="more"><h2>More in ${esc(c.name)}</h2>${itemCards(c, more)}</div>` : ""}</div>`;
  }
  const talk = () => { const s = C.site, a = [s.phone && `call <a href="tel:${esc(s.phone.replace(/[^\d+]/g, ""))}">${esc(s.phone)}</a>`, s.email && `email <a class="email" href="mailto:${esc(s.email)}">${esc(s.email)}</a>`].filter(Boolean); return a.length ? `<p class="talk">Prefer to talk? You can ${a.join(" or ")}.</p>` : ""; };
  function quote(k) {
    const t = TYPES.find((x) => x.k === k), plan = Planner.attached(k);
    if (!t) return `<div class="page wrap"><h1>What would you like built?</h1><p class="desc">Pick the closest match and we'll ask a few questions about it.</p>${talk()}${TYPES.some((x) => /^images\//.test(quotePic(x))) ? STOCK : ""}<div class="cards types">${TYPES.map((x) => card("#quote-" + x.k, quotePic(x), x.name, x.text)).join("")}</div></div>`;
    const field = ([label, opt], n) => `<label>${esc(label)}${Array.isArray(opt) ? `<select id="q${n}" name="${esc(label)}">${opt.map((o) => `<option>${esc(o)}</option>`).join("")}</select>` : `<input id="q${n}" name="${esc(label)}" placeholder="${esc(opt)}">`}</label>`;
    return `<div class="page wrap split"><div><div class="crumbs"><a href="#quote">Get a quote</a> / <span>${esc(t.name)}</span></div><h1>${esc(t.name)}</h1><p class="desc">Fill in what you know and skip the rest. Photos of the space help us the most.</p>${talk()}<p class="after" style="margin-top:20px"><a href="#quote" style="color:var(--link)">Choose a different project</a></p>${pic(quotePic(t), t.name)}</div>
      <form id="form" data-k="${k}" novalidate><input type="hidden" name="Project" value="${esc(t.name)}">${Planner.types.includes(k) ? Planner.offer(k) : ""}
      ${like ? `<p class="full like">Similar to: <b>${esc(like)}</b><input type="hidden" name="Similar to" value="${esc(like)}"></p>` : ""}
      <label>Name (required)<input id="f-name" name="Name" required autocomplete="name"></label><label>Email (required)<input id="f-email" name="email" type="email" required autocomplete="email"></label>
      <label>Phone<input id="f-phone" name="Phone" type="tel" autocomplete="tel"></label><label>Town<input id="f-town" name="Town" autocomplete="address-level2"></label>
      ${t.ask.filter(([l]) => !plan || ["Countertops", "What will it hold?", "What do you need?"].includes(l)).map(field).join("")}
      <label>Budget<input id="f-budget" name="Budget" placeholder="e.g. $15,000, or not sure yet"></label><label>When do you need it?<input id="f-when" name="Timeline" placeholder="e.g. this spring, no rush"></label>
      <label class="full">${plan ? "Anything else we should know?" : "Tell us about the project (required)"}<textarea id="f-details" name="Details" ${plan ? "" : "required"} placeholder="What you want built, where it goes and anything that matters to you"></textarea></label>
      <div class="full"><button type="button" class="drop" id="drop"><b>Add photos</b> of the space, sketches or inspiration<small>Up to 6 pictures. Tap to choose, or drag them here.</small></button><div class="thumbs" id="thumbs"></div></div>
      <input class="hp" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true">
      <div class="full"><button class="btn" type="submit">Send request</button></div><p class="note full" role="status" hidden></p></form></div>`;
  }
  const simple = (title, text) => `<div class="page wrap"><h1>${title}</h1><p class="desc">${text}</p><p class="after"><a class="btn" href="#work">See our work</a></p></div>`;

  /* ---------- sending: the form is emailed through FormSubmit to site.email ---------- */
  async function shrink(file) {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }), k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height)), cv = document.createElement("canvas");
    cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k); const x = cv.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(bmp, 0, 0, cv.width, cv.height);
    return new Promise((ok) => cv.toBlob(ok, "image/jpeg", .84));
  }
  function wireForm() {
    const form = $("#form"); if (!form) return;
    const pics = [], drop = $("#drop"), note = $(".note", form), say = (m, err) => { note.hidden = !m; note.textContent = m; note.classList.toggle("err", !!err); };
    const draw = () => { $("#thumbs").innerHTML = pics.map((p, i) => `<div><img src="${p.url}" alt="Photo ${i + 1}"><button type="button" data-rm="${i}" aria-label="Remove photo ${i + 1}">×</button></div>`).join(""); };
    const add = async (files) => { say(""); for (const f of files) { if (pics.length >= 6) { say("That's 6 pictures, the most we can take. Remove one to add another."); break; } try { const blob = await shrink(f); pics.push({ blob, url: URL.createObjectURL(blob) }); draw(); } catch { say(`${f.name} couldn't be opened. Try a JPG or PNG.`, true); } } };
    drop.onclick = () => { const i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; i.multiple = true; i.onchange = () => add(i.files); i.click(); };
    drop.ondragover = (e) => { e.preventDefault(); drop.classList.add("over"); }; drop.ondragleave = () => drop.classList.remove("over"); drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove("over"); add(e.dataTransfer.files); };
    $("#thumbs").onclick = (e) => { const b = e.target.closest("[data-rm]"); if (b) { URL.revokeObjectURL(pics.splice(+b.dataset.rm, 1)[0].url); draw(); } };
    const off = $("[data-unplan]", form); if (off) off.onclick = () => { const keep = [...form.querySelectorAll("[id][name]")].map((x) => [x.id, x.value]); const k = form.dataset.k; Planner.remove(k); form.closest(".page").outerHTML = quote(k); for (const [id, v] of keep) { const x = document.getElementById(id); if (x) x.value = v; } wireForm(); };
    form.onsubmit = async (e) => {
      e.preventDefault(); if (form._honey.value) return;
      const bad = [...form.querySelectorAll("[required]")].find((el) => !el.value.trim());
      if (bad) { bad.focus(); return say($("#f-details").required ? "Please fill in your name, email and a few words about the project." : "Please fill in your name and email.", true); }
      if (!/^\S+@\S+\.\S+$/.test(form.email.value.trim())) { form.email.focus(); return say("That email address doesn't look complete.", true); }
      if (!C.site.email) return say("This form isn't connected to an email address yet, so nothing was sent.", true);
      if (window.claude || /claude/.test(location.hostname)) return say("This is a preview, so nothing was sent. Requests will go through once the website is online.");
      if (pics.reduce((n, p) => n + p.blob.size, 0) > 9.5e6) return say("The photos are too large to send together. Remove one or two and try again.", true);
      const out = document.createElement("form"); out.method = "POST"; out.enctype = "multipart/form-data"; out.hidden = true; out.action = "https://formsubmit.co/" + encodeURIComponent(C.site.email);
      const put = (n, v) => { const i = document.createElement("input"); i.type = "hidden"; i.name = n; i.value = v; out.append(i); };
      put("_subject", `Quote request: ${form.Project.value} from ${form.Name.value}`); put("_template", "table"); put("_captcha", "false"); put("_replyto", form.email.value.trim()); put("_next", location.href.split("#")[0] + "#thanks");
      for (const [k, v] of new FormData(form)) if (k !== "_honey" && String(v).trim()) put(k, String(v).trim());
      pics.forEach((p, n) => { const i = document.createElement("input"), dt = new DataTransfer(); i.type = "file"; i.name = "photo" + (n + 1); dt.items.add(new File([p.blob], `photo-${n + 1}.jpg`, { type: "image/jpeg" })); i.files = dt.files; out.append(i); });
      const b = $("[type=submit]", form); b.disabled = true; b.textContent = "Sending"; const plan = Planner.attached(form.dataset.k);
      if (plan) {   // the layout in words, a drawing, and a link that loads it into the shop's estimator
        put(`${Planner.name(plan)} plan`, Planner.words(plan).join("\n")); put("Price this job (shop only)", `${location.href.split(/[?#]/)[0]}#tools-estimator~${Planner.encode(plan)}`);
        try { const i = document.createElement("input"), dt = new DataTransfer(); i.type = "file"; i.name = "plan"; dt.items.add(new File([await Planner.picture(plan)], `${Planner.word(plan)}-plan.png`, { type: "image/png" })); i.files = dt.files; out.append(i); } catch (err) { console.error(err); }   // the words still go if the drawing can't be made
      }
      document.body.append(out); out.submit();
    };
  }

  /* ---------- the drawing-to-finished slider ---------- */
  function wireStage() {   // drag anywhere on the picture; only transforms change, so nothing is redrawn while it moves
    const s = $("#stage"); if (!s) return;
    const r = $("#reveal"), box = $(".built", s), img = $("img", box), grip = $(".grip", s);
    let touched = false, now = 50, goal = 50, gap = 0, frame = 0, left = 0, width = 1;
    const set = (v) => { now = +v; box.style.transform = grip.style.transform = `translate3d(${now}%,0,0)`; img.style.transform = `translate3d(${-now}%,0,0)`; };
    const at = (x) => Math.min(100, Math.max(0, (x - left) / width * 100));
    const paint = () => { gap *= .72; if (Math.abs(gap) < .15) gap = 0; set(goal + gap); frame = gap ? requestAnimationFrame(paint) : 0; };
    const follow = (x) => { goal = at(x); r.value = goal; frame ||= requestAnimationFrame(paint); };
    const start = (x) => { touched = true; gap = now - at(x); follow(x); };   // glides to the finger, then stays right under it
    const measure = () => { const b = s.getBoundingClientRect(); left = b.left; width = b.width; return b; };
    r.oninput = () => { touched = true; gap = 0; set(r.value); };   // keyboard and screen readers

    // mouse and pen
    let down = false;
    s.onpointerdown = (e) => { if (e.pointerType === "touch" || e.button) return; e.preventDefault(); measure(); down = true; s.setPointerCapture(e.pointerId); start(e.clientX); };
    s.onpointermove = (e) => { if (down) follow(e.clientX); };
    s.onpointerup = s.onpointercancel = () => { down = false; };

    // fingers: touch events, because Safari on iPhone drops pointer events as soon as it thinks the page might scroll
    let x0 = 0, y0 = 0, mode = "";   // "" undecided, "drag" moving the slider, "scroll" leaving the page to scroll
    s.addEventListener("touchstart", (e) => {
      if (e.touches.length > 1) { mode = "scroll"; return; }
      const f = e.touches[0], b = measure(); x0 = f.clientX; y0 = f.clientY; touched = true;
      const onKnob = Math.hypot(x0 - (left + width * now / 100), y0 - (b.top + b.height * .44)) < 44;
      mode = onKnob ? "drag" : ""; if (onKnob) start(x0);
    }, { passive: true });
    s.addEventListener("touchmove", (e) => {
      const f = e.touches[0], dx = Math.abs(f.clientX - x0), dy = Math.abs(f.clientY - y0);
      if (!mode && dx + dy > 2) { mode = dx >= dy * .7 ? "drag" : "scroll"; if (mode === "drag") start(f.clientX); }
      if (mode !== "drag") return;
      if (e.cancelable) e.preventDefault();
      follow(f.clientX);
    }, { passive: false });
    s.addEventListener("touchend", (e) => { if (!mode) start(e.changedTouches[0].clientX); mode = "scroll"; });
    s.addEventListener("touchcancel", () => { mode = "scroll"; });
    set(r.value);
    if (wireStage.done || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    wireStage.done = true; const t0 = performance.now();
    (function step(t) { if (touched || !s.isConnected) return; const k = Math.min(1, Math.max(0, (t - t0) / 1400)), v = 100 - 50 * (1 - (1 - k) ** 3); r.value = v; set(v); if (k < 1) requestAnimationFrame(step); })(t0);
  }
  async function wireInstagram() {
    const g = $("#ig"), feed = C.site.instagramFeed; if (!g || !feed) return;
    try { const d = await (await fetch(feed)).json(); g.innerHTML = (Array.isArray(d) ? d : d.posts || []).slice(0, 12).map((p) => { const src = p.sizes?.medium?.mediaUrl || p.thumbnailUrl || p.mediaUrl; return src ? `<a href="${esc(p.permalink)}" target="_blank" rel="noopener"><img src="${esc(src)}" alt="Instagram post" loading="lazy"></a>` : ""; }).join(""); } catch { g.innerHTML = ""; }
  }

  /* ---------- routing: #home #about #process #work #work-kitchens #work-kitchens--islands #quote #quote-kitchen #thanks ---------- */
  function render() {
    const h = location.hash.slice(1), old = route.h; let html = "", title = "", anchor = "", nav = "", planning = "";
    if (h === "app") return;
    if (h === "work") { html = work(); title = C.work.title; nav = "work"; }
    else if (h.startsWith("work-")) {
      const [a, b] = h.slice(5).split("--"), c = cats.find((x) => slug(x.name) === a), i = c && b && c.items.find((x) => slug(x.name) === b); nav = "work";
      html = i ? item(c, i) : c && !b ? category(c) : simple("That page has moved", "Try browsing all of our work instead."); title = i ? i.name : c ? c.name : "Not found";
    } else if (h === "quote-plan" || h.startsWith("quote-plan-")) { planning = Planner.types.includes(h.slice(11)) ? h.slice(11) : "kitchen"; html = "<div></div>"; title = Planner.title(planning); }
    else if (h === "quote" || h.startsWith("quote-")) { if (h === "quote") like = ""; html = quote(h.slice(6)); title = "Get a quote"; }
    else if (h === "invoice") { location.replace("#tools-invoice"); return; }   // the old address
    else if (h === "tools" || h.startsWith("tools-")) { html = "<div></div>"; title = Tools.title(h.slice(5)); nav = "tools"; }
    else if (h === "thanks") { html = simple("Thanks, your request is on its way", "We'll read it, look at your photos and get back to you."); title = "Request sent"; }
    else { anchor = h === "about" || h === "process" ? h : ""; nav = anchor; if (!(route.view === "home" && $(".hero"))) html = home(); }
    if (nav !== "tools") Tools.leave();
    const view = html && title ? h : "home"; route = { h, view };
    if (html) { app.innerHTML = html; if (nav === "tools") Tools.mount(app, C.site, h.slice(5)); if (planning) Planner.mount(app, planning); if (h === "thanks") Planner.sent(); wireStage(); wireForm(); wireInstagram(); }
    document.body.classList.toggle("on-tools", nav === "tools"); document.body.classList.toggle("on-invoice", h === "tools-invoice");
    document.title = `${title || C.site.homeTitle} | ${C.site.name}`;
    document.querySelectorAll("nav a").forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + nav && !!nav));
    if (anchor) $("#" + anchor).scrollIntoView(); else if (old !== undefined) scrollTo(0, 0);
  }

  /* ---------- photo viewer ---------- */
  const lb = $(".lb"); let list = [], at = 0, back = null, tx = null;
  const show = (n) => { at = (n + list.length) % list.length; $("img", lb).src = url(list[at].src); $("p", lb).textContent = `${at + 1} of ${list.length}`; };
  const open = (l, n) => { back = document.activeElement; list = l; show(n); lb.hidden = false; document.body.style.overflow = "hidden"; $(".x", lb).focus(); };
  const close = () => { lb.hidden = true; document.body.style.overflow = ""; back?.focus(); };
  $(".x", lb).onclick = close; $(".prev", lb).onclick = () => show(at - 1); $(".next", lb).onclick = () => show(at + 1); lb.onclick = (e) => { if (e.target === lb) close(); };
  lb.ontouchstart = (e) => { tx = e.touches[0].clientX; }; lb.ontouchend = (e) => { const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 50) show(at + (d < 0 ? 1 : -1)); };
  addEventListener("keydown", (e) => {
    if (lb.hidden) return; if (e.key === "Escape") close(); if (e.key === "ArrowLeft") show(at - 1); if (e.key === "ArrowRight") show(at + 1);
    if (e.key === "Tab") { const b = [...lb.querySelectorAll("button")], i = b.indexOf(document.activeElement); e.preventDefault(); b[(i + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus(); }
  });

  /* ---------- clicks ---------- */
  const menu = (on) => { document.body.classList.toggle("open", on); $(".menu").setAttribute("aria-expanded", on); };
  $(".menu").onclick = () => menu(!document.body.classList.contains("open"));
  $("#theme").onclick = () => { const r = document.documentElement, t = r.dataset.theme === "dark" ? "light" : "dark"; r.dataset.theme = t; try { localStorage.setItem("cm-look", t); } catch {} };
  document.addEventListener("click", (e) => {
    const on = (s) => e.target.closest(s); let b;
    if ((b = on("[data-photo]"))) open(shown, +b.dataset.photo);
    else if ((b = on("[data-pick]"))) open(picks()[+b.dataset.pick].photos, 0);
    else if ((b = on("[data-filter]"))) { filter = b.dataset.filter; document.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", c === b)); $("#results").innerHTML = results(); }
    if ((b = on("[data-like]"))) like = b.dataset.like;
    if ((b = on('a[href^="#"]'))) { menu(false); if (b.getAttribute("href") === location.hash) setTimeout(render); }
  });
  document.addEventListener("input", (e) => { if (e.target.id === "search") { query = e.target.value; $("#results").innerHTML = results(); } });

  /* ---------- start ---------- */
  const load = async (f) => { const r = await fetch(f, { cache: "no-cache" }); if (!r.ok) throw new Error(f + " " + r.status); return r.json(); };
  async function start(saved) {
    let g; [C, g] = await Promise.all([load("content.json"), load("gallery.json").catch(() => ({ categories: [] }))]);
    sortSamples(g.categories);
    const tidy = (n) => n.replace(/^\d+[\s._)-]+/, "").replace(/\.[a-z0-9]+$/i, "").trim() || n, isHome = (c) => /^home ?page$/i.test(c.name.trim());
    cats = g.categories.filter((c) => !isHome(c));
    for (const c of g.categories.filter(isHome)) for (const i of c.items) if (i.name === c.name) i.photos.forEach((p) => homeItems.push({ title: tidy(p.file).replace(/[-_]+/g, " "), photos: [p] })); else if (i.photos.length) homeItems.push({ title: tidy(i.name), photos: i.photos });
    const s = C.site, ig = String(s.instagram || "").replace(/^@/, "");
    $("#tools-tab").hidden = s.toolsTab === false;
    document.body.classList.toggle("caps", !!s.allCaps); $("#year").textContent = new Date().getFullYear();
    document.querySelectorAll("[data-bind]").forEach((el) => { el.textContent = s[el.dataset.bind] || ""; });
    $("#contact").innerHTML = (s.phone ? `<a href="tel:${esc(s.phone.replace(/[^\d+]/g, ""))}">${esc(s.phone)}</a>` : "") + (s.email ? `<a class="email" href="mailto:${esc(s.email)}">${esc(s.email)}</a>` : "") + (ig ? `<a href="https://www.instagram.com/${encodeURIComponent(ig)}/" target="_blank" rel="noopener">Instagram @${esc(ig)}</a>` : "") + (s.address?.street ? `<a class="addr" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.address.street}, ${s.address.city}, ${s.address.state} ${s.address.zip}`)}" target="_blank" rel="noopener">${esc(s.address.street)}<br>${esc(s.address.city)}, ${esc(s.address.state)} ${esc(s.address.zip)}</a>` : "") + (s.area ? `<p>${esc(s.area)}</p>` : "");
    if (saved?.like) like = saved.like;
    if (document.body.dataset.page) return;   // service pages arrive finished
    addEventListener("hashchange", render); render();
    for (const [id, v] of Object.entries(saved?.f || {})) { const el = document.getElementById(id); if (el) el.value = v; }
  }
  const go = (d) => start(d).catch((e) => { console.error(e); if (!document.body.dataset.page) app.innerHTML = simple("The page didn't load", "Check your connection and refresh."); });
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ like, f: Object.fromEntries([...document.querySelectorAll("#form [id][name]")].map((e) => [e.id, e.value])) }));
  hot?.ready ? hot.ready(go) : go(hot?.data);
})();
