// Essai du rappel du matin, côté téléphone (sw.js) : faux téléphone, fausse réserve, faux réseau. Rien ne part nulle part.
//
//     python3 source/build.py          (pour fabriquer sw.js)
//     node source/essais/essai_sw.mjs
//
import vm from 'node:vm';
import path from 'node:path';
import { readFile } from 'node:fs/promises';

const RACINE = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const PORTEE = 'https://exemple.test/quete-batisseur/';
const JOUR = 864e5;

// les épreuves du jeu, lues dans source/world.js (les vraies), rangées comme le fait notifSync() dans source/main.js
const monde = await readFile(path.join(RACINE, 'source', 'world.js'), 'utf8');
const DJ = vm.runInNewContext('(' + monde.slice(monde.indexOf('const DJ=[') + 9, monde.indexOf('];\nconst POOL') + 1) + ')');
const FIN = new Date(2027, 2, 15).getTime();
function partie(faites = [], refus = 0, extra = []) {
  const file = [], tot = [];
  DJ.forEach((d, i) => {
    const st = d.s.map((s, k) => ({ id: 'd' + i + 's' + k, type: s[0], nom: s[1], txt: s[2], need: s[5] || 0 }));
    const b = st.pop();
    const tous = [...st, ...extra.filter(x => x.d === i), b];
    tot.push(tous.length);
    for (const s of tous) if (!faites.includes(s.id)) file.push({ id: s.id, d: i, nom: s.nom, txt: s.txt, b: s.type === 'b' ? 1 : 0, need: s.need || 0 });
  });
  return { v: 1, t: Date.now(), refus, fin: FIN, dj: DJ.map(d => d.nom), tot, file };
}

// ── le faux téléphone ──
function telephone() {
  const t = { reserves: {}, ecoutes: {}, notifs: [], fenetres: [], ouvertes: [], sage: null, sagePanne: false, sageLent: false, demandes: [] };
  const reserve = (nom) => {
    const r = t.reserves[nom] || (t.reserves[nom] = {});
    const cle = (u) => new URL(typeof u === 'string' ? u : u.url, PORTEE).href.split('?')[0];
    return {
      match: async (u) => (cle(u) in r ? new Response(r[cle(u)]) : undefined),
      put: async (u, rep) => { r[cle(u)] = await rep.text(); },
      addAll: async (liste) => { liste.forEach(u => { r[cle(u)] = 'x'; }); },
    };
  };
  const self = {
    addEventListener: (nom, f) => { t.ecoutes[nom] = f; },
    skipWaiting: () => {},
    registration: { scope: PORTEE, showNotification: async (titre, o) => { t.notifs.push({ titre, o }); } },
    clients: {
      claim: async () => {},
      matchAll: async () => t.fenetres,
      openWindow: async (u) => { t.ouvertes.push(u); },
    },
  };
  const contexte = {
    // sur un vrai téléphone, une adresse courte ("./", "index.html") se lit à partir de l'adresse du jeu
    Request: class { constructor(u) { this.url = new URL(u, PORTEE).href; } },
    self, location: new URL(PORTEE + 'sw.js'), URL, Response, Promise, Date, Math, JSON, Set, String, Array, setTimeout, console,
    caches: {
      open: async (nom) => reserve(nom),
      keys: async () => Object.keys(t.reserves),
      delete: async (nom) => { delete t.reserves[nom]; return true; },
      match: async () => undefined,
    },
    fetch: async (u) => {
      t.demandes.push(String(u));
      if (t.sagePanne) throw new Error('hors ligne');
      if (t.sageLent) await new Promise(f => setTimeout(f, 5000));
      return t.sage ? new Response(JSON.stringify(t.sage)) : new Response('introuvable', { status: 404 });
    },
  };
  t.contexte = contexte;
  t.range = async (nom, o) => (await contexte.caches.open('qb-notif')).put(nom, new Response(JSON.stringify(o)));
  t.lis = (nom) => { const r = t.reserves['qb-notif'] || {}; const k = PORTEE + nom; return k in r ? JSON.parse(r[k]) : null; };
  t.signal = async (m) => { let attente = null; await t.ecoutes.push({ data: m === undefined ? null : { json: () => { if (m === 'illisible') throw new Error('illisible'); return m; } }, waitUntil: (p) => { attente = p; } }); await attente; return t.notifs[t.notifs.length - 1]; };
  return t;
}
const source = await readFile(path.join(RACINE, 'sw.js'), 'utf8');
const demarre = () => { const t = telephone(); vm.runInNewContext(source, t.contexte); return t; };

