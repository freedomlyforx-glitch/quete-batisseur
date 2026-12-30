// Essai du rappel du matin dans le vrai jeu, ouvert dans un navigateur sans écran réglé comme un téléphone.
// Le jeu est servi ici, en local ; le service d'envoi est remplacé par un faux (ou par le vrai code du service,
// avec un faux stockage et un faux envoi, si on donne son fichier). Rien ne part vers un vrai téléphone.
//
//     python3 source/build.py
//     node source/essais/essai_page.mjs [dossier pour les captures]
//
// Réglages facultatifs :
//     PLAYWRIGHT=/chemin/vers/node_modules/playwright     la bibliothèque qui pilote le navigateur
//     NAVIGATEUR=/usr/bin/google-chrome                   le navigateur à lancer
//     SERVICE=/chemin/vers/api/jeu.mjs                    le vrai code du service d'envoi (il vit dans un autre dépôt)
//     POLICES=/chemin/vers/node_modules/@fontsource       les polices du jeu, pour des captures fidèles hors connexion
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const CAPTURES = process.argv[2] || '';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || (existsSync('/opt/npm-tools/node_modules/playwright') ? '/opt/npm-tools/node_modules/playwright' : 'playwright'));
const NAVIGATEUR = process.env.NAVIGATEUR || (existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
const SERVICE_URL = 'https://collab-topaz.vercel.app/api/jeu';
const CODE = 'ESSA-2345';

let ok = 0, ko = 0;
const verifie = (nom, cond, detail = '') => { if (cond) { ok++; console.log('  OK   ' + nom); } else { ko++; console.log('  ÉCHEC ' + nom + (detail ? ' : ' + detail : '')); } };
const pause = (ms) => new Promise(f => setTimeout(f, ms));

// ── le jeu, servi en local sous la même fin d'adresse qu'en ligne ──
// remplace sage.json : une partie neuve au départ, pour que l'essai ne dépende pas de l'avancée du joueur
let sage = { refus: 0, faits: [], monstres: [], textes: {} };
const TYPES = { '.mp3': 'audio/mpeg', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const serveur = http.createServer(async (req, rep) => {
  const u = new URL(req.url, 'http://localhost');
  if (!u.pathname.startsWith('/quete-batisseur/')) { rep.writeHead(404).end(); return; }
  let f = u.pathname.slice('/quete-batisseur/'.length) || 'index.html';
  if (f === 'sage.json' && sage) { rep.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(sage)); return; }
  try {
    const corps = await readFile(path.join(RACINE, path.normalize(f).replace(/^(\.\.[/\\])+/, '')));
    rep.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(corps);
  } catch (e) { rep.writeHead(404).end(); }
});
await new Promise(f => serveur.listen(0, '127.0.0.1', f));
const ORIGINE = 'http://localhost:' + serveur.address().port, JEU = ORIGINE + '/quete-batisseur/';

// ── le service d'envoi : le vrai code (faux stockage, faux envoi) si on l'a, sinon un faux qui répond pareil ──
const magasin = { fichiers: {}, async get(c) { return c in this.fichiers ? { stream: new Response(this.fichiers[c]).body, blob: { etag: 'e' } } : null; }, async put(c, corps) { this.fichiers[c] = corps; return { etag: 'e' }; }, lis(c) { return c in this.fichiers ? JSON.parse(this.fichiers[c]) : null; } };
const partis = [];   // ce que le service a envoyé vers le téléphone
let horloge = null, vrai = null;
if (process.env.SERVICE) {
  process.env.VAPID_PRIVATE_KEY = 'cle-privee-inventee-pour-les-essais-0000000';
  globalThis.__JEU_EMPREINTE__ = createHash('sha256').update('quete-batisseur:ESSA2345').digest('hex');
  globalThis.__JEU_MAGASIN__ = magasin;
  globalThis.__JEU_HORLOGE__ = () => horloge || Date.now();
  globalThis.__JEU_POUSSER__ = async (abonnement, corps) => { partis.push({ a: abonnement, m: JSON.parse(corps) }); };
  vrai = await import(pathToFileURL(path.resolve(process.env.SERVICE)).href);
}
const SECOURS = { titre: 'La Quête du Bâtisseur', texte: 'Le sage du Val t\'attend : ouvre ton jeu pour voir ton action du jour.' };
const demandes = [];
async function service(methode, adresse, corps, entetes) {
  demandes.push({ methode, adresse, type: entetes['content-type'] || '' });
  if (vrai) {
    // en ligne, le jeu parle au service depuis son adresse GitHub : on la remet à la place de l'adresse locale
    const f = vrai[methode];
    if (!f) return { statut: 405, corps: '{}' };
    const r = await f(new Request(adresse, { method: methode, body: methode === 'POST' ? corps : undefined, headers: { origin: 'https://freedomlyforx-glitch.github.io', 'content-type': entetes['content-type'] || 'text/plain' } }));
    return { statut: r.status, corps: await r.text(), cors: r.headers.get('access-control-allow-origin') };
  }
  const u = new URL(adresse), d = JSON.parse(corps || '{}'), liste = (magasin.lis('jeu/abonnes.json') || { a: [] }).a;
  const bon = String(d.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '') === 'ESSA2345';
  if (u.searchParams.has('desabonner')) { magasin.fichiers['jeu/abonnes.json'] = JSON.stringify({ a: liste.filter(x => x.e !== d.endpoint) }); return { statut: 200, corps: '{"ok":true}' }; }
  if (!bon) return { statut: 403, corps: '{"ok":false,"raison":"code"}' };
  if (u.searchParams.has('abonner')) { magasin.fichiers['jeu/abonnes.json'] = JSON.stringify({ a: liste.filter(x => x.e !== d.abonnement.endpoint).concat([{ e: d.abonnement.endpoint, p: d.abonnement.keys.p256dh, a: d.abonnement.keys.auth }]) }); return { statut: 200, corps: '{"ok":true}' }; }
  if (u.searchParams.has('essai')) { partis.push({ a: { endpoint: d.endpoint }, m: Object.assign({}, SECOURS, { genre: 'essai', jour: 'essai' }) }); return { statut: 200, corps: '{"ok":true,"envoyees":1}' }; }
  return { statut: 400, corps: '{"ok":false}' };
}
// l'appel du matin de Vercel, à une heure donnée (temps universel)
async function matin(annee, mois, jour, heure, minute) {
  horloge = Date.UTC(annee, mois - 1, jour, heure, minute);
  const avant = partis.length;
  if (vrai) await vrai.GET(new Request(SERVICE_URL, { headers: { 'user-agent': 'vercel-cron/1.0', 'x-vercel-cron-schedule': '0 7 * * *' } }));
  else (magasin.lis('jeu/abonnes.json') || { a: [] }).a.forEach(x => partis.push({ a: { endpoint: x.e }, m: Object.assign({}, SECOURS, { genre: 'rappel', jour: annee + '-' + String(mois).padStart(2, '0') + '-' + String(jour).padStart(2, '0') }) }));
  return partis.slice(avant);
}

// ── le faux téléphone ──
const navigateur = await chromium.launch({ executablePath: NAVIGATEUR, headless: true, args: ['--no-sandbox', '--disable-background-networking', '--disable-sync', '--disable-component-update'] });
const contexte = await navigateur.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Europe/Paris', permissions: ['notifications'], serviceWorkers: 'allow', reducedMotion: 'reduce' });   // sans animations : le jeu répond tout de suite
// l'abonnement aux notifications demande un vrai service de Google ou d'Apple : ici, un faux abonnement, gardé d'un lancement à l'autre
await contexte.addInitScript(() => {
  const faux = { endpoint: 'https://fcm.googleapis.com/fcm/send/telephone-essai-' + 'x'.repeat(40), toJSON() { return { endpoint: this.endpoint, keys: { p256dh: 'B' + 'a'.repeat(86), auth: 'b'.repeat(22) } }; }, unsubscribe: async () => { localStorage.removeItem('essai_abonne'); return true; } };
  PushManager.prototype.subscribe = async function (o) { localStorage.setItem('essai_abonne', '1'); localStorage.setItem('essai_cle', String(o && o.applicationServerKey ? o.applicationServerKey.length : 0)); return faux; };
  PushManager.prototype.getSubscription = async function () { return localStorage.getItem('essai_abonne') ? faux : null; };
  // l'autorisation du téléphone : accordée, sauf si l'essai demande autre chose
  const reponse = () => localStorage.getItem('essai_autorisation') || 'granted';
  Notification.requestPermission = async () => { localStorage.setItem('essai_demandee', String(+(localStorage.getItem('essai_demandee') || 0) + 1)); return reponse(); };
  Object.defineProperty(Notification, 'permission', { get: () => (reponse() === 'denied' ? 'denied' : localStorage.getItem('essai_demandee') ? reponse() : 'default') });
});
await contexte.route('https://collab-topaz.vercel.app/**', async (route) => {
  const req = route.request();
  const r = await service(req.method(), req.url(), req.postData() || '', req.headers());
  // en ligne, le service n'autorise que l'adresse du jeu ; ici le jeu est en local : on traduit
  await route.fulfill({ status: r.statut, body: r.corps, headers: Object.assign({ 'content-type': 'application/json' }, !vrai || r.cors ? { 'access-control-allow-origin': ORIGINE } : {}) });
});
// les polices du jeu viennent d'internet : servies d'ici si on les a, sinon écartées sans attendre
const POLICES = process.env.POLICES || '';
await contexte.route(/fonts\.(googleapis|gstatic)\.com/, async (route) => {
  const u = route.request().url();
  if (!POLICES) return route.abort();
  if (/googleapis/.test(u)) {
    const face = (famille, dossier, poids) => `@font-face{font-family:"${famille}";font-weight:${poids};src:url(https://fonts.gstatic.com/${dossier}-latin-${poids}-normal.woff2) format("woff2")}`;
    return route.fulfill({ status: 200, contentType: 'text/css', body: [face('Pixelify Sans', 'pixelify-sans', 500), face('Pixelify Sans', 'pixelify-sans', 700), face('Nunito', 'nunito', 600), face('Nunito', 'nunito', 800)].join('\n') });
  }
  const nom = u.split('/').pop(), dossier = nom.startsWith('pixelify') ? 'pixelify-sans' : 'nunito';
  try { return route.fulfill({ status: 200, contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: await readFile(path.join(POLICES, dossier, 'files', nom)) }); } catch (e) { return route.abort(); }
});

const page = await contexte.newPage();
const soucis = [];
page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) soucis.push(m.text()); });
page.on('pageerror', e => soucis.push(String(e)));
const capture = async (nom) => { if (CAPTURES) { await mkdir(CAPTURES, { recursive: true }); await page.screenshot({ path: path.join(CAPTURES, nom + '.png') }); } };
const reserve = (nom) => page.evaluate(async (n) => { const c = await caches.open('qb-notif'), r = await c.match(n); return r ? r.json() : null; }, nom);
const texteNf = () => page.evaluate(() => (document.getElementById('nf') || { innerText: '' }).innerText);
const toast = () => page.evaluate(() => document.getElementById('toast').textContent);
const demarrer = async () => {
  await page.waitForFunction(() => window.__qb && document.getElementById('bStart'));
  await page.click('#bStart');
  await page.waitForFunction(() => window.__qb.mode === 'map' || window.__qb.mode === 'dlg', null, { timeout: 8000 });
};
const passerDialogues = async () => { for (let k = 0; k < 6; k++) { await pause(350); const b = await page.$('#win:not([hidden]) #wCh button'); if (!b) { await pause(700); if (!(await page.$('#win:not([hidden]) #wCh button'))) break; continue; } await b.click(); } };

