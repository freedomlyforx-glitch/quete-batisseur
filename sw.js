// La Quête du Bâtisseur : le petit programme qui tourne en arrière-plan sur le téléphone.
// Sa source est source/sw.js. Le fichier sw.js de la racine en est la copie, fabriquée par source/build.py :
// on ne modifie que la source.
//
// 1) Réseau d'abord (toujours la dernière version en ligne), copie locale pour jouer hors connexion.
//    Les images et les musiques, plus lourdes, font l'inverse : une fois reçues, elles sont gardées dans la réserve
//    "qb-medias" et ne sont plus retéléchargées, même quand le jeu est mis à jour. Chacune est demandée avec
//    l'empreinte de son contenu (?h=...) : si le fichier change, son adresse change, et l'ancienne copie est effacée.
// 2) Rappel du matin : quand le signal du matin arrive, il affiche la notification. Le texte est écrit ici, sur le
//    téléphone, à partir de la partie (que le jeu range dans la réserve "qb-notif") et de sage.json.
const C="qb-20261214-145722",NOTIF="qb-notif",MEDIAS="qb-medias",M={"img/chauves.png":"54adc40f85","img/chevalier.png":"b016267ccb","img/corbeau.png":"f43e2d9142","img/crapaud.png":"e1e769bf23","img/dragon.png":"8cc916044e","img/enigme-bleue.png":"90c722a25e","img/enigme-rose.png":"07182c821a","img/enigme-verte.png":"dab070cdd0","img/enigme-violette.png":"4b25cdbb36","img/enigme.png":"c298b2d6d8","img/fond-0.png":"43d5e0e853","img/fond-1.png":"4ae73b5418","img/fond-2.png":"122e5f9260","img/fond-3.png":"7b6784497e","img/gargouille.png":"458bbcf9ed","img/gobelin.png":"e53c1393d4","img/golem.png":"e1a6378bb7","img/heros-attaque.png":"b41d38f048","img/heros.png":"a3cdc8cb09","img/hydre.png":"01afaef8e9","img/loup.png":"74af53cc0d","img/nuee.png":"563222af72","img/roi.png":"6e490dd66c","img/sorciere.png":"2718ec47d8","img/spectre.png":"271d976d58","img/troll-2.png":"b8dc7e7940","img/troll.png":"28639ce729","musique/combat.mp3":"d5f3df08e6","musique/donjon.mp3":"ed2abcf533","musique/gardien.mp3":"d1036e72b2","musique/monde.mp3":"148490e68b","musique/titre.mp3":"2bc767c7c4"},F=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png","badge.png"];
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:"reload"})))))});
// le nom d'un fichier du jeu ("img/gobelin.png") si l'adresse est celle d'une image ou d'une musique à jour, sinon rien
const media=adr=>{const u=new URL(adr),base=new URL(self.registration.scope).pathname,nom=u.pathname.indexOf(base)===0?u.pathname.slice(base.length):"";return u.origin===location.origin&&M[nom]&&u.search==="?h="+M[nom]?nom:""};
const menage=()=>caches.open(MEDIAS).then(c=>c.keys().then(ks=>Promise.all(ks.map(q=>media(q.url)?null:c.delete(q))))).catch(()=>{});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!==NOTIF&&x!==MEDIAS).map(x=>caches.delete(x)))).then(menage).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin||/(sage|version)\.json$/.test(u.pathname)||e.request.headers.has("range"))return;
  if(media(e.request.url)){e.respondWith(caches.open(MEDIAS).then(c=>c.match(e.request).then(r=>r||fetch(e.request).then(n=>{if(n.status===200)c.put(e.request,n.clone()).catch(()=>{});return n}))));return}
  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp)).catch(()=>{})}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});