let ok = 0, ko = 0;
const verifie = (nom, cond, detail = '') => { if (cond) { ok++; console.log('  OK   ' + nom); } else { ko++; console.log('  ÉCHEC ' + nom + (detail ? ' : ' + detail : '')); } };
const lignes = (n) => n.o.body.split('\n');
const joursRestants = Math.max(0, Math.ceil((FIN - Date.now()) / JOUR));

console.log('\n1. Le premier rappel');
let t = demarre();
let n = await t.signal({ genre: 'rappel', jour: '2026-12-14', titre: 'La Quête du Bâtisseur', texte: 'Le sage du Val t\'attend : ouvre ton jeu pour voir ton action du jour.' });
verifie('si le jeu n\'a encore rien rangé, le texte de secours s\'affiche', n.titre === 'La Quête du Bâtisseur' && /sage du Val/.test(n.o.body), JSON.stringify(n));
await t.range('etat.json', partie());
n = await t.signal({ genre: 'rappel', jour: '2026-12-14' });
verifie('le titre est le nom de l\'épreuve du jour', n.titre === 'L\'énigme de l\'accroche', n.titre);
verifie('la première ligne donne l\'action, sans l\'exemple trop long', lignes(n)[0] === 'Aujourd\'hui : écris ta phrase d\'accroche et dis-la 3 fois à voix haute.', lignes(n)[0]);
verifie('la seconde dit où il en est : donjon, refus, jours restants', lignes(n)[1] === 'La Grotte du Premier Pas : 0 épreuve sur 6. 0 refus sur 20. ' + joursRestants + ' jours avant le 15 mars.', lignes(n)[1]);
verifie('elle porte l\'icône du jeu, sonne, et remplace le rappel de la veille', n.o.icon === 'icon-192.png' && n.o.badge === 'badge.png' && n.o.tag === 'rappel' && n.o.renotify === true && n.o.lang === 'fr');
verifie('le téléphone retient ce qu\'il vient de dire', t.lis('rappel.json').n === 0 && t.lis('rappel.json').refus === 0 && t.lis('rappel.json').j === '2026-12-14');
verifie('aucun mot anglais, aucune émoticône, pas de guillemets français', !/[«»]|[\u{1F300}-\u{1FAFF}]/u.test(n.titre + n.o.body));

console.log('\n2. Ce que la conversation a validé compte, même si le jeu n\'a pas été rouvert');
t.sage = { faits: ['d0s0'], refus: 2, monstres: [], textes: { d0s1: { action: 'Pousse la porte de Camif Habitat avant midi.' } } };
n = await t.signal({ genre: 'rappel', jour: '2026-12-15' });
verifie('l\'épreuve validée dans sage.json n\'est plus proposée : on passe à la suivante', n.titre === 'Le gobelin de la porte voisine', n.titre);
verifie('la victoire et les refus sont salués', lignes(n)[0] === 'Bien joué : 1 épreuve vaincue et 2 refus de plus.', lignes(n)[0]);
verifie('le texte précisé par la conversation est repris', lignes(n)[1] === 'Aujourd\'hui : pousse la porte de Camif Habitat avant midi.', lignes(n)[1]);
verifie('le compte du donjon et des refus suit', /^La Grotte du Premier Pas : 1 épreuve sur 6\. 2 refus sur 20\./.test(lignes(n)[2]), lignes(n)[2]);
verifie('sage.json est demandé sans passer par une copie ancienne', /sage\.json\?t=\d+/.test(t.demandes[t.demandes.length - 1]));

