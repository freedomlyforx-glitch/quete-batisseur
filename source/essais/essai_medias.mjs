// Essai des images et des musiques dans le vrai jeu, ouvert dans un navigateur sans écran réglé comme un téléphone.
// Le jeu est servi ici, en local. On n'entend rien : l'essai vérifie que la bonne musique part au bon moment,
// que chaque épreuve a son image, que tout reste sur le téléphone, et que le jeu marche encore sans ces fichiers.
//
//     python3 source/build.py
//     node source/essais/essai_medias.mjs [dossier pour les captures]
//
// Réglages facultatifs :
//     PLAYWRIGHT=/chemin/vers/node_modules/playwright     la bibliothèque qui pilote le navigateur
//     NAVIGATEUR=/usr/bin/google-chrome                   le navigateur à lancer
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const RACINE = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const CAPTURES = process.argv[2] || '';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || (existsSync('/opt/npm-tools/node_modules/playwright') ? '/opt/npm-tools/node_modules/playwright' : 'playwright'));
const NAVIGATEUR = process.env.NAVIGATEUR || (existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);

let ok = 0, ko = 0;
const verifie = (nom, cond, detail = '') => { if (cond) { ok++; console.log('  OK   ' + nom); } else { ko++; console.log('  ÉCHEC ' + nom + (detail ? ' : ' + detail : '')); } };

// ── le jeu, servi en local sous la même fin d'adresse qu'en ligne ──
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const servis = [];   // les images et musiques réellement envoyées par le serveur
// remplace sage.json : une partie neuve au départ, pour que l'essai ne dépende pas de l'avancée du joueur
let sage = { refus: 0, faits: [], monstres: [], textes: {} };
const serveur = http.createServer(async (req, rep) => {
  const u = new URL(req.url, 'http://localhost');
  if (!u.pathname.startsWith('/quete-batisseur/')) { rep.writeHead(404).end(); return; }
  const f = u.pathname.slice('/quete-batisseur/'.length) || 'index.html';
  if (f === 'sage.json' && sage) { rep.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(sage)); return; }
  try {
    const corps = await readFile(path.join(RACINE, path.normalize(f).replace(/^(\.\.[/\\])+/, '')));
    if (/^(img|musique|police)\//.test(f)) servis.push(f);
    rep.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(corps);
  } catch (e) { rep.writeHead(404).end(); }
});
await new Promise(f => serveur.listen(0, '127.0.0.1', f));
const JEU = 'http://localhost:' + serveur.address().port + '/quete-batisseur/';

const navigateur = await chromium.launch({ executablePath: NAVIGATEUR, headless: true, args: ['--no-sandbox', '--disable-background-networking', '--disable-sync', '--disable-component-update', '--autoplay-policy=no-user-gesture-required'] });
const erreurs = [];
async function telephone(options = {}) {
  const c = await navigateur.newContext(Object.assign({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'fr-FR', serviceWorkers: 'allow', reducedMotion: 'reduce' }, options));
  const p = await c.newPage();
  p.on('pageerror', e => erreurs.push(String(e)));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) erreurs.push(m.text()); });
  return { c, p };
}
// lance le jeu jusqu'à la carte (le premier lancement passe le mot d'accueil du sage)
async function lance(p) {
  await p.waitForFunction(() => window.__qb);
  await p.evaluate(() => { const S = window.__qb.S; S.intro = 1; S.refus = 20; window.__qb.S = S; });
  await p.click('#bStart');
  for (let k = 0; k < 12; k++) { await p.waitForTimeout(300); if (await p.evaluate(() => window.__qb.mode === 'map')) { await p.waitForTimeout(350); if (await p.evaluate(() => window.__qb.mode === 'map')) return; } await p.evaluate(() => { const x = document.querySelector('#win:not([hidden]) #wCh button'); x && x.click(); }); }
  throw new Error('le jeu n\'arrive pas sur la carte');
}
const etat = (p) => p.evaluate(() => { const q = window.__qb, A = q.AU; return { cur: A.cur, joue: A.ms ? A.ms.n : null, depuis: A.ms ? A.ms.o : 0, moteur: A.ctx ? A.ctx.state : '', synthe: A.step, pos: Object.assign({}, A.pos), pistes: Object.fromEntries(Object.entries(q.MB).map(([k, v]) => [k, v.st])), pretes: Object.values(q.MB).filter(v => v.buf).length }; });
const joue = (p, piste, delai = 15000) => p.waitForFunction((n) => { const A = window.__qb.AU; return A.ms && A.ms.n === n; }, piste, { timeout: delai }).then(() => true, () => false);
const images = (p) => p.evaluate(() => { const q = window.__qb; return { liste: Object.keys(q.MEDIA).filter(k => k.startsWith('img/')).length, pretes: Object.values(q.IMG).filter(v => v && v.width).length }; });
const imagesPretes = (p, delai = 15000) => p.waitForFunction(() => { const q = window.__qb, n = Object.keys(q.MEDIA).filter(k => k.startsWith('img/')).length; return n > 0 && Object.values(q.IMG).filter(v => v && v.width).length === n; }, null, { timeout: delai }).then(() => true, () => false);
const combat = async (p, dj, k) => { await p.evaluate((d) => { window.__qb.enter(d); }, dj); await p.waitForTimeout(150); await p.evaluate((x) => { window.__qb.fight(x); }, k); await p.waitForFunction(() => window.__qb.B && window.__qb.B.ph === 'idle', null, { timeout: 8000 }); await p.waitForTimeout(120); };
const fuis = async (p) => { await p.evaluate(() => { const b = Array.from(document.querySelectorAll('#wCh button')).find(x => /Fuir/.test(x.textContent)); b && b.click(); }); await p.waitForFunction(() => window.__qb.mode === 'map' && !window.__qb.B, null, { timeout: 8000 }); };

