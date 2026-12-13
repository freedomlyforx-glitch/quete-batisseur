#!/usr/bin/env python3
"""Assemble le jeu : source/*.html + source/*.js -> index.html, sw.js et version.json à la racine du dépôt.
(source/sw.js n'entre pas dans la page : il devient sw.js, à la racine.)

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

# Service worker : réseau d'abord (toujours la dernière version en ligne), copie locale pour jouer hors connexion,
# et affichage du rappel du matin. Sa source est source/sw.js : seul le numéro de version y est inscrit ici.
sw = (src / "sw.js").read_text(encoding="utf-8")
assert sw.count("__BUILD__") == 1, "le repère de version doit apparaître une seule fois dans source/sw.js"
(root / "sw.js").write_text(sw.replace("__BUILD__", build), encoding="utf-8")

# Vérifie la syntaxe du script si node est disponible.
js = re.findall(r"<script>(.*?)</script>", page, re.S)[0]
tmp = root / ".verif.js"
try:
    for nom, code in (("le jeu", js), ("sw.js", (root / "sw.js").read_text(encoding="utf-8"))):
        tmp.write_text(code, encoding="utf-8")
        r = subprocess.run(["node", "--check", str(tmp)], capture_output=True, text=True)
        if r.returncode:
            sys.exit("ERREUR de syntaxe dans " + nom + " :\n" + r.stderr)
    print("syntaxe OK")
except FileNotFoundError:
    print("node absent : syntaxe non vérifiée")
finally:
    tmp.unlink(missing_ok=True)
print("version", build, "-", len(page), "octets")