console.log('\n3. Les jours sans rien');
let memo = t.lis('rappel.json');
n = await t.signal({ genre: 'rappel', jour: '2026-12-16' });
verifie('le lendemain, sans nouveauté : pas de reproche, juste l\'action', lignes(n).length === 2 && /^Aujourd'hui : /.test(lignes(n)[0]), n.o.body);
await t.range('rappel.json', Object.assign({}, memo, { t: Date.now() - 3 * JOUR - 3600000, j: '2026-12-17' }));
n = await t.signal({ genre: 'rappel', jour: '2026-12-18' });
verifie('après trois jours sans rien : c\'est dit, simplement', lignes(n)[0] === 'Rien de nouveau depuis 3 jours.' && /^Aujourd'hui : /.test(lignes(n)[1]), n.o.body);
verifie('le compteur des jours sans rien continue de courir', Math.abs(t.lis('rappel.json').t - (Date.now() - 3 * JOUR - 3600000)) < 5000);

console.log('\n4. Le même rappel arrivé deux fois, et l\'essai');
const avant = t.notifs.length, dit = t.lis('rappel.json');
n = await t.signal({ genre: 'rappel', jour: '2026-12-18' });
verifie('le doublon est réaffiché tel quel, sans sonner', t.notifs.length === avant + 1 && n.o.renotify === false && n.o.body === dit.texte && n.titre === dit.titre, JSON.stringify(n));
n = await t.signal({ genre: 'essai', jour: '2026-12-18' });
verifie('l\'essai montre le vrai texte du matin, à part du rappel', n.o.tag === 'essai' && n.o.renotify === true && /^Aujourd'hui : /m.test(n.o.body), JSON.stringify(n.o));
verifie('l\'essai ne change pas ce que le téléphone a retenu', JSON.stringify(t.lis('rappel.json')) === JSON.stringify(dit));

console.log('\n5. Le choix de l\'épreuve du jour');
t = demarre();
await t.range('etat.json', partie(['d0s0', 'd0s1', 'd0s2', 'd0s3', 'd0s4']));
n = await t.signal({ genre: 'rappel', jour: 'a' });
verifie('le gardien ne vient qu\'en dernier', n.titre === 'Le Spectre du Jugement' && /5 épreuves sur 6/.test(n.o.body), n.titre + ' | ' + n.o.body);
const d1 = ['d0s0', 'd0s1', 'd0s2', 'd0s3', 'd0s4', 'd0s5'], d2 = ['d1s0', 'd1s1', 'd1s2', 'd1s3', 'd1s4'];
await t.range('etat.json', partie([...d1, ...d2, 'd2s0'], 2));
n = await t.signal({ genre: 'rappel', jour: 'b' });
verifie('un troll des refus hors de portée laisse passer l\'épreuve faisable', n.titre === 'La nuée du second cercle', n.titre);
await t.range('etat.json', partie([...d1, ...d2, 'd2s0', 'd2s2'], 2));
n = await t.signal({ genre: 'rappel', jour: 'c' });
verifie('quand il ne reste que des trolls : on va chercher des refus', n.titre === 'Le troll des cinq refus' && /Aujourd'hui : arrive à 5 refus/.test(n.o.body), n.titre + ' | ' + n.o.body);
await t.range('etat.json', partie([...d1, ...d2, 'd2s0', 'd2s2'], 6));
n = await t.signal({ genre: 'rappel', jour: 'd' });
verifie('avec assez de refus, le troll est à portée', n.titre === 'Le troll des cinq refus' && /4 refus de plus/.test(n.o.body), n.o.body);
await t.range('etat.json', partie(d1, 0, [{ d: 1, id: 'c1', type: 'm', nom: 'Le lutin du rappel', txt: 'Rappelle l\'agence jeudi matin.' }]));
n = await t.signal({ genre: 'rappel', jour: 'e' });
verifie('un donjon conquis laisse la place au suivant, avec les épreuves ajoutées par la conversation', n.titre === 'L\'énigme des trois chiffres' && /La Tour de la Vitrine : 0 épreuve sur 6\./.test(n.o.body), n.titre + ' | ' + n.o.body);
await t.range('etat.json', partie(DJ.flatMap((d, i) => d.s.map((s, k) => 'd' + i + 's' + k)), 20));
n = await t.signal({ genre: 'rappel', jour: 'f' });
verifie('tout est vaincu : le chapitre est terminé', n.titre === 'Chapitre 1 terminé' && /Viens voir le sage du Val/.test(n.o.body), JSON.stringify(n));

console.log('\n6. Quand quelque chose manque');
t = demarre();
await t.range('etat.json', partie(['d0s0']));
t.sagePanne = true;
n = await t.signal({ genre: 'rappel', jour: 'a' });
verifie('sans réseau, le rappel s\'écrit quand même avec la partie du téléphone', n.titre === 'Le gobelin de la porte voisine', n.titre);
t.sagePanne = false; t.sageLent = true;
const debut = Date.now();
n = await t.signal({ genre: 'rappel', jour: 'b' });
verifie('si sage.json tarde, le rappel n\'attend pas plus de quatre secondes', n.titre === 'Le gobelin de la porte voisine' && Date.now() - debut < 4800, (Date.now() - debut) + ' ms');
t.sageLent = false;
n = await t.signal('illisible');
verifie('un signal illisible affiche quand même une notification (le téléphone l\'exige)', !!n.titre && !!n.o.body);
n = await t.signal(undefined);
verifie('un signal vide aussi', !!n.titre && !!n.o.body);
await t.range('etat.json', { n: 'importe quoi' });
n = await t.signal({ genre: 'rappel', jour: 'c', titre: 'La Quête du Bâtisseur', texte: 'Secours.' });
verifie('une partie illisible : le texte de secours', n.titre === 'La Quête du Bâtisseur' && n.o.body === 'Secours.');

console.log('\n7. Toucher la notification');
t = demarre();
let attente = null, fermee = 0;
const clic = async () => { fermee = 0; await t.ecoutes.notificationclick({ notification: { close: () => { fermee++; }, data: {} }, waitUntil: (p) => { attente = p; } }); await attente; };
await clic();
verifie('jeu fermé : il s\'ouvre, et sait qu\'il vient du rappel', fermee === 1 && t.ouvertes.join() === PORTEE + '?rappel=1', t.ouvertes.join());
const recu = []; let devant = 0;
t.fenetres = [{ url: 'https://exemple.test/autre-appli/', focus: async () => { devant += 10; }, postMessage: () => {} }, { url: PORTEE + 'index.html', focus: async () => { devant++; }, postMessage: (m) => recu.push(m) }];
t.ouvertes = [];
await clic();
verifie('jeu déjà ouvert : il est remis devant et prévenu, sans seconde fenêtre', devant === 1 && recu.length === 1 && recu[0].qb === 'rappel' && t.ouvertes.length === 0, JSON.stringify(recu));

console.log('\n8. Les mises à jour du jeu gardent la partie rangée pour le rappel');
t = demarre();
await t.range('etat.json', partie());
t.reserves['qb-ancienne-version'] = { x: 'y' };
attente = null;
t.ecoutes.activate({ waitUntil: (p) => { attente = p; } });
await attente;
verifie('l\'ancienne copie du jeu est effacée, pas la réserve du rappel', !('qb-ancienne-version' in t.reserves) && !!t.lis('etat.json'), Object.keys(t.reserves).join());
attente = null;
t.ecoutes.install({ waitUntil: (p) => { attente = p; } });
await attente;
const version = Object.keys(t.reserves).find(k => /^qb-\d{8}-\d{6}$/.test(k));
verifie('la copie pour jouer hors connexion contient la petite icône des notifications', !!version && (PORTEE + 'badge.png') in t.reserves[version], Object.keys(t.reserves).join());

console.log('\nRÉSULTAT : ' + ok + ' réussies, ' + ko + ' échecs');
process.exit(ko ? 1 : 0);