// ═══ 1. Les images ═══
console.log('\n1. Les images des combats');
let { c, p } = await telephone();
await p.goto(JEU);
await p.evaluate(() => navigator.serviceWorker.ready);
await p.waitForFunction(() => navigator.serviceWorker.controller);
await p.reload();   // comme au deuxième lancement sur le téléphone : tout passe par le programme d'arrière-plan
await lance(p);
verifie('toutes les images arrivent peu après le lancement', await imagesPretes(p), JSON.stringify(await images(p)));
const epreuves = await p.evaluate(() => { const q = window.__qb, l = []; for (let i = 0; i < 4; i++) for (const s of q.steps(i)) { const n = q.imgMon(s); l.push({ id: s.id, n, la: !!(q.IMG[n] && q.IMG[n].width) }); } return l; });
verifie('chacune des 21 épreuves de base a son image', epreuves.length === 21 && epreuves.every(e => e.la), epreuves.filter(e => !e.la).map(e => e.id + ':' + e.n).join());
verifie('les variantes ont chacune la leur (énigmes de couleur, troll violet, roi des marais, chauves-souris)', ['d0s0:enigme-bleue', 'd0s3:enigme-rose', 'd1s0:enigme', 'd1s1:enigme-verte', 'd2s2:chauves', 'd2s3:troll-2', 'd2s4:roi'].every(x => epreuves.some(e => e.id + ':' + e.n === x)), epreuves.map(e => e.id + ':' + e.n).join(' '));
await combat(p, 0, 1);
let b = await p.evaluate(() => { const q = window.__qb, B = q.B; return { beau: B.beau, monstre: B.mon === q.IMG.gobelin, heros: B.h0 === q.IMG.heros && B.h1 === q.IMG['heros-attaque'], fond: !!B.bg && B.bg.width > 0, vol: B.vol }; });
verifie('un combat se joue avec l\'image du monstre, celle du héros et le décor du donjon', b.beau && b.monstre && b.heros && b.fond && !b.vol, JSON.stringify(b));
if (CAPTURES) { await mkdir(CAPTURES, { recursive: true }); await p.screenshot({ path: path.join(CAPTURES, 'combat-gobelin.png') }); }
await fuis(p);
await combat(p, 0, 5);
b = await p.evaluate(() => { const q = window.__qb, B = q.B; return { beau: B.beau, monstre: B.mon === q.IMG.spectre, vol: B.vol }; });
verifie('le gardien de la grotte a la sienne, et il flotte', b.beau && b.monstre && b.vol === 1, JSON.stringify(b));
if (CAPTURES) await p.screenshot({ path: path.join(CAPTURES, 'combat-gardien.png') });

// ═══ 2. Les musiques ═══
console.log('\n2. Les musiques');
verifie('face au gardien, c\'est sa musique qui joue', await joue(p, 'boss'), JSON.stringify(await etat(p)));
await fuis(p);
verifie('de retour dans le donjon, la musique du donjon', await joue(p, 'donjon'), JSON.stringify(await etat(p)));
await p.waitForTimeout(1300);
await combat(p, 0, 1);
verifie('contre un monstre, la musique de combat', await joue(p, 'combat'), JSON.stringify(await etat(p)));
await p.waitForTimeout(400);
verifie('pendant qu\'une musique enregistrée joue, le petit synthé se tait', (await etat(p)).synthe === 0, JSON.stringify(await etat(p)));
await fuis(p); await joue(p, 'donjon');
let e = await etat(p);
verifie('après le combat, la musique du donjon reprend là où elle s\'était arrêtée', e.joue === 'donjon' && e.depuis > 1, JSON.stringify(e));
await p.evaluate(() => { window.__qb.enter(-1); });
verifie('sur la carte du monde, la musique du monde', await joue(p, 'monde'), JSON.stringify(await etat(p)));
await p.click('#bS');
verifie('chez le sage, son thème', await joue(p, 'titre'), JSON.stringify(await etat(p)));
await p.click('#shX');
verifie('en le quittant, la musique de la carte revient', await joue(p, 'monde'), JSON.stringify(await etat(p)));
e = await etat(p);
verifie('le téléphone ne garde que trois musiques prêtes à la fois', e.pretes <= 3 && e.moteur === 'running', JSON.stringify(e));
await p.click('#bM');
e = await etat(p);
verifie('le bouton "Son" coupe la musique', e.joue === null && await p.evaluate(() => window.__qb.AU.on === false), JSON.stringify(e));
await p.click('#bM');
verifie('et la relance', await joue(p, 'monde') && await p.evaluate(() => window.__qb.AU.on === true), JSON.stringify(await etat(p)));
await combat(p, 0, 1);
await p.evaluate(() => { window.__qb.attack(); });
await p.waitForFunction(() => /Victoire/.test(document.getElementById('wTxt').textContent), null, { timeout: 10000 });
e = await etat(p);
verifie('à la victoire, la musique se tait pour laisser la fanfare', e.joue === null && e.cur === null, JSON.stringify(e));
await p.click('#win #wCh button'); await p.waitForFunction(() => window.__qb.mode === 'map' && !window.__qb.B);
verifie('puis celle du donjon revient', await joue(p, 'donjon'), JSON.stringify(await etat(p)));

