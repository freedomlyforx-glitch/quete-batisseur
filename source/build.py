#!/usr/bin/env python3
"""Assemble le jeu : source/*.html + source/*.js -> index.html, sw.js et version.json à la racine du dépôt.

À lancer après toute modification du code :  python3 source/build.py
(Inutile quand on ne change que sage.json.)
"""
import datetime, json, pathlib, re, subprocess, sys

src = pathlib.Path(__file__).resolve().parent
root = src.parent
build = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%d-%H%M%S")

page = "".join((src / n).read_text(encoding="utf-8") for n in ("head.html", "art.js", "world.js", "main.js", "tail.html"))
assert page.count("__BUILD__") == 1, "le repère de version doit apparaître une seule fois"
page = page.replace("__BUILD__", build)
(root / "index.html").write_text(page, encoding="utf-8")
(root / "version.json").write_text(json.dumps({"build": build}) + "\n", encoding="utf-8")

# Service worker : réseau d'abord (toujours la dernière version en ligne), copie locale pour jouer hors connexion.
(root / "sw.js").write_text(
    'const C="qb-' + build + '",F=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png"];\n'
    'self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:"reload"})))))});\n'
    'self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));\n'
    'self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin||/(sage|version)\\.json$/.test(u.pathname))return;\n'
    '  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp)).catch(()=>{})}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});\n',
    encoding="utf-8")

# Vérifie la syntaxe du script si node est disponible.
js = re.findall(r"<script>(.*?)</script>", page, re.S)[0]
tmp = root / ".verif.js"
tmp.write_text(js, encoding="utf-8")
try:
    r = subprocess.run(["node", "--check", str(tmp)], capture_output=True, text=True)
    if r.returncode:
        sys.exit("ERREUR de syntaxe :\n" + r.stderr)
    print("syntaxe OK")
except FileNotFoundError:
    print("node absent : syntaxe non vérifiée")
finally:
    tmp.unlink(missing_ok=True)
print("version", build, "-", len(page), "octets")
