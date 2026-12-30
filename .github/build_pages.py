"""Makes one page per service (kitchens, vanities and so on) so each can be found on Google by itself.

Runs automatically on GitHub after build_gallery.py. The words come from "services" in content.json, the header
and footer from index.html, the photos from gallery.json. Also writes sitemap.xml and the home page's search details.
"""
import json, re, sys
from html import escape as esc
from pathlib import Path
from urllib.parse import quote

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "_site")
C = json.loads((OUT / "content.json").read_text(encoding="utf-8"))
G = {c["name"]: c for c in json.loads((OUT / "gallery.json").read_text(encoding="utf-8"))["categories"]}
S, services = C["site"], C.get("services", [])
base = S["url"].rstrip("/") + "/"
shell = (OUT / "index.html").read_text(encoding="utf-8")
slug = lambda s: re.sub(r"^-|-$", "", re.sub(r"[^a-z0-9]+", "-", s.lower().replace("&", "and")))
sample = lambda src: bool(re.search(r"(^|/)sample[-_ ]?\d*\.\w+$", src or "", re.I))
ld = lambda d: '<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False).replace("<", "\\u003c") + "</script>"

digits = re.sub(r"\D", "", S.get("phone", ""))
business = {"@type": "HomeAndConstructionBusiness", "@id": base + "#business", "name": S["name"], "url": base,
            "image": base + "images/kitchen.jpg", "logo": base + "images/logo.png", "areaServed": [{"@type": "State", "name": n} for n in ("New York", "New Jersey")]}
if digits: business["telephone"] = "+1-" + "-".join((digits[-10:-7], digits[-7:-4], digits[-4:]))
if S.get("email"): business["email"] = S["email"]
if S.get("address", {}).get("street"):
    a = S["address"]; business["address"] = {"@type": "PostalAddress", "streetAddress": a["street"], "addressLocality": a["city"], "addressRegion": a["state"], "postalCode": a["zip"], "addressCountry": "US"}


def head(page, title, desc, path, image, data):
    full = f"{title} | {S['name']}"
    page = re.sub(r"<title>.*?</title>", lambda m: f"<title>{esc(full)}</title>", page, count=1)
    page = re.sub(r'<meta name="description" content=".*?">', lambda m: f'<meta name="description" content="{esc(desc)}">', page, count=1)
    page = re.sub(r'<meta property="og:title" content=".*?">', lambda m: f'<meta property="og:title" content="{esc(full)}">', page, count=1)
    extra = f'<link rel="canonical" href="{base + path}">\n<meta property="og:url" content="{base + path}">\n<meta property="og:type" content="website">\n<meta property="og:image" content="{base + quote(image)}">\n'
    if S.get("googleVerification"): extra += f'<meta name="google-site-verification" content="{esc(S["googleVerification"])}">\n'
    page = re.sub(r'<meta property="og:description" content=".*?">', lambda m: f'<meta property="og:description" content="{esc(desc)}">\n{extra}{ld({"@context": "https://schema.org", "@graph": data})}', page, count=1)
    return page


links = "".join(f'<a href="{s["file"]}.html">{esc(s["name"])}</a>' for s in services)
shell = shell.replace('<div class="flinks" id="services"></div>', f'<div class="flinks" id="services">{links}</div>')
if S.get("allCaps"): shell = shell.replace("<body>", '<body class="caps">', 1)
steps = "".join(f'<li><h3>{esc(x["title"])}</h3><p>{esc(x["text"])}</p></li>' for x in C["process"]["steps"])
call = f' or call <a href="tel:{digits}">{esc(S["phone"])}</a>' if digits else ""