/* ---------- rappel du matin ---------- */
const MOIS=["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
const SECOURS={titre:"La Quête du Bâtisseur",texte:"Le sage du Val t'attend : ouvre ton jeu pour voir ton action du jour."};
const normId=v=>{v=String(v);return/^d\ds\d+$/.test(v)||v[0]==="c"?v:"c"+v};
const lireJson=nom=>caches.open(NOTIF).then(c=>c.match(nom)).then(r=>r?r.json():null).catch(()=>null);
const garderJson=(nom,o)=>caches.open(NOTIF).then(c=>c.put(nom,new Response(JSON.stringify(o),{headers:{"content-type":"application/json"}}))).catch(()=>{});
// sage.json : ce que la conversation a déjà validé, même si le jeu n'a pas été rouvert depuis (quatre secondes au plus)
const lireSage=()=>Promise.race([fetch("sage.json?t="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.json():null),new Promise(f=>setTimeout(()=>f(null),4000))]).catch(()=>null);
// une action trop longue pour une notification : on garde la consigne, pas l'exemple qui suit
const court=t=>{t=String(t||"").trim();const k=t.indexOf(' : "');if(k>20)t=t.slice(0,k)+".";
  if(t.length>170){const c=t.slice(0,170),p=c.lastIndexOf(". ");t=p>60?c.slice(0,p+1):c.slice(0,c.lastIndexOf(" "))+"…"}return t};
const minus=t=>t?t.charAt(0).toLocaleLowerCase("fr")+t.slice(1):t;
const nb=(n,un,des)=>n+" "+(n>1?des:un);

// Le texte du rappel. e : la partie rangée par le jeu ; sage : sage.json (ou rien) ; avant : le rappel précédent (ou rien) ; t : maintenant.
function composer(e,sage,avant,t){
  const faits=new Set((sage&&Array.isArray(sage.faits)?sage.faits:[]).map(normId));
  const tx=sage&&sage.textes&&typeof sage.textes==="object"&&!Array.isArray(sage.textes)?sage.textes:{};
  const refus=Math.max(+e.refus||0,Math.floor(+(sage&&sage.refus)||0));
  const reste=(Array.isArray(e.file)?e.file:[]).filter(x=>x&&!faits.has(x.id));
  const tot=Array.isArray(e.tot)?e.tot:[],n=tot.reduce((a,b)=>a+(+b||0),0)-reste.length,etat={n,refus};
  // ce qui a changé depuis le rappel précédent : une victoire se fête, un long silence se dit
  let bilan="";
  if(avant){const dn=n-(+avant.n||0),dr=refus-(+avant.refus||0);
    if(dn>0||dr>0)bilan="Bien joué : "+[dn>0?nb(dn,"épreuve vaincue","épreuves vaincues"):"",dr>0?dr+" refus de plus":""].filter(Boolean).join(" et ")+".";
    else{const j=Math.floor((t-(+avant.t||t))/864e5);if(j>=2)bilan="Rien de nouveau depuis "+j+" jours."}}
  if(!reste.length)return{titre:"Chapitre 1 terminé",texte:(bilan?bilan+"\n":"")+"Toutes les épreuves sont vaincues. Viens voir le sage du Val.",etat};
  // l'épreuve du jour : la première qui reste dans le donjon en cours ; le gardien en dernier ; un troll des refus seulement s'il ne reste que lui
  const d=reste[0].d,ici=reste.filter(x=>x.d===d),ord=ici.filter(x=>!x.b),p=ord.length?(ord.find(x=>!(x.need>refus))||ord[0]):ici[0];
  const o=tx[p.id]||{},nom=o.nom?String(o.nom).slice(0,48):String(p.nom||"Une épreuve"),action=court(o.action?String(o.action).slice(0,240):p.txt);
  const lieu=(Array.isArray(e.dj)&&e.dj[d])||"Donjon "+(d+1),td=+tot[d]||ici.length,fd=td-ici.length;
  let suivi=lieu+" : "+nb(fd,"épreuve","épreuves")+" sur "+td+". "+refus+" refus sur 20.";
  if(+e.fin){const fin=new Date(+e.fin);suivi+=" "+nb(Math.max(0,Math.ceil((+e.fin-t)/864e5)),"jour","jours")+" avant le "+fin.getDate()+" "+MOIS[fin.getMonth()]+"."}
  return{titre:nom,texte:[bilan,"Aujourd'hui : "+minus(action),suivi].filter(Boolean).join("\n"),etat}}

self.addEventListener("push",e=>{let m={};try{m=e.data?e.data.json():{}}catch(x){m={}}
  e.waitUntil((async()=>{
    // quoi qu'il arrive, une notification s'affiche (le téléphone l'exige) : au pire, le texte de secours
    let titre=String(m.titre||SECOURS.titre),texte=String(m.texte||SECOURS.texte),muet=false;const essai=m.genre==="essai";
    try{const etat=await lireJson("etat.json");
      if(etat&&Array.isArray(etat.file)){const[sage,avant]=await Promise.all([lireSage(),lireJson("rappel.json")]),t=Date.now(),r=composer(etat,sage,avant,t);titre=r.titre;texte=r.texte;
        if(!essai){
          // le même rappel arrivé deux fois : on le réaffiche tel quel, sans sonner
          if(avant&&m.jour&&avant.j===m.jour){muet=true;if(avant.titre&&avant.texte){titre=avant.titre;texte=avant.texte}}
          else await garderJson("rappel.json",{n:r.etat.n,refus:r.etat.refus,t:!avant||r.etat.n!==+avant.n||r.etat.refus!==+avant.refus?t:(+avant.t||t),j:String(m.jour||""),titre,texte})}}}
    catch(x){}
    await self.registration.showNotification(titre,{body:texte,icon:"icon-192.png",badge:"badge.png",lang:"fr",tag:essai?"essai":"rappel",renotify:!muet,data:{genre:essai?"essai":"rappel"}})})())});

// toucher la notification ouvre le jeu (ou le remet devant), qui redit alors l'action du jour
self.addEventListener("notificationclick",e=>{e.notification.close();
  e.waitUntil((async()=>{const fen=await self.clients.matchAll({type:"window",includeUncontrolled:true}),f=fen.find(c=>c.url.indexOf(self.registration.scope)===0);
    if(f){try{await f.focus()}catch(x){}f.postMessage({qb:"rappel"});return}
    await self.clients.openWindow(self.registration.scope+"?rappel=1")})())});
