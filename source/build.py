#!/usr/bin/env python3
"""Assemble le jeu : source/*.html + source/*.js -> index.html, sw.js et version.json à la racine du dépôt.
(source/sw.js n'entre pas dans la page : il devient sw.js, à la racine.)

À lancer après toute modification du code :  python3 source/build.py
(Inutile quand on ne change que sage.json.)
"""
import datetime, hashlib, json, pathlib, re, subprocess, sys

src = pathlib.Path(__file__).resolve().parent
root = src.parent
build = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%d-%H%M%S")

# Images (img/*.webp), musiques (musique/*.mp3) et polices (police/*.woff2) : chacune est inscrite avec l'empreinte de son contenu. Le jeu la
# demande avec cette empreinte dans l'adresse, et le téléphone la garde tant qu'elle ne change pas : remplacer un
# fichier suffit, il sera retéléchargé tout seul ; les autres ne le sont pas.
medias = {d + "/" + f.name: hashlib.sha1(f.read_bytes()).hexdigest()[:10]
          for d, ext in (("img", "*.webp"), ("musique", "*.mp3"), ("police", "*.woff2")) for f in sorted((root / d).glob(ext))}
liste = json.dumps(medias, separators=(",", ":"), ensure_ascii=False)

page = "".join((src / n).read_text(encoding="utf-8") for n in ("head.html", "art.js", "hd.js", "world.js", "main.js", "tail.html"))
assert page.count("__BUILD__") == 1, "le repère de version doit apparaître une seule fois"
assert page.count("__MEDIAS__") == 1, "le repère des images et musiques doit apparaître une seule fois"
# les polices citées dans les styles prennent elles aussi leur empreinte (avant d'inscrire la liste, qui garde les noms seuls)
page = re.sub(r"police/([a-z-]+\.woff2)", lambda m: m.group(0) + "?h=" + medias["police/" + m.group(1)], page)
page = page.replace("__BUILD__", build).replace("__MEDIAS__", liste)
(root / "index.html").write_text(page, encoding="utf-8")
(root / "version.json").write_text(json.dumps({"build": build}) + "\n", encoding="utf-8")

# Service worker : réseau d'abord (toujours la dernière version en ligne), copie locale pour jouer hors connexion,
# et affichage du rappel du matin. Sa source est source/sw.js : seul le numéro de version y est inscrit ici.
sw = (src / "sw.js").read_text(encoding="utf-8")
assert sw.count("__BUILD__") == 1, "le repère de version doit apparaître une seule fois dans source/sw.js"
assert sw.count("__MEDIAS__") == 1, "le repère des images et musiques doit apparaître une seule fois dans source/sw.js"
(root / "sw.js").write_text(sw.replace("__BUILD__", build).replace("__MEDIAS__", liste), encoding="utf-8")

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
print("version", build, "-", len(page), "octets -", len(medias), "images et musiques,", sum((root / k).stat().st_size for k in medias) // 1024, "Ko")