for s in services:
    cat = G.get(s["category"], {"items": []}); shots = [p for i in cat["items"] for p in i["photos"]]
    real = [p for p in shots if not sample(p["src"])]
    hero = real[0]["src"] if real else s["image"]
    cards = ""; stock = not real
    by = {i["name"]: i for i in cat["items"]}
    for name, text in s["items"].items():
        i = by.get(name, {"photos": []}); own = [p for p in i["photos"] if not sample(p["src"])]
        img = (own or i["photos"] or [None])[0]
        stock = stock or bool(img and not own)
        pic = f'<div class="pic"><img src="{quote(img["thumb"])}" alt="{esc(name)}" loading="lazy"></div>' if img else ""
        cards += f'<a class="card" href="./#work-{slug(s["category"])}--{slug(name)}">{pic}<h3>{esc(name)}</h3><p>{esc(text)}</p></a>'
    note = '<p class="stock">Photos show examples of the style of work we build. Finished projects are coming soon.</p>' if stock and S.get("samplePhotos") is not False else ""
    choices = "".join(f'<li><h3>{esc(x["title"])}</h3><p>{esc(x["text"])}</p></li>' for x in s["choices"])
    faq = "".join(f'<div><h3>{esc(x["q"])}</h3><p>{esc(x["a"])}</p></div>' for x in s["questions"])
    others = "".join(f'<a href="{o["file"]}.html">{esc(o["name"])}</a>' for o in services if o is not s)
    get = f'./#quote-{s["quote"]}'
    main = f'''<section class="wrap about svc"><div><div class="crumbs"><a href="./">Home</a> / <span>{esc(s["name"])}</span></div><h1>{esc(s["title"])}</h1><p class="body">{esc(s["intro"])}</p><div class="row"><a class="btn" href="{get}">Get a quote</a><a class="btn line" href="./#work-{slug(s["category"])}">See photos</a></div></div><div class="pic"><img src="{quote(hero)}" alt="{esc(s["name"])}" fetchpriority="high"></div></section>
    <section class="wrap svc-part"><div class="head"><h2>What we build</h2><div>{note}</div></div><div class="cards svc-cards">{cards}</div></section>
    <section class="wrap svc-part"><h2>{esc(s["choicesTitle"])}</h2><ul class="choices">{choices}</ul></section>
    <section class="band sec"><div class="wrap"><h2>{esc(C["process"]["title"])}</h2><ol class="steps">{steps}</ol></div></section>
    <section class="wrap svc-part faq"><h2>Common questions</h2><div>{faq}</div></section>
    <section class="wrap svc-part others"><h2>We also build</h2><div class="row">{others}</div></section>
    <section class="ask"><div class="wrap"><div><h2>{esc(C["quote"]["title"])}</h2><p>{esc(C["quote"]["text"])} Fill in the form{call}.</p></div><a class="btn" href="{get}">Get a quote</a></div></section>'''
    path = s["file"] + ".html"
    page = shell.replace('<main id="app" tabindex="-1"></main>', f'<main id="app" tabindex="-1">{main}</main>')
    page = page.replace("<body", '<body data-page="service"', 1)
    page = re.sub(r'href="#(home|work|about|process|tools|quote)"', lambda m: 'href="./"' if m[1] == "home" else f'href="./#{m[1]}"', page)
    page = re.sub(r'<meta name="claude:search".*?>\n', "", page)
    page = re.sub(r'<script src="(drawings|invoice|catalog|planner|tools)\.js[^"]*"></script>\n', "", page)
    page = head(page, s["title"], s["description"], path, hero, [
        {"@type": "Service", "name": s["title"], "serviceType": s["name"], "description": s["description"], "url": base + path, "provider": business, "areaServed": business["areaServed"]},
        {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": base}, {"@type": "ListItem", "position": 2, "name": s["name"], "item": base + path}]}])
    (OUT / path).write_text(page, encoding="utf-8")

(OUT / "index.html").write_text(head(shell, S["homeTitle"], S["homeDescription"], "", "images/kitchen.jpg", [business, {"@type": "WebSite", "name": S["name"], "url": base}]), encoding="utf-8")
urls = "".join(f"  <url><loc>{base}{p}</loc></url>\n" for p in [""] + [s["file"] + ".html" for s in services])
(OUT / "sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}</urlset>\n', encoding="utf-8")
print(f"{len(services)} service pages, sitemap.xml")