// ═══ 3. Tout reste sur le téléphone ═══
console.log('\n3. Au lancement suivant, rien n\'est retéléchargé');
const garde = await p.evaluate(async () => (await (await caches.open('qb-medias')).keys()).map(q => new URL(q.url).pathname.split('/quete-batisseur/')[1] + new URL(q.url).search));
const liste = await p.evaluate(() => window.__qb.MEDIA);
verifie('les images, les polices et les cinq musiques sont rangées sur le téléphone, avec leur empreinte', Object.keys(liste).every(k => garde.includes(k + '?h=' + liste[k])) && garde.length === Object.keys(liste).length, garde.length + ' sur ' + Object.keys(liste).length + ' ; manquent : ' + Object.keys(liste).filter(k => !garde.includes(k + '?h=' + liste[k])).join() + ' ; en trop : ' + garde.filter(g => !Object.keys(liste).some(k => k + '?h=' + liste[k] === g)).join());
servis.length = 0;
await p.reload(); await lance(p); await imagesPretes(p); await joue(p, 'donjon');
verifie('au lancement suivant, aucune image, police ou musique n\'est redemandée au réseau', servis.length === 0, servis.join());
await c.setOffline(true);
await p.reload(); await lance(p);
const horsLigne = await imagesPretes(p) && await joue(p, 'donjon');
await combat(p, 0, 0);
b = await p.evaluate(() => window.__qb.B.beau);
verifie('hors connexion, les images et la musique sont toujours là', horsLigne && b === true && await joue(p, 'combat'), JSON.stringify(await etat(p)));
await c.setOffline(false);
await c.close();

// ═══ 4. Sans les fichiers, le jeu marche comme avant ═══
console.log('\n4. Si les images et les musiques manquent');
({ c, p } = await telephone({ serviceWorkers: 'block' }));
await c.route(/\/(img|musique)\//, r => r.fulfill({ status: 404, body: '' }));
await p.goto(JEU); await lance(p); await p.waitForTimeout(900);
await combat(p, 0, 1);
b = await p.evaluate(() => { const q = window.__qb, B = q.B; return { beau: B.beau, large: B.mon.width, haut: B.mon.height, fond: !!B.bg }; });
verifie('le combat se dessine comme avant, avec les dessins du jeu', b.beau === false && b.large === b.haut && b.fond, JSON.stringify(b));
await p.waitForFunction(() => { const m = window.__qb.MB.combat; return m && m.st === 3; }, null, { timeout: 10000 }).catch(() => {});
await p.waitForTimeout(500);
e = await etat(p);
verifie('la musique enregistrée manque : le petit synthé reprend son air', e.pistes.combat === 3 && e.joue === null && e.cur === 'combat' && e.moteur === 'running' && e.synthe > 0, JSON.stringify(e));
await p.evaluate(() => { window.__qb.attack(); });
await p.waitForFunction(() => /Victoire/.test(document.getElementById('wTxt').textContent), null, { timeout: 10000 });
verifie('et le combat va jusqu\'à la victoire', await p.evaluate(() => !!window.__qb.S.done.d0s1));
await c.close();

// ═══ 5. Petit écran ═══
console.log('\n5. Un très petit écran');
({ c, p } = await telephone({ viewport: { width: 320, height: 480 }, serviceWorkers: 'block' }));
await p.goto(JEU); await lance(p); await imagesPretes(p);
await combat(p, 3, 3);
b = await p.evaluate(() => { const B = window.__qb.B, L = document.getElementById('app').clientWidth / 2; return { beau: B.beau, tient: (B.mon.width + B.h0.width) * B.ech - 16 <= L, haut: B.mon.height * B.ech <= B.fy }; });
verifie('le dragon et le héros rapetissent ensemble pour tenir dans l\'écran', b.beau && b.tient && b.haut, JSON.stringify(b));
if (CAPTURES) await p.screenshot({ path: path.join(CAPTURES, 'petit-ecran.png') });
await c.close();

verifie('aucune erreur dans le jeu pendant tout l\'essai', erreurs.length === 0, erreurs.join(' | '));
console.log('\nRÉSULTAT : ' + ok + ' réussies, ' + ko + ' échecs');
await navigateur.close(); serveur.close();
process.exit(ko ? 1 : 0);