// le signal du service, remis au jeu comme le ferait le téléphone
const cdp = await contexte.newCDPSession(page);
let inscriptions = [];
cdp.on('ServiceWorker.workerRegistrationUpdated', e => { inscriptions = e.registrations.filter(r => !r.isDeleted); });
await cdp.send('ServiceWorker.enable');
const livrer = async (m) => {
  const avant = await notifs();
  await cdp.send('ServiceWorker.deliverPushMessage', { origin: ORIGINE, registrationId: inscriptions[inscriptions.length - 1].registrationId, data: JSON.stringify(m) });
  for (let k = 0; k < 40; k++) { await pause(150); const n = await notifs(); if (JSON.stringify(n) !== JSON.stringify(avant)) return n; }
  return notifs();
};
const notifs = () => page.evaluate(async () => { const reg = await navigator.serviceWorker.ready; return (await reg.getNotifications()).map(n => ({ titre: n.title, texte: n.body, tag: n.tag, icone: n.icon, badge: n.badge })); });

console.log('\n1. Le jeu range la partie pour le rappel');
await page.goto(JEU);
await page.evaluate(() => navigator.serviceWorker.ready);
await page.waitForFunction(async () => { const c = await caches.open('qb-notif'); return !!(await c.match('etat.json')); });
let etat = await reserve('etat.json');
verifie('toutes les épreuves à faire sont rangées, dans l\'ordre, avec le total de chaque donjon', etat.file.length === 21 && etat.tot.join() === '6,5,6,4' && etat.file[0].id === 'd0s0' && etat.file[5].b === 1 && etat.refus === 0 && etat.dj[0] === 'La Grotte du Premier Pas', JSON.stringify(etat).slice(0, 300));
verifie('rien d\'autre que le jeu n\'y est rangé (ni journal, ni discussion)', Object.keys(etat).sort().join() === 'dj,file,fin,refus,t,tot,v');
await demarrer();
await passerDialogues();

console.log('\n2. La fiche du sage');
await page.click('#bS');
await page.waitForSelector('#nf');
verifie('le sage donne l\'action du jour', await page.evaluate(() => /Ton action du jour\s: L'énigme de l'accroche/.test(document.getElementById('shB').innerText)));
verifie('le rappel du matin est proposé, avec la case du code', /Chaque matin, entre 8\sh et 9\sh/.test(await texteNf()) && /code du jeu/.test(await texteNf()) && !!(await page.$('#nfCode')) && (await page.textContent('#nfA')) === 'Activer le rappel du matin', await texteNf());
await page.evaluate(() => { document.getElementById('shB').scrollTop = 1e6; });
await pause(200);
await capture('1-fiche-du-sage');

console.log('\n3. Activer');
await page.click('#nfA');
verifie('sans code, rien n\'est demandé au téléphone', (await page.evaluate(() => localStorage.getItem('essai_demandee'))) === null && demandes.length === 0);
await page.click('#nfCode');
await page.keyboard.type('azqsdw12');
verifie('on peut taper toutes les lettres dans la case (elles ne déplacent pas le héros)', (await page.inputValue('#nfCode')) === 'azqsdw12', await page.inputValue('#nfCode'));
await page.click('#nfA');
await page.waitForFunction(() => /pas le bon/.test(document.getElementById('nf').innerText), null, { timeout: 8000 });
verifie('un mauvais code est refusé, et la case reste là avec ce qui a été tapé', /8 caractères/.test(await texteNf()) && (await page.inputValue('#nfCode')) === 'azqsdw12' && !(await page.evaluate(() => window.__qb.NP.on)));
await page.fill('#nfCode', CODE.toLowerCase());
await page.click('#nfA');
await page.waitForFunction(() => window.__qb.NP.on === true, null, { timeout: 8000 });
await pause(400);
verifie('avec le bon code, le rappel est activé', /Activé sur ce téléphone/.test(await texteNf()) && !!(await page.$('#nfT')) && !!(await page.$('#nfX')), await texteNf());
verifie('le jeu le dit, et annonce la notification d\'essai', /Rappel du matin activé : une notification d'essai arrive/.test(await toast()), await toast());
verifie('l\'abonnement est fait avec la clé publique du service (65 octets)', (await page.evaluate(() => localStorage.getItem('essai_cle'))) === '65');
verifie('le service a enregistré ce téléphone, et rien d\'autre que son adresse d\'envoi', magasin.lis('jeu/abonnes.json').a.length === 1 && /telephone-essai/.test(magasin.lis('jeu/abonnes.json').a[0].e) && !/azqsdw|ESSA-?2345|Camif|accroche/i.test(JSON.stringify(magasin.fichiers)));
verifie('les demandes partent en texte simple, sans demande de permission préalable', demandes.length >= 3 && demandes.every(d => d.methode === 'POST' && /^text\/plain/.test(d.type)), JSON.stringify(demandes));
verifie('un essai est parti vers ce téléphone', partis.length === 1 && partis[0].m.genre === 'essai' && /telephone-essai/.test(partis[0].a.endpoint), JSON.stringify(partis));
await capture('2-rappel-active');

console.log('\n4. La notification sur le téléphone');
let n = await livrer(partis[0].m);
const essai = n.find(x => x.tag === 'essai');
verifie('l\'essai s\'affiche avec le vrai texte du matin', !!essai && essai.titre === 'L\'énigme de l\'accroche' && /^Aujourd'hui : écris ta phrase d'accroche et dis-la 3 fois à voix haute\.\nLa Grotte du Premier Pas : 0 épreuve sur 6\. 0 refus sur 20\. \d+ jours avant le 15 mars\.$/.test(essai.texte), JSON.stringify(n));
verifie('avec l\'icône du jeu', !!essai && /quete-batisseur\/icon-192\.png$/.test(essai.icone) && /quete-batisseur\/badge\.png$/.test(essai.badge), JSON.stringify(essai));
let envoi = await matin(2026, 12, 14, 7, 20);   // 8 h 20 à Paris
verifie('le matin, le service envoie le signal à ce téléphone', envoi.length === 1 && envoi[0].m.genre === 'rappel' && envoi[0].m.jour === '2026-12-14', JSON.stringify(envoi));
verifie('le signal ne contient rien de la partie ni de personnel', envoi.length === 1 && Object.keys(envoi[0].m).sort().join() === 'genre,jour,texte,titre' && !/accroche|Camif|Grotte/i.test(JSON.stringify(envoi[0].m)));
n = await livrer(envoi[0].m);
let rappel = n.find(x => x.tag === 'rappel');
verifie('le rappel du matin s\'affiche', !!rappel && rappel.titre === 'L\'énigme de l\'accroche' && /^Aujourd'hui : écris ta phrase/.test(rappel.texte), JSON.stringify(n));
// la conversation valide une épreuve et un refus ; le jeu n'est pas rouvert avant le rappel suivant
sage = { message: { id: 'm1', texte: 'x' }, refus: 1, faits: ['d0s0'], monstres: [], textes: {} };
envoi = await matin(2026, 12, 15, 7, 5);
n = await livrer(envoi[0].m);
rappel = n.find(x => x.tag === 'rappel');
verifie('le lendemain, il salue ce qui a été fait et passe à l\'épreuve suivante', !!rappel && rappel.titre === 'Le gobelin de la porte voisine' && /^Bien joué : 1 épreuve vaincue et 1 refus de plus\.\nAujourd'hui : pousse la porte de Camif Habitat et demande s'ils ont dix minutes cette semaine\.\nLa Grotte du Premier Pas : 1 épreuve sur 6\. 1 refus sur 20\./.test(rappel.texte), JSON.stringify(rappel));
verifie('un seul rappel reste affiché : celui du jour remplace celui de la veille', n.filter(x => x.tag === 'rappel').length === 1);
if (CAPTURES) console.log('  (texte du rappel : ' + JSON.stringify(rappel) + ')');

console.log('\n5. Le jeu ouvert en touchant le rappel');
await page.evaluate(() => { document.getElementById('shX').click(); });
await page.goto(JEU + '?rappel=1');
await demarrer();
await page.waitForFunction(() => /Ton action du jour/.test(document.getElementById('wTxt').textContent) || /Ton aventure avance|Le sage du Val/.test(document.getElementById('wWho').textContent), null, { timeout: 12000 });
let vus = '';
for (let k = 0; k < 8; k++) { await pause(450); const t = await page.evaluate(() => (document.getElementById('win').hidden ? '' : document.getElementById('wWho').textContent + ' : ' + document.getElementById('wTxt').textContent)); if (t) vus += t + '\n'; if (/Ton action du jour/.test(t)) break; const b = await page.$('#win:not([hidden]) #wCh button'); if (b) await b.click(); }
verifie('le jeu applique d\'abord ce que la conversation a validé, puis le sage redit l\'action du jour', /Énigme résolue\s: L'énigme de l'accroche/.test(vus) && /Ton action du jour\s: Le gobelin de la porte voisine\.\nPousse la porte de Camif Habitat/.test(vus), vus);
verifie('l\'adresse du jeu est remise au propre', (await page.evaluate(() => location.search)) === '');
await capture('3-ouvert-depuis-le-rappel');
await passerDialogues();
etat = await reserve('etat.json');
verifie('la partie rangée pour le rappel suit : l\'épreuve vaincue n\'y est plus, le refus est compté', etat.file.length === 20 && etat.file[0].id === 'd0s1' && etat.refus === 1, JSON.stringify(etat.file.slice(0, 2)) + ' refus ' + etat.refus);

console.log('\n6. Au lancement suivant, et l\'arrêt');
verifie('le réglage est gardé d\'un lancement à l\'autre', await page.evaluate(() => window.__qb.NP.on === true && window.__qb.NP.code.length > 0));
await page.evaluate(() => { const j = JSON.parse(localStorage.getItem('qb_notif')); j.vu = Date.now() - 2 * 864e5; localStorage.setItem('qb_notif', JSON.stringify(j)); });
const avantReprise = demandes.length;
await page.reload();
await page.waitForFunction(() => window.__qb);
for (let k = 0; k < 40 && demandes.length === avantReprise; k++) await pause(150);
verifie('une fois par jour, le jeu redit au service que ce téléphone est abonné', demandes.length === avantReprise + 1 && /abonner=1/.test(demandes[demandes.length - 1].adresse) && magasin.lis('jeu/abonnes.json').a.length === 1, JSON.stringify(demandes.slice(avantReprise)));
await demarrer();
await passerDialogues();
await page.click('#bS');
await page.waitForSelector('#nfX');
await page.click('#nfX');
await page.waitForFunction(() => window.__qb.NP.on === false, null, { timeout: 8000 });
await pause(300);
verifie('"Arrêter" retire ce téléphone du service', magasin.lis('jeu/abonnes.json').a.length === 0 && /Rappel du matin arrêté/.test(await toast()), JSON.stringify(magasin.lis('jeu/abonnes.json')));
verifie('le bouton pour réactiver revient, sans redemander le code', (await page.textContent('#nfA')) === 'Activer le rappel du matin' && !(await page.$('#nfCode')));
envoi = await matin(2026, 12, 16, 7, 5);
verifie('ensuite, le matin, plus rien ne part', envoi.length === 0);

console.log('\n7. Un téléphone qui refuse');
await page.evaluate(() => { localStorage.setItem('essai_autorisation', 'default'); });
await page.click('#nfA');
await page.waitForFunction(() => /pas encore donné l'autorisation/.test(document.getElementById('nf').innerText), null, { timeout: 8000 });
verifie('autorisation ni donnée ni refusée : le jeu propose de recommencer', true);
await page.evaluate(() => { localStorage.setItem('essai_autorisation', 'denied'); });
await page.click('#nfA');
await page.waitForFunction(() => /bloquées pour le jeu/.test(document.getElementById('nf').innerText), null, { timeout: 8000 });
verifie('notifications bloquées : le jeu explique où les autoriser, sans rien envoyer', magasin.lis('jeu/abonnes.json').a.length === 0 && /Infos sur l'appli/.test(await texteNf()));
await capture('4-notifications-bloquees');

verifie('aucune erreur dans le jeu pendant tout l\'essai', soucis.length === 0, soucis.join(' | '));
await navigateur.close();
serveur.close();
console.log('\nRÉSULTAT : ' + ok + ' réussies, ' + ko + ' échecs' + (vrai ? ' (avec le vrai code du service)' : ' (avec un faux service)'));
process.exit(ko ? 1 : 0);
