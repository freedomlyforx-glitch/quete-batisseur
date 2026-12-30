
/* ================= Son : musiques enregistrées (musique/*.mp3) et, en secours, petit synthé maison ================= */
// Images et musiques du jeu, avec l'empreinte de chaque fichier : la liste est écrite par source/build.py.
const MEDIA=__MEDIAS__,murl=p=>MEDIA[p]?p+"?h="+MEDIA[p]:p;
const AU={ctx:null,on:true,cur:null,want:"titre",step:0,next:0,ms:null,pos:{}};
try{AU.on=localStorage.getItem("qb_son")!=="0"}catch(e){}
const midi=n=>440*Math.pow(2,(n-69)/12),NIX={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const mel=s=>s.trim().split(/\s+/).map(t=>{const m=/^([A-G])(#?)(\d)$/.exec(t);return m?12*(+m[3]+1)+NIX[m[1]]+(m[2]?1:0):0});
const QUAL={m:[0,3,7,12],M:[0,4,7,12]};
const TR={
  titre:{bpm:80,prog:[[57,"m"],[53,"M"],[60,"M"],[55,"M"]],arp:2,mel:mel("E5 . . A5 . . C6 .  A5 . . F5 . . C5 .  E5 . . G5 . . C6 .  B5 . . G5 . . D5 ."),mv:.05,ml:3},
  monde:{bpm:104,prog:[[60,"M"],[57,"m"],[53,"M"],[55,"M"]],arp:1,dr:1,mel:mel("E5 . G5 C6 . B5 G5 .  A5 . C6 E6 . C6 A5 .  F5 . A5 C6 . A5 F5 .  G5 . B5 D6 . . . ."),mv:.05,ml:1.8},
  donjon:{bpm:72,prog:[[57,"m"],[53,"M"],[50,"m"],[52,"M"]],arp:2,mel:mel("A4 . . C5 . . E5 .  F5 . . E5 . . C5 .  D5 . . F5 . . A5 .  G#5 . . E5 . . B4 ."),mv:.06,ml:3.2},
  combat:{bpm:150,prog:[[57,"m"],[57,"m"],[53,"M"],[55,"M"]],arp:3,dr:2,mel:mel("A5 . A5 C6 . A5 E5 .  A5 . C6 E6 . C6 A5 .  F5 . A5 C6 . A5 F5 .  G5 . B5 D6 . B5 G5 B5"),mv:.04,ml:1.5},
  boss:{bpm:164,prog:[[52,"m"],[52,"m"],[48,"M"],[50,"M"]],arp:3,dr:2,mel:mel("E5 . G5 . B5 A5 G5 .  E5 . G5 . B5 . D6 .  C5 . E5 . G5 F#5 E5 .  D5 . F#5 . A5 . F#5 A5"),mv:.032,ml:1.4,saw:1}};
function audioInit(){
  if(AU.ctx){if(AU.ctx.state!=="running"){try{const p=AU.ctx.resume();p&&p.catch&&p.catch(()=>{})}catch(e){}}return}
  try{AU.ctx=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  const c=AU.ctx;AU.master=c.createGain();AU.master.gain.value=AU.on?.5:0;AU.master.connect(c.destination);
  AU.mus=c.createGain();AU.mus.gain.value=.5;AU.mus.connect(AU.master);AU.fx=c.createGain();AU.fx.gain.value=2.2;AU.fx.connect(AU.master);
  const b=c.createBuffer(1,(c.sampleRate*.4)|0,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;AU.noise=b;
  setInterval(tick,35);music(AU.want,true)}
function tone(f,t,dur,type,vol,dest,to){const c=AU.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(dest||AU.fx);o.start(t);o.stop(t+dur+.05)}
function noiz(t,dur,vol,freq,dest){const c=AU.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=AU.noise;f.type="bandpass";f.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f);f.connect(g);g.connect(dest||AU.fx);s.start(t);s.stop(t+dur+.02)}
function music(name,force){AU.want=name;if(!AU.ctx)return;if(AU.cur===name&&!force)return;AU.cur=name;AU.step=0;AU.next=AU.ctx.currentTime+.08;
  musStop(name?.3:.45);const m=name&&musLoad(name);if(m&&m.st===2)musJoue()}
/* ---------- musiques enregistrées ----------
   Chaque piste du jeu a son fichier : il est lu en entier puis joué par le même moteur que les bruitages (le téléphone
   en mode silencieux reste donc silencieux). Tant que le fichier charge, on attend quelques secondes en silence ;
   s'il tarde trop ou s'il est introuvable (hors connexion, par exemple), le petit synthé joue son air à la place. */
// piste -> [fichier, volume, reprend là où elle s'était arrêtée, délai avant de partir (le temps du bruitage de rencontre)]
const MUS={titre:["titre",.35,1,.03],monde:["monde",.37,1,.03],donjon:["donjon",.36,1,.03],combat:["combat",.45,0,.34],boss:["gardien",.48,0,.34]},MB={};
function musLoad(n){const d=MUS[n],k=d&&"musique/"+d[0]+".mp3";if(!d||!MEDIA[k]||!AU.ctx||!AU.on)return null;
  const m=MB[n]||(MB[n]={st:0,t:0});m.u=Date.now();if(m.st===1||m.st===2||(m.st===3&&Date.now()-m.t<60000))return m;
  m.st=1;m.t=Date.now();const ac=window.AbortController?new AbortController():null,to=setTimeout(()=>{try{ac&&ac.abort()}catch(e){}},90000);
  fetch(murl(k),ac?{signal:ac.signal}:{}).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()})
    .then(ab=>new Promise((ok,ko)=>{try{const p=AU.ctx.decodeAudioData(ab,ok,ko);p&&p.catch&&p.catch(ko)}catch(e){ko(e)}}))
    .then(b=>{clearTimeout(to);m.fin=musFondu(b);m.buf=b;m.st=2;musTri(n);if(AU.cur===n&&!AU.ms)musJoue()})
    .catch(()=>{clearTimeout(to);m.buf=null;m.st=3;m.t=Date.now()});
  return m}
// Prépare une musique pour tourner en boucle : on saute le silence de la fin (elle rend la durée utile, en secondes),
// et on adoucit le début et la fin pour que la reprise ne claque pas.
function musFondu(b){const sr=b.sampleRate,N=b.length;let n=N;try{const ch=[];for(let c=0;c<b.numberOfChannels;c++)ch.push(b.getChannelData(c));
  const bas=Math.max(0,N-Math.round(sr*6));let k=N-1;for(;k>bas;k-=8){let v=0;for(const d of ch){const x=d[k];v=Math.max(v,x<0?-x:x)}if(v>.004)break}
  n=Math.min(N,k+Math.round(sr*.45));const a=Math.min(n>>2,(sr*.015)|0),z=Math.min(n>>2,(sr*.7)|0);
  for(const d of ch){for(let i=0;i<a;i++)d[i]*=i/a;for(let i=0;i<z;i++)d[n-1-i]*=i/z;for(let i=n;i<N;i++)d[i]=0}}catch(e){n=N}return n/sr}
// une musique décodée pèse lourd en mémoire : on n'en garde que trois, les dernières écoutées
function musTri(garde){const pretes=Object.keys(MB).filter(k=>MB[k].st===2),l=pretes.filter(k=>k!==garde&&k!==AU.cur&&!(AU.ms&&AU.ms.n===k)).sort((a,b)=>MB[a].u-MB[b].u);
  let n=pretes.length;while(n>3&&l.length){const k=l.shift();MB[k].buf=null;MB[k].st=0;n--}}
function musJoue(){const n=AU.cur,d=MUS[n],m=MB[n];if(!d||!m||m.st!==2||!AU.ctx||!AU.on)return;musStop(.2);
  const c=AU.ctx,t=c.currentTime+d[3],s=c.createBufferSource(),g=c.createGain(),D=Math.min(m.buf.duration,m.fin||m.buf.duration);let o=d[2]?AU.pos[n]||0:0;if(!(o>0&&o<D-4))o=0;const fi=o?.5:.12;
  s.buffer=m.buf;s.loop=true;if(D<m.buf.duration-.02){s.loopStart=0;s.loopEnd=D}g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(d[1],t+fi);s.connect(g);g.connect(AU.master);
  try{s.start(t,o)}catch(e){return}m.u=Date.now();AU.ms={n,s,g,t0:t,o,D,v:d[1],fi}}
function musStop(f){const x=AU.ms;if(!x)return;AU.ms=null;const t=AU.ctx.currentTime,k=Math.max(0,t-x.t0);
  if(MUS[x.n][2])AU.pos[x.n]=(x.o+k)%x.D;
  try{x.g.gain.cancelScheduledValues(t);x.g.gain.setValueAtTime(Math.max(.0001,x.v*Math.min(1,k/x.fi)),t);x.g.gain.linearRampToValueAtTime(.0001,t+f);x.s.stop(t+f+.05)}catch(e){try{x.s.stop()}catch(e2){}}
  setTimeout(()=>{try{x.s.disconnect();x.g.disconnect()}catch(e){}},f*1000+400)}
function tick(){if(!AU.ctx||!AU.cur||!AU.on||AU.ctx.state!=="running")return;{const f=MB[AU.cur];if(AU.ms||(f&&f.st===1&&Date.now()-f.t<5000))return}const tr=TR[AU.cur];if(!tr)return;const sd=60/tr.bpm/4,c=AU.ctx;if(AU.next<c.currentTime-.4)AU.next=c.currentTime+.05;
  while(AU.next<c.currentTime+.14){const t=AU.next,st=AU.step,bar=Math.floor(st/16)%tr.prog.length,s=st%16,[root,q]=tr.prog[bar],iv=QUAL[q];
    try{
      if(tr.dr){if(s%2===0)tone(midi(root-12+(s%8===6?12:0)),t,sd*1.6,"triangle",.15,AU.mus)}else if(s%8===0)tone(midi(root-12),t,sd*7.4,"sine",.17,AU.mus);
      if(tr.arp===1)tone(midi(root+12+iv[s%4]),t,sd*.9,"square",.013,AU.mus);else if(tr.arp===3)tone(midi(root+12+iv[s%4]),t,sd*.9,"square",.018,AU.mus);else if(s%2===0)tone(midi(root+12+iv[(s/2)%4]),t,sd*3,"triangle",.04,AU.mus);
      if(s%2===0){const n=tr.mel[(bar*8+s/2)%tr.mel.length];if(n)tone(midi(n),t,sd*tr.ml,tr.saw?"sawtooth":"square",tr.mv,AU.mus)}
      if(tr.dr){if(s%8===0)tone(110,t,.16,"sine",.28,AU.mus,40);if(s%4===2)noiz(t,.03,.04,7000,AU.mus);if(tr.dr===2&&s%8===4)noiz(t,.12,.12,1800,AU.mus)}
    }catch(e){}
    AU.next+=sd;AU.step++}}
const sfx=f=>(...a)=>{if(!AU.ctx||!AU.on)return;try{f(AU.ctx.currentTime,...a)}catch(e){}};
const SFX={
  blip:sfx(t=>tone(880,t,.06,"square",.06)),
  enc:sfx(t=>{for(let i=0;i<6;i++)tone(300+i*140,t+i*.05,.06,"square",.07)}),
  hit:sfx(t=>{noiz(t,.18,.35,1400);tone(220,t,.2,"sawtooth",.12,null,60)}),
  win:sfx(t=>{[72,76,79,84].forEach((n,i)=>tone(midi(n),t+i*.09,.12,"square",.09));[76,79,84,88].forEach(n=>tone(midi(n),t+.4,.7,"square",.055));tone(midi(60),t+.4,.7,"triangle",.12)}),
  lvl:sfx(t=>{[67,72,76,79,84,88].forEach((n,i)=>tone(midi(n),t+i*.07,.14,"triangle",.1))}),
  open:sfx(t=>{[60,64,67,72,76].forEach((n,i)=>tone(midi(n),t+i*.1,.3,"triangle",.1))}),
  flee:sfx(t=>tone(500,t,.25,"square",.06,null,160)),
  door:sfx(t=>{noiz(t,.25,.12,400);tone(90,t,.25,"sine",.2,null,50)}),
  ref:sfx(t=>{[64,67,71,76].forEach((n,i)=>tone(midi(n),t+i*.06,.1,"square",.08))})};

document.addEventListener("visibilitychange",()=>{if(!AU.ctx)return;try{const p=document.hidden?AU.ctx.suspend():AU.ctx.resume();p&&p.catch&&p.catch(()=>{})}catch(e){}});

/* ================= Moteur ================= */
const app=$("app"),cv=$("cv"),lt=$("lt"),G=cv.getContext("2d"),L=lt.getContext("2d");
const RM=matchMedia("(prefers-reduced-motion:reduce)").matches;
const typo=v=>String(v==null?"":v).replace(/ ([:;!?»])/g,"\u00a0$1").replace(/(\d) (jours?|refus|XP|h|minutes?)\b/g,"$1\u00a0$2");
const esc=v=>typo(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let Z=2,VW=195,VH=350,map=null,world=null,mode="title",now=0,route=null,held=null,parts=[],B=null,started=false,lastSave=0;
const hero={x:13,y:29,fx:13,fy:29,px:0,py:0,mv:1,moving:false,dir:0,n:0},cam={x:0,y:0,f:.5};
function resize(){const w=app.clientWidth||innerWidth,h=app.clientHeight||innerHeight;{const mn=Math.min(w,h);Z=mn<=520?2:mn<=980?3:4};VW=Math.ceil(w/Z);VH=Math.ceil(h/Z);
  ECH=Z*Math.max(1,Math.min(Z>2?1.5:2,window.devicePixelRatio||1));cv.width=Math.round(VW*ECH);cv.height=Math.round(VH*ECH);lt.width=VW;lt.height=VH;
  for(const c of[cv,lt]){c.style.width=VW*Z+"px";c.style.height=VH*Z+"px"}G.setTransform(ECH,0,0,ECH,0,0);G.imageSmoothingQuality="high";if(B)B.bg=null}
addEventListener("resize",resize);

/* ---------- images du jeu (img/*.webp) : monstres, héros, décors, carte, objets ----------
   Tant qu'une image n'est pas arrivée, le jeu dessine la sienne (art.js), comme avant. */
const IMG={};
function imgLoad(n){const k="img/"+n+".webp";if(n in IMG||!MEDIA[k])return;IMG[n]=0;const i=new Image();i.decoding="async";
  const pret=b=>{const w=i.naturalWidth,h=i.naturalHeight;IMG[n]={im:b,iw:w,ih:h,width:w/DEN,height:h/DEN};if(n==="heros")portrait()};
  // décodée une fois pour toutes : le téléphone n'a plus à la rouvrir pendant qu'on marche
  i.onload=()=>{window.createImageBitmap?createImageBitmap(i).then(pret,()=>pret(i)):pret(i)};i.onerror=()=>{delete IMG[n]};i.src=murl(k)}
const img=n=>IMG[n]||null;
// le visage du héros dans le bandeau du haut
function portrait(){const c=$("face"),g=c.getContext("2d"),s=img("heros");c.width=c.height=96;if(s){g.imageSmoothingQuality="high";const k=s.iw;g.drawImage(s.im,k*.13,s.ih*.055,k*.6,k*.6,0,0,96,96)}else{g.imageSmoothingEnabled=false;g.drawImage(HERO[0][0],0,4,96,96)}}
// quelle image pour quelle épreuve : les variantes de couleur du jeu ont chacune la leur
function imgMon(st){const p=st.pal||{},s=st.spr;
  if(s==="crapaud"&&p.crown)return"roi";if(s==="nuee"&&p.bat)return"chauves";if(s==="troll"&&p.skin)return"troll-2";
  if(s==="enigme")return({"#ffd24a":"enigme","#ff8ad0":"enigme-rose","#9dff8a":"enigme-verte","#c9a8ff":"enigme-violette"})[p.glow]||"enigme-bleue";
  return s}
const VOLE={chauves:1,corbeau:1,nuee:1,spectre:1},SOL=[216,216,206,216];   // ceux qui flottent ; la ligne du sol dans chaque décor
function fondCombat(i,w,h,fy){const f=img("fond-"+i);if(!f)return battleBg(i,w,h,fy);
  // le décor garde ses proportions, couvre l'écran, et sa ligne de sol tombe juste au-dessus des pieds
  return mkHD(w,h,g=>{const sol=(SOL[i]||216)/432,cible=fy-18,k=Math.max(w/f.width,cible/(f.height*sol),(h-cible)/(f.height*(1-sol))*.72),fw=f.width*k,fh=f.height*k,y0=Math.min(0,cible-fh*sol),x0=(w-fw)/2;
    D(g,f,x0,y0,fw,fh);if(y0+fh<h){g.fillStyle="#0b0818";g.fillRect(0,y0+fh-1,w,h)}
    const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,"rgba(8,4,24,.28)");q.addColorStop(.3,"rgba(8,4,24,0)");q.addColorStop(1,"rgba(8,4,24,.3)");g.fillStyle=q;g.fillRect(0,0,w,h)})}

/* ---------- sauvegarde ---------- */
function fix(o){const s=Object.assign(def(),o||{});if(!Array.isArray(s.extra))s.extra=[];s.extra=[0,1,2,3].map(k=>Array.isArray(s.extra[k])?s.extra[k]:[]);["coffres","journal","chat"].forEach(k=>{if(!Array.isArray(s[k]))s[k]=[]});if(!s.done||typeof s.done!=="object")s.done={};
  s.xp=+s.xp||0;s.refus=+s.refus||0;if(s.mv!==MV||!(s.map>=-1&&s.map<4)){s.map=-1;s.x=SPAWN[0];s.y=SPAWN[1];s.mv=MV}return s}
function saveLocal(){try{localStorage.setItem(PATH,JSON.stringify(S))}catch(e){}}
function save(){S.rev=(S.rev||0)+1;saveLocal();notifSync()}
try{const l=localStorage.getItem(PATH);if(l)S=fix(JSON.parse(l))}catch(e){}

/* ---------- interface ---------- */
function ui(){const l=lvlOf(S.xp),a=need(l),b=need(l+1);$("lvl").textContent="Niveau "+l;$("titre").textContent=TITRES[Math.min(l-1,TITRES.length-1)];$("xpbar").style.width=Math.round((S.xp-a)/(b-a)*100)+"%";
  const nd=[0,1,2,3].filter(djDone).length;$("goalT").textContent=joursRestants()+" jours, "+nd+" donjon"+(nd>1?"s":"")+" sur 4";$("goalB").style.width=nd*25+"%";$("refT").textContent=S.refus+" sur 20";$("bM").classList.toggle("off",!AU.on)}
function label(){$("bStart").textContent=S.xp>0||S.intro?"Continuer l'aventure":"Commencer l'aventure"}
function uiVis(){$("hud").hidden=!started||!!B||mode==="title";$("pad").hidden=!(started&&mode==="map")}
function toast(t){const e=$("toast");e.textContent=t;e.classList.add("on");clearTimeout(toast.h);toast.h=setTimeout(()=>e.classList.remove("on"),2800)}
function banner(t,s){const e=$("lieu");e.textContent=t;if(s){const sm=document.createElement("small");sm.textContent=s;e.appendChild(sm)}e.classList.add("on");clearTimeout(banner.h);banner.h=setTimeout(()=>e.classList.remove("on"),2600)}
function fade(cb){const f=$("flash");f.style.transition="opacity .22s";f.style.background="#000";f.style.opacity=1;const pm=mode;mode="fade";setTimeout(()=>{mode=pm;cb();uiVis();setTimeout(()=>{f.style.opacity=0},40)},RM?20:250)}
function gain(xp,txt){const l0=lvlOf(S.xp);S.xp+=xp;const d=new Date();S.journal.unshift({d:String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0"),t:txt+" (+"+xp+" XP)"});S.journal=S.journal.slice(0,60);save();ui();const l1=lvlOf(S.xp);return l1>l0?l1:0}
const titreDe=l=>TITRES[Math.min(l-1,TITRES.length-1)];

/* ---------- dialogues ---------- */
let DQ=[],DP=null,DT=0,DM="map";
function say(pages,done){if(mode!=="dlg")DM=mode;mode="dlg";held=null;route=null;DQ=pages.slice();DQ.done=done;page()}
function closeWin(){clearInterval(DT);DT=0;$("win").hidden=true;mode=DM;uiVis()}
function page(){const p=DQ.shift();if(!p){const d=DQ.done;closeWin();d&&d();return}
  DP=p;$("win").hidden=false;uiVis();$("wWho").textContent=p.who||"";const tg=$("wTag");tg.hidden=true;const tx=$("wTxt"),ch=$("wCh");ch.innerHTML="";clearInterval(DT);DT=0;let n=0;const full=typo(p.txt);
  const end=()=>{clearInterval(DT);DT=0;tx.textContent=full;ch.innerHTML="";(p.ch||[["Continuer",null,1]]).forEach(([l,f,y])=>{const b=document.createElement("button");b.textContent=l;if(y)b.className="y";b.onclick=()=>{SFX.blip();if(p.ch){DQ.length=0;closeWin();f&&f()}else page()};ch.appendChild(b)})};
  p.skip=end;if(RM)end();else{const vu=document.createTextNode(""),reste=document.createElement("span");reste.style.color="transparent";reste.textContent=full;tx.replaceChildren(vu,reste);DT=setInterval(()=>{n+=2;vu.data=full.slice(0,n);reste.textContent=full.slice(n);if(n>=full.length)end()},18)}}
$("win").addEventListener("click",e=>{if(e.target.tagName!=="BUTTON"&&DT&&DP&&mode==="dlg")DP.skip()});

/* ---------- cartes ---------- */
const actorAt=(x,y)=>map.actors.find(a=>a.solid&&a.x===x&&a.y===y);
function place(x,y,d){hero.x=hero.fx=x;hero.y=hero.fy=y;hero.mv=1;hero.moving=false;hero.dir=d;hero.px=x*T;hero.py=y*T}
function camUp(){const mw=map.w*T,mh=map.h*T;let x=hero.px+8-VW/2,y=hero.py+8-VH*cam.f;cam.x=mw<=VW?(mw-VW)/2:Math.max(0,Math.min(mw-VW,x));cam.y=mh<=VH?(mh-VH)/2:Math.max(0,Math.min(mh-VH,y))}
function loadMap(fromDj){route=null;held=null;parts=[];
  if(S.map<0){map=world||(world=buildWorld());if(fromDj!=null){const o=OBJ.find(o=>o.k==="dj"&&o.i===fromDj);S.x=o.door[0];S.y=o.door[1]+1}if(map.solid(S.x,S.y)||actorAt(S.x,S.y)){S.x=SPAWN[0];S.y=SPAWN[1]}place(S.x,S.y,0);music("monde")}
  else{map=buildDungeon(S.map);place(map.spawn[0],map.spawn[1],3);music("donjon");musLoad("combat")}
  camUp()}
function refreshDungeon(){if(S.map<0||!map||map.kind!=="dj")return;const p=[hero.x,hero.y,hero.dir],seal=map.actors.find(a=>a.kind==="seal");map=buildDungeon(S.map);
  if(seal&&!map.actors.some(a=>a.kind==="seal")){burst(seal.x*T+8,seal.y*T+6,"#ff6ad5",18);burst(seal.x*T+8,seal.y*T+6,"#5fe0e6",18);SFX.open()}if(!map.solid(p[0],p[1])&&!actorAt(p[0],p[1]))place(p[0],p[1],p[2]);else place(map.spawn[0],map.spawn[1],3);camUp()}
function enter(i){SFX.door();fade(()=>{S.map=i;loadMap();saveLocal();banner(DJ[i].nom,DJ[i].duree)})}
function askLeave(){say([{who:"Escalier",txt:"Sortir du donjon ?",ch:[["Sortir",()=>{SFX.door();const i=S.map;fade(()=>{S.map=-1;loadMap(i);saveLocal();banner("Le Val d'Aix")})},1],["Rester"]]}])}
function bumpObj(o){SFX.blip();
  if(o.k==="shop")return say([{who:"Ton magasin",txt:"Il tourne, et ta routine du matin s'occupe de l'administratif. Ton aventure ne se joue pas ici : elle t'attend dans les donjons."}]);
  if(o.k==="hut")return openSage();
  const d=DJ[o.i],left=steps(o.i).filter(s=>!S.done[s.id]).length;
  if(!unlocked(o.i))return say([{who:d.nom,txt:"Une force scelle l'entrée. Termine d'abord "+DJ[o.i-1].nom+"."}]);
  say([{who:d.nom,txt:d.duree+". "+(left?"Il te reste "+left+" épreuve"+(left>1?"s":"")+" à vaincre ici.":"Donjon conquis.")+" Entrer ?",ch:[["Entrer",()=>enter(o.i),1],["Plus tard"]]}])}
function chestBump(a){const i=S.map;if(S.coffres.includes(i))return toast("Coffre déjà ouvert");
  if(!djDone(i))return say([{who:"Coffre scellé",txt:"Il ne s'ouvrira qu'une fois le gardien vaincu."}]);
  S.coffres.push(i);SFX.open();a.spr=chestSpr(true);burst(a.x*T+8,a.y*T+6,"#ffe14a",28);const up=gain(150,"Coffre ouvert : "+DJ[i].nom);map.ready=false;
  say([{who:"Trésor !",txt:DJ[i].fin+" Tu gagnes 150 XP."+(up?"\nNiveau "+up+" : "+titreDe(up)+" !":"")+"\n"+(i<3?DJ[i+1].ouv:"Chapitre 1 terminé : ton entreprise est sur les rails.")}])}

/* ---------- déplacements ---------- */
function step(dx,dy){if(mode!=="map"||hero.moving)return false;hero.dir=dy>0?0:dy<0?1:dx<0?2:3;const nx=hero.x+dx,ny=hero.y+dy,a=actorAt(nx,ny);
  if(a){route=null;held=null;if(a.bump){SFX.blip();a.bump(a)}return false}
  const tr=map.trig[nx+","+ny];if(tr&&tr.block){route=null;held=null;tr.fn();return false}
  if(map.solid(nx,ny)){route=null;return false}
  hero.fx=hero.x;hero.fy=hero.y;hero.x=nx;hero.y=ny;hero.mv=0;hero.moving=true;return true}
function goTo(tx,ty){if(map.kind==="ow"){const t=map.trig[tx+","+ty];if(t&&t.o){tx=t.o.door[0];ty=t.o.door[1]}}
  if(tx===hero.x&&ty===hero.y)return;const W=map.w,H=map.h,tgt=!!(actorAt(tx,ty)||(map.trig[tx+","+ty]&&map.trig[tx+","+ty].block));
  const free=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&!map.solid(x,y)&&!actorAt(x,y);if(!tgt&&!free(tx,ty))return;
  const prev=new Map(),key=(x,y)=>y*W+x,q=[[hero.x,hero.y]];prev.set(key(hero.x,hero.y),-1);let found=null;
  while(q.length){const[x,y]=q.shift();if(tgt?Math.abs(x-tx)+Math.abs(y-ty)===1:x===tx&&y===ty){found=[x,y];break}
    for(const[dx,dy]of[[0,1],[0,-1],[-1,0],[1,0]]){const nx=x+dx,ny=y+dy,k=key(nx,ny);if(!prev.has(k)&&free(nx,ny)){prev.set(k,key(x,y));q.push([nx,ny])}}}
  if(!found)return;const path=[];let c=key(found[0],found[1]);while(prev.get(c)!==-1){const p=prev.get(c);path.unshift([(c%W)-(p%W),((c/W)|0)-((p/W)|0)]);c=p}
  if(tgt)path.push([tx-found[0],ty-found[1]]);route=path;held=null}
function update(dt){
  if(sageNew&&started&&!introDue&&map&&mode==="map"&&!B&&!hero.moving){const r=sageNew;sageNew=null;try{applySage(r)}catch(e){console.error(e)}}
  if(rappelDu&&!sageNew&&started&&!introDue&&map&&mode==="map"&&!B&&!hero.moving){rappelDu=false;const p=prochaine();if(p){SFX.blip();say([{who:"Le sage du Val",txt:"Ton action du jour : "+p.nom+".\n"+p.txt}])}}
  if(map&&mode!=="title"&&!B){
    if(hero.moving){hero.mv+=dt/(route?125:150);if(hero.mv>=1){hero.mv=1;hero.moving=false;hero.n++;if(S.map<0){S.x=hero.x;S.y=hero.y;if(now-lastSave>1500){saveLocal();lastSave=now}}}}
    if(mode==="map"&&!hero.moving){if(route&&route.length){const[dx,dy]=route.shift();if(!step(dx,dy))route=null}else if(held)step(held[0],held[1])}
    hero.px=(hero.fx+(hero.x-hero.fx)*hero.mv)*T;hero.py=(hero.fy+(hero.y-hero.fy)*hero.mv)*T;
    const tf=mode==="dlg"?.33:.5;cam.f+=(tf-cam.f)*(RM?1:Math.min(1,dt/110));if(Math.abs(tf-cam.f)<.004)cam.f=tf;camUp();ambient(dt)}
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.l-=dt;if(p.l<=0){parts.splice(i,1);continue}p.x+=p.vx*dt/16;p.y+=p.vy*dt/16;if(p.g)p.vy+=p.g*dt/16}}
function burst(x,y,col,n){if(RM)n=4;for(let i=0;i<n;i++){const a=Math.random()*6.283,s=.4+Math.random()*1.4;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-.6,l:500+Math.random()*500,m:1000,c:col,g:.03,sz:i%3?1:2})}}
function ambient(dt){if(RM)return;const cx=cam.x,cy=cam.y;
  if(map.kind==="ow"){if(parts.length<36&&Math.random()<dt*.004)parts.push({x:cx+Math.random()*VW,y:cy+Math.random()*VH,vx:(Math.random()-.5)*.15,vy:-.05-Math.random()*.1,l:3200,m:3200,c:"#fff2a8",bl:1});
    if(map.smoke&&Math.random()<dt*.006)parts.push({x:map.smoke[0]+Math.random()*3,y:map.smoke[1],vx:.06+Math.random()*.08,vy:-.22,l:2600,m:2600,c:"#e6e0f0",sz:1,fum:1})}
  else{if(parts.length<30&&Math.random()<dt*.003)parts.push({x:cx+Math.random()*VW,y:cy+Math.random()*VH,vx:(Math.random()-.5)*.08,vy:-.03,l:3000,m:3000,c:"rgb("+map.th.amb+")",bl:1});
    if(Math.random()<dt*.005&&map.deco.length){const d=map.deco[(Math.random()*map.deco.length)|0];if(d.k==="torch")parts.push({x:d.x*T+7+Math.random()*2,y:d.y*T+2,vx:(Math.random()-.5)*.1,vy:-.25,l:800,m:800,c:"#ffb03a"})}}}

/* ---------- rendu de la carte ---------- */
// l'image fine d'un personnage ou d'un objet de la carte, et la boîte où il tient
function finesse(a){if(a.kind==="mon"){const s=img(imgMon(a.st));return s&&[s,a.boss?46:31,a.boss?42:30]}
  if(a.kind==="npc"){const s=img("sage");return s&&[s,24,29]}
  if(a.kind==="sign"){const s=img("stele");return s&&[s,16,21]}
  if(a.kind==="chest"){const s=img(S.coffres.includes(S.map)?"coffre-ouvert":"coffre");return s&&[s,20,20]}
  if(a.kind==="prop"){const n=OBJD[map.i][a.v],s=img(n);return s&&[s,...TAID[n]]}
  return null}
function drawActor(a,cx,cy,t){const X=a.x*T-cx,Y=a.y*T-cy;
  if(a.kind==="seal"){G.save();G.globalCompositeOperation="lighter";for(let k=0;k<5;k++){const h=20+5*Math.sin(t/260+k*1.7),q=G.createLinearGradient(0,Y+14-h,0,Y+15),c=k%2?"95,224,230":"255,106,213";q.addColorStop(0,"rgba("+c+",0)");q.addColorStop(1,"rgba("+c+","+(.55+.25*Math.sin(t/160+k*1.7)).toFixed(2)+")");G.fillStyle=q;G.fillRect(X+k*3.2,Y+14-h,3.2,h)}G.restore();repere(G,"lock",X+8,Y+5);return}
  const f=finesse(a),s=f?f[0]:a.spr,bob=a.bob&&!RM?Math.sin(t/330+a.x*2)*.9:0;let w=s.width,h=s.height,pied=Y+T-(a.kind==="npc"?3:1);
  if(f){const k=Math.min(f[1]/w,f[2]/h);w*=k;h*=k;pied=Y+T-(a.boss?0:1.5)}
  const top=pied-h;ombre(G,X+8,pied-.6,Math.max(6,Math.min(20,w*.46)),.55);D(G,s,X+8-w/2,top+(f?bob*.7:Math.round(bob)),w,h);
  if(a.kind==="prop"&&OBJD[map.i][a.v]==="brasero"&&!RM){G.save();G.globalCompositeOperation="lighter";const r=9+Math.sin(t/90+a.x)*1.2,q=G.createRadialGradient(X+8,top+5,0,X+8,top+5,r);q.addColorStop(0,"rgba(255,170,70,.5)");q.addColorStop(1,"rgba(255,120,40,0)");G.fillStyle=q;G.fillRect(X-6,top-9,28,28);G.restore()}
  if(a.kind==="mon"&&!(a.boss&&map.actors.some(q=>q.kind==="seal")))repere(G,"bang",X+8,top-3+Math.sin(t/200)*1.5);
  if(a.kind==="chest"&&map.ready)repere(G,"arrow",X+8,top-3+Math.sin(t/220)*2)}
// le héros sur la carte : planche img/marche.webp, 4 pas (colonnes) de face, de dos et de profil gauche (lignes)
function drawHero(cx,cy){const X=hero.px-cx,Y=hero.py-cy,m=img("marche");ombre(G,X+8,Y+14,8.5,.55);
  if(!m){G.imageSmoothingEnabled=false;G.drawImage(HERO[hero.dir][hero.moving&&hero.mv<.55?(hero.n%2?1:3):0],Math.round(X),Math.round(Y)-3);return}
  const w=m.width/4,h=m.height/3,l=hero.dir===0?0:hero.dir===1?1:2,p=hero.moving?(hero.mv<.5?(hero.n%2?1:3):(hero.n%2?2:0)):0,k=m.iw/4,q=m.ih/3,saut=hero.moving?Math.sin(hero.mv*Math.PI)*.8:0;
  G.imageSmoothingEnabled=true;G.save();G.translate(X+8,Y+15.5-saut);if(hero.dir===3)G.scale(-1,1);G.drawImage(m.im,p*k,l*q,k,q,-w/2,-h,w,h);G.restore()}
function drawMarks(cx,cy,t,hd){let goal=-1;for(let i=0;i<4;i++)if(unlocked(i)&&!djDone(i)){goal=i;break}
  for(const o of OBJ){if(o.k!=="dj")continue;const X=o.door[0]*T-cx,Y=o.door[1]*T-cy,e=map.ents[o.i],x=e.cx-cx,y=(hd?HAUT[o.i]*T:e.top)-cy;
    if(!unlocked(o.i)){G.save();G.globalCompositeOperation="lighter";for(let k=0;k<4;k++){const q=G.createLinearGradient(0,Y-12,0,Y+15);q.addColorStop(0,"rgba(190,120,255,0)");q.addColorStop(1,"rgba(190,120,255,"+(.42+.25*Math.sin(t/200+k)).toFixed(2)+")");G.fillStyle=q;G.fillRect(X+k*4,Y-12,4,27)}G.restore();repere(G,"lock",X+8,Y+9)}
    else if(S.coffres.includes(o.i))repere(G,"flag",x,y-1);
    else if(o.i===goal)repere(G,"arrow",x,y-3+Math.sin(t/220)*2)}}
// une grande image de carte : on n'en dessine que la partie visible
function pan(s,cx,cy){const x=Math.max(0,cx),y=Math.max(0,cy),w=Math.min(s.width,cx+VW)-x,h=Math.min(s.height,cy+VH)-y;if(w<=0||h<=0)return;const k=s.iw/s.width;G.imageSmoothingEnabled=true;G.drawImage(s.im,x*k,y*k,w*k,h*k,x-cx,y-cy,w,h)}
function drawMap(t){G.fillStyle=map.bg;G.fillRect(0,0,VW,VH);const cx=Math.round(cam.x*ECH)/ECH,cy=Math.round(cam.y*ECH)/ECH,ow=map.kind==="ow",hd=ow&&img("carte-sol")&&img("carte-haut");
  if(!ow&&!map.hd&&donjonPret())map.hd=cuireDonjon(map);
  if(hd)pan(img("carte-sol"),cx,cy);else if(map.hd)pan(map.hd,cx,cy);else D(G,map.ground,-Math.round(cx),-Math.round(cy));
  if(ow){for(const[wx,wy,sw]of map.water){const X=wx*T-cx,Y=wy*T-cy;if(X<-T||Y<-T||X>VW||Y>VH)continue;
      if(!hd){G.fillStyle=sw?"rgba(140,220,190,.5)":"rgba(206,234,255,.75)";for(let k=0;k<2;k++){const ph=(t/900+hsh(wx,wy,k+600)*8)%2;if(ph<1)G.fillRect(X+2+((hsh(wx,wy,k+610)*8+ph*4)|0),Y+6+((hsh(wx,wy,k+620)*8)|0),3,1)}continue}
      for(let k=0;k<2;k++){const ph=(t/1500+hsh(wx,wy,k+600)*8)%2.4;if(ph>1)continue;const a=Math.sin(ph*Math.PI),lx=X+4+hsh(wx,wy,k+610)*8+ph*2.4,ly=Y+3+hsh(wx,wy,k+620)*10,l=1.4+a*2;G.strokeStyle=(sw?"rgba(190,240,190,":"rgba(236,250,255,")+(a*(sw?.35:.7)).toFixed(2)+")";G.lineWidth=.55;G.lineCap="round";G.beginPath();G.moveTo(lx-l,ly);G.quadraticCurveTo(lx,ly-.9,lx+l,ly);G.stroke()}}}
  else if(!map.hd){const f=Math.floor(t/110);for(const d of map.deco)if(d.k==="torch")flame(G,d.x*T+8-cx,d.y*T+5-cy,RM?0:(f+d.x)%3)}
  else if(!RM){G.save();G.globalCompositeOperation="lighter";for(const d of map.deco)if(d.k==="torch"){const x=d.x*T+8-cx,y=d.y*T-1-cy;if(x<-20||y<-20||x>VW+20||y>VH+20)continue;const r=9+Math.sin(t/80+d.x*3)*1.1+Math.sin(t/37+d.y)*.6,q=G.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,"rgba(255,190,90,.6)");q.addColorStop(.4,"rgba(255,130,50,.25)");q.addColorStop(1,"rgba(255,110,40,0)");G.fillStyle=q;G.fillRect(x-r,y-r,r*2,r*2)}G.restore()}
  const list=[{h:1,y:hero.py+.5}];for(const a of map.actors){const X=a.x*T-cx,Y=a.y*T-cy;if(X>-48&&Y>-48&&X<VW+48&&Y<VH+64)list.push({a,y:a.y*T})}list.sort((p,q)=>p.y-q.y);
  for(const it of list){if(it.h)drawHero(cx,cy);else drawActor(it.a,cx,cy,t)}
  if(hd)pan(img("carte-haut"),cx,cy);else if(map.over)D(G,map.over,-Math.round(cx),-Math.round(cy));if(ow)drawMarks(cx,cy,t,hd);
  poussieres(cx,cy,t)}
// étincelles, poussières de lumière et fumée
function poussieres(cx,cy,t){for(const p of parts){if(p.bl&&Math.sin(t/220+p.x)<-.3)continue;const a=Math.min(1,p.l/p.m*2.2),x=p.x-cx,y=p.y-cy,r=(p.sz||1)*(p.fum?1.6+2.4*(1-p.l/p.m):.62);G.fillStyle=p.c;
    if(!p.fum){G.globalAlpha=a*.22;G.beginPath();G.arc(x,y,r*2.6,0,7);G.fill()}G.globalAlpha=p.fum?a*.34:a;G.beginPath();G.arc(x,y,r,0,7);G.fill()}G.globalAlpha=1}
function lights(t){const g=L;g.globalCompositeOperation="source-over";g.clearRect(0,0,VW,VH);const cx=cam.x,cy=cam.y;
  const glow=(x,y,r,c,a)=>{const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,"rgba("+c+","+a+")");gr.addColorStop(1,"rgba("+c+",0)");g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)};
  if(map.kind==="dj"){g.fillStyle=map.hd?map.th.dark.replace(/[\d.]+\)$/,map.i===2?".46)":".54)"):map.th.dark;g.fillRect(0,0,VW,VH);g.globalCompositeOperation="destination-out";
    const ls=[{x:hero.px+8,y:hero.py+6,r:64,k:1}];for(const l of map.lights)ls.push(l);for(const a of map.actors)if(a.kind==="mon")ls.push({x:a.x*T+8,y:a.y*T+4,r:a.boss?36:28,k:.8});
    for(const l of ls){const x=l.x-cx,y=l.y-cy;if(x<-80||y<-80||x>VW+80||y>VH+80)continue;const r=l.r*(l.f&&!RM?1+.05*Math.sin(t/90+l.x)+.04*Math.sin(t/37+l.y):1),gr=g.createRadialGradient(x,y,r*.2,x,y,r);gr.addColorStop(0,"rgba(0,0,0,"+(l.k||.95)+")");gr.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
    g.globalCompositeOperation="source-over";for(const l of ls)if(l.c){const x=l.x-cx,y=l.y-cy;if(x<-80||y<-80||x>VW+80||y>VH+80)continue;glow(x,y,l.r*.8,l.c,.2)}}
  else{const gr=g.createLinearGradient(0,0,VW*.4,VH);gr.addColorStop(0,"rgba(255,196,120,.12)");gr.addColorStop(.55,"rgba(255,130,120,.03)");gr.addColorStop(1,"rgba(60,34,130,.13)");g.fillStyle=gr;g.fillRect(0,0,VW,VH);
    if(!RM)for(let i=0;i<3;i++)glow(((t/70+i*260)%(map.w*T+300))-150-cx,60+i*170+Math.sin(t/4000+i)*20-cy,100,"24,14,60",.17);
    for(const l of map.lights){const x=l.x-cx,y=l.y-cy;if(x<-60||y<-60||x>VW+60||y>VH+60)continue;glow(x,y,l.r,l.c,.3+(RM?0:.05*Math.sin(t/300+l.x)))}
    const vg=g.createRadialGradient(VW/2,VH/2,Math.min(VW,VH)*.42,VW/2,VH/2,Math.max(VW,VH)*.72);vg.addColorStop(0,"rgba(24,8,44,0)");vg.addColorStop(1,"rgba(20,8,44,.36)");g.fillStyle=vg;g.fillRect(0,0,VW,VH)}}

/* ---------- combats ---------- */
function bwin(who,tag,txt,ch){$("win").hidden=false;$("wWho").textContent=who;const tg=$("wTag");tg.hidden=!tag;tg.textContent=tag||"";$("wTxt").textContent=typo(txt);const c=$("wCh");c.innerHTML="";(ch||[]).forEach(([l,f,y,dis])=>{const b=document.createElement("button");b.textContent=l;if(y)b.className="y";if(dis)b.disabled=true;b.onclick=()=>{SFX.blip();f&&f()};c.appendChild(b)})}
function fight(st,actor){if(B||mode!=="map")return;route=null;held=null;SFX.enc();music(st.type==="b"?"boss":"combat");mode="fade";uiVis();const f=$("flash");f.style.transition="none";f.style.background="#fff";let k=0;
  const fl=()=>{f.style.opacity=k%2?0:.9;if(++k<(RM?1:5))setTimeout(fl,70);else{f.style.transition="opacity .2s";f.style.background="#000";f.style.opacity=1;setTimeout(()=>{startBattle(st,actor);f.style.opacity=0},240)}};fl()}
function startBattle(st,actor){const boss=st.type==="b",lack=st.need&&S.refus<st.need;mode="battle";$("hud").hidden=true;$("pad").hidden=true;
  bwin(st.nom,boss?"Gardien du donjon":st.type==="e"?"Énigme":"Monstre",st.txt+(lack?"\nIl te faut "+st.need+" refus encaissés. Tu en as "+S.refus+".":""),[[(st.type==="e"?"Résoudre":"Attaquer")+" : je l'ai fait",attack,1,lack],["Fuir : pas encore",flee]]);
  const wt=($("win").getBoundingClientRect().top-app.getBoundingClientRect().top)/Z,fy=Math.round(Math.max(VH*.34,Math.min(VH*.7,wt-20)));
  const um=Math.max(1,Math.min(boss?2.5:2,Math.floor(Math.min(fy*.6,VW*(boss?.58:.5))/48*4)/4)),uh=Math.max(.75,Math.min(1.5,Math.round(um*.62*4)/4));
  const nm=imgMon(st);[nm,"heros","heros-attaque","fond-"+S.map].forEach(imgLoad);
  let im=img(nm),i0=img("heros"),i1=img("heros-attaque");const beau=!!(im&&i0&&i1);let ech=1;
  // les images gardent leurs proportions entre elles ; sur un petit écran, tout rapetisse ensemble, et sur un grand, tout grandit
  if(beau){ech=Math.min((fy-(boss?30:24))/Math.max(im.height,i0.height),(VW-4)/(im.width+i0.width-16),1.35);}
  B={st,actor,ph:"in",t0:now,fy,th:S.map,beau,ech,vol:beau&&(VOLE[nm]||st.spr==="enigme")?1:0,mon:beau?im:monSprite(st.spr,um,st.pal),h0:beau?i0:heroBattle(uh,false),h1:beau?i1:heroBattle(uh,true),bg:null,mask:null,white:null,dmg:0};uiVis()}
function attack(){if(!B||(B.ph!=="idle"&&B.ph!=="in"))return;B.ph="atk";B.t0=now;bwin(B.st.nom,null,"Thomas passe à l'action !",[])}
function flee(){if(!B||(B.ph!=="idle"&&B.ph!=="in"))return;B.ph="flee";B.t0=now;SFX.flee();$("win").hidden=true;setTimeout(()=>endBattle(),RM?60:420)}
function victory(){const b=B,st=b.st;b.ph="won";S.done[st.id]=true;const xp=XPV[st.type],up=gain(xp,(st.type==="b"?"Gardien vaincu : ":st.type==="e"?"Énigme résolue : ":"Monstre vaincu : ")+st.nom+" · "+st.txt);music(null);SFX.win();
  let t="Victoire ! Tu gagnes "+xp+" XP.";if(up)t+="\nNiveau "+up+" : "+titreDe(up)+" !";const left=steps(b.th).slice(0,-1).filter(s=>!S.done[s.id]).length;
  t+=st.type==="b"?"\nLe coffre du donjon est déverrouillé.":!left?"\nLe sceau se brise : le gardien du donjon t'attend.":"\nEncore "+left+" épreuve"+(left>1?"s":"")+" avant le gardien.";
  bwin(st.nom,st.type==="e"?"Résolue":"Vaincu",t,[["Continuer",()=>endBattle(),1]]);if(up)setTimeout(()=>SFX.lvl(),900)}
function endBattle(){if(!B||B.out)return;B.out=1;fade(()=>{B=null;$("win").hidden=true;mode="map";refreshDungeon();music("donjon")})}
function drawBattle(t){const b=B,e=t-b.t0,q=b.ech||1;if(!b.bg)b.bg=fondCombat(b.th,VW,VH,b.fy);D(G,b.bg,0,0,VW,VH);const fy=b.fy-(b.beau?11:0);
  const mw=b.mon.width*q,mh=b.mon.height*q,hw=b.h0.width*q,hh=b.h0.height*q,aw=b.h1.width*q;let mx=Math.max(mw/2+2,VW*.3)-mw/2,my=fy+8-mh-(b.vol?7:0),hx=VW*.8-hw/2,hy=fy+10-hh,hs=b.h0,show=1,sl=0;
  if(b.beau&&mx+mw+3>hx)hx=Math.min(VW-hw-2,mx+mw+3);   // écran étroit : le héros se range contre le bord
  if(b.ph==="in"){const k=Math.min(1,e/(RM?1:450)),u=1-(1-k)*(1-k);mx-=(1-u)*VW*.6;hx+=(1-u)*VW*.5;if(k>=1){b.ph="idle";b.t0=t}}
  else if(b.ph==="idle"){if(!RM){my+=b.vol?Math.sin(t/420)*3:0;hy+=0}}
  else if(b.ph==="atk"){const dash=b.beau?Math.max(14,Math.min(VW*.3,hx+hw-aw-mx-mw*.35)):Math.round(VW*.24);
    if(e<220)hx-=dash*e/220*(e/220);
    else if(e<440){hx-=dash;hs=b.h1;sl=(e-220)/220;if(!b.hit){b.hit=1;SFX.hit();cv.classList.remove("shake");void cv.offsetWidth;cv.classList.add("shake");b.dmg=b.st.type==="b"?9999:1200+((Math.random()*7800)|0);if(!RM){const f=$("flash");f.style.transition="none";f.style.background="#fff";f.style.opacity=.7;setTimeout(()=>{f.style.transition="opacity .25s";f.style.opacity=0},50)}burst(cam.x+mx+mw/2,cam.y+my+mh/2,"#fff2a8",22)}}
    else if(e<900)hx-=dash*(1-(e-440)/460);
    if(e>=260&&e<900&&!RM)mx+=Math.sin(e/22)*3*(1-(e-260)/640);
    if(e>=900){if(!b.mask)b.mask=mkHD(mw,mh,g=>D(g,b.mon,0,0,mw,mh));const g2=b.mask.im.getContext("2d");g2.globalCompositeOperation="destination-out";for(let i=0;i<mw*mh*.022;i++){g2.beginPath();g2.arc(Math.random()*mw,Math.random()*mh,.5+Math.random()*1.3,0,7);g2.fill()}
      if(!RM&&e<1500&&Math.random()<.5)parts.push({x:cam.x+mx+Math.random()*mw,y:cam.y+my+Math.random()*mh,vx:(Math.random()-.5)*.3,vy:-.35-Math.random()*.4,l:700,m:700,c:Math.random()<.5?"#ffe9a0":"#c9a8ff"});
      my-=(e-900)/140;if(e>=1700){show=0;if(!b.won){b.won=1;victory()}}}}
  else if(b.ph==="flee")hx+=e/400*VW*.5;
  else if(b.ph==="won")show=0;
  ombre(G,hx+hw/2,fy+9,hw*.52,.6);
  // respiration : le corps se soulève un peu, les pieds restent au sol
  const souffle=(b.ph==="idle"||b.ph==="in")&&!RM,rm=souffle&&!b.vol?1+Math.sin(t/430)*.012:1,rh=souffle&&hs===b.h0?1+Math.sin(t/470+1)*.014:1;
  if(show){if(!b.mask)ombre(G,mx+mw/2,fy+7,mw*(b.vol?.36:.5),b.vol?.4:.6);
    if(b.mask)D(G,b.mask,mx,my);else if(b.ph==="atk"&&e>=220&&e<330){if(!b.white)b.white=mkHD(mw,mh,g=>{D(g,b.mon,0,0,mw,mh);g.globalCompositeOperation="source-atop";g.fillStyle="#fff";g.fillRect(0,0,mw,mh)});D(G,b.white,mx,my)}else D(G,b.mon,mx,my+mh*(1-rm),mw,mh*rm)}
  D(G,hs,hx+hw-hs.width*q,hy+hh-hs.height*q*rh,hs.width*q,hs.height*q*rh);   // la pose d'attaque, plus large, garde les pieds et le dos au même endroit
  // le coup d'épée : un croissant de lumière qui traverse le monstre
  if(sl>0&&sl<1){const x0=mx+mw*.95,y0=my+mh*.02,x1=mx+mw*.1,y1=my+mh*.95,k=Math.min(1,sl*2.2),ex=x0+(x1-x0)*k,ey=y0+(y1-y0)*k,mxx=(x0+ex)/2+mw*.2*k,myy=(y0+ey)/2+mh*.12*k,ep=mw*.13*Math.sin(Math.PI*Math.min(1,sl*1.05));
    G.save();G.globalCompositeOperation="lighter";G.shadowColor="#ffd24a";G.shadowBlur=10*ECH/2;G.fillStyle="rgba(255,250,225,"+(1-sl*.55).toFixed(2)+")";G.beginPath();G.moveTo(x0,y0);G.quadraticCurveTo(mxx+ep,myy+ep,ex,ey);G.quadraticCurveTo(mxx-ep*.35,myy-ep*.35,x0,y0);G.fill();G.restore()}
  if(b.ph==="atk"&&b.dmg&&e>=260&&e<1500){const k=(e-260)/1240;G.globalAlpha=k>.8?(1-k)*5:1;grandNombre(G,String(b.dmg),mx+mw/2,Math.max(16,my+mh*.12-Math.sin(Math.min(1,k*2.4)*Math.PI)*12-k*10),b.st.type==="b"?"#ffe14a":"#ffffff");G.globalAlpha=1}
  poussieres(cam.x,cam.y,t)}

/* ---------- carnet de quêtes et sage ---------- */
let SM="map",introDue=false;
function openSheet(kind){if(mode!=="map"&&mode!=="sheet")return;if(mode!=="sheet")SM=mode;mode="sheet";held=null;route=null;$("sheet").hidden=false;$("shT").textContent=kind==="sage"?"Le sage du Val":"Carnet de quêtes";if(kind==="sage")sageSheet();else quests();music(kind==="sage"?"titre":zik());uiVis()}
function openSage(){openSheet("sage");pull()}
const zik=()=>S.map<0?"monde":"donjon";
$("shX").onclick=()=>{SFX.blip();$("sheet").hidden=true;mode=SM;music(zik());uiVis()};
$("bQ").onclick=()=>{audioInit();SFX.blip();openSheet("q")};
$("bS").onclick=()=>{audioInit();SFX.blip();openSage()};
$("bM").onclick=()=>{audioInit();AU.on=!AU.on;try{localStorage.setItem("qb_son",AU.on?"1":"0")}catch(e){}if(AU.master)AU.master.gain.value=AU.on?.5:0;if(AU.ctx){if(AU.on)music(AU.cur,true);else musStop(.1)}ui();toast(AU.on?"Son activé":"Son coupé")};
function quests(){const nd=[0,1,2,3].filter(djDone).length;
  let h=`<p class="chapt"><b>Chapitre 1 : L'entreprise sur les rails</b>Premier client payant hors famille avant le 15 mars 2027. ${joursRestants()} jours restants, ${nd} donjon${nd>1?"s":""} sur 4, ${S.refus} refus sur 20.</p>`;
  DJ.forEach((d,i)=>{h+=`<div class="dj${unlocked(i)?"":" lock"}"><h3>${esc(d.nom)}<span>${esc(d.duree)}</span></h3><ul class="st">${steps(i).map(s=>`<li class="${S.done[s.id]?"ok":""}"><b>${esc(s.nom)}${s.type==="b"?"<em>gardien</em>":""}</b>${esc(s.txt)}</li>`).join("")}</ul></div>`});
  h+=`<p class="sec">Journal d'aventure</p><ul class="jr">${S.journal.length?S.journal.slice(0,20).map(x=>`<li><span>${esc(x.d)}</span>${esc(x.t)}</li>`).join(""):"<li>Ton aventure commence.</li>"}</ul>`;$("shB").innerHTML=h;$("shB").scrollTop=0}
function etatTexte(){const d=new Date(),fa=Object.keys(S.done).filter(k=>S.done[k]);
  return"État de mon jeu La Quête du Bâtisseur, le "+String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0")+" : niveau "+lvlOf(S.xp)+", "+S.xp+" XP, "+S.refus+" refus encaissés. Étapes vaincues : "+(fa.length?fa.join(", "):"aucune")+". Coffres ouverts : "+(S.coffres.length?S.coffres.map(i=>"donjon "+(i+1)).join(", "):"aucun")+"."}
async function copyEtat(){const t=etatTexte(),ok=()=>toast("État copié : colle-le dans ta conversation Claude");
  try{await navigator.clipboard.writeText(t);ok()}catch(e){const ta=document.createElement("textarea");ta.value=t;ta.style.cssText="position:fixed;left:0;top:0;opacity:0";document.body.appendChild(ta);ta.select();try{document.execCommand("copy");ok()}catch(e2){toast("Copie impossible sur ce téléphone")}ta.remove()}}
function sageSheet(){const p=prochaine();$("shB").innerHTML=`<div class="chat"><div class="m a">${esc(S.msg||"Te voilà, bâtisseur. Ici, on ne gagne rien en préparant : chaque monstre tombe quand tu agis dans la vraie vie.")}</div>${p?`<div class="m a"><b>Ton action du jour : ${esc(p.nom)}</b>${esc(p.txt)}</div>`:""}</div><p class="chapt" style="margin-top:14px">Le sage vit dans ta conversation Claude. Raconte-lui là-bas ce que tu as fait : il met ton jeu à jour en une minute environ.</p><div class="acts"><button id="bCopy" class="y">Copier mon état</button><a href="https://claude.ai/" target="_blank" rel="noopener">Ouvrir Claude</a></div><p class="sec" style="margin-top:16px">Rappel du matin</p><div id="nf"></div>`;$("bCopy").onclick=()=>{SFX.blip();copyEtat()};nfUI();$("shB").scrollTop=0}

/* ---------- lien avec la conversation Claude : le fichier sage.json du dépôt (voir CLAUDE.md) ---------- */
const BUILD="__BUILD__";let sageTxt="",sageNew=null;
const normId=v=>{v=String(v);return/^d\ds\d+$/.test(v)||v[0]==="c"?v:"c"+v};
async function pull(){
  try{const r=await fetch("sage.json?t="+Date.now(),{cache:"no-store"});if(r.ok){const tx=await r.text();if(tx!==sageTxt){sageTxt=tx;sageNew=JSON.parse(tx)}}}catch(e){}
  try{const r=await fetch("version.json?t="+Date.now(),{cache:"no-store"});if(r.ok){const v=(await r.json()).build;if(v&&v!==BUILD){
      if(mode==="title"){let ok=false;try{if(sessionStorage.getItem("qb_v")!==v){sessionStorage.setItem("qb_v",v);ok=true}}catch(e){}if(ok)location.reload()}
      else if(!pull.told){pull.told=1;toast("Nouvelle version du jeu : ferme puis rouvre l'appli")}}}}catch(e){}}
function applySage(r){if(!r||typeof r!=="object")return;const news=[],l0=lvlOf(S.xp);
  S.txt=r.textes&&typeof r.textes==="object"&&!Array.isArray(r.textes)?r.textes:{};
  const rm=(Array.isArray(r.monstres)?r.monstres:[]).filter(q=>q&&q.id!=null&&q.nom&&q.action).slice(0,40).map(q=>({id:normId(q.id),i:Math.min(4,Math.max(1,Math.round(+q.donjon)||1))-1,type:q.type==="enigme"?"e":"m",nom:String(q.nom).slice(0,48),txt:String(q.action).slice(0,240),spr:MON[q.allure]?String(q.allure):null})),ids=new Set(rm.map(q=>q.id));
  for(const q of rm){let ex=null;for(let i=0;i<4;i++)ex=ex||S.extra[i].find(e=>e.id===q.id);
    if(ex){ex.nom=q.nom;ex.txt=q.txt;ex.type=q.type;ex.spr=q.spr}
    else if(!S.done[q.id]){let i=q.i;while(i<3&&S.coffres.includes(i))i++;S.extra[i].push({id:q.id,type:q.type,nom:q.nom,txt:q.txt,spr:q.spr,c:1});news.push("Nouvelle épreuve dans "+DJ[i].nom+" : "+q.nom+".")}}
  const all=[];for(let i=0;i<4;i++)for(const s of steps(i))all.push(s);
  for(const raw of Array.isArray(r.faits)?r.faits:[]){const id=normId(raw),s=all.find(q=>q.id===id);if(s&&!S.done[id]){S.done[id]=true;const g=XPV[s.type],lab=s.type==="b"?"Gardien vaincu : ":s.type==="e"?"Énigme résolue : ":"Monstre vaincu : ";gain(g,lab+s.nom+" · "+s.txt);news.push(lab+s.nom+" (+"+g+" XP).")}}
  for(let i=0;i<4;i++)S.extra[i]=S.extra[i].filter(e=>!e.c||S.done[e.id]||ids.has(e.id));
  const rf=Math.floor(+r.refus||0);if(rf>S.refus){const d=rf-S.refus;S.refus=rf;gain(25*d,"Refus encaissés : "+rf+" au total");news.push(d+" refus encaissé"+(d>1?"s":"")+" de plus (+"+25*d+" XP).")}
  let msg=null;if(r.message&&r.message.texte&&String(r.message.id)!==String(S.msgId||"")){S.msgId=String(r.message.id);S.msg=String(r.message.texte).slice(0,600);msg=S.msg}
  save();ui();if(S.map>=0)refreshDungeon();const up=lvlOf(S.xp)>l0?lvlOf(S.xp):0,pages=[];
  if(msg)pages.push({who:"Le sage du Val",txt:msg});
  if(news.length)pages.push({who:"Ton aventure avance",txt:news.join("\n")+(up?"\nNiveau "+up+" : "+titreDe(up)+" !":"")});
  if(pages.length){if(news.length){SFX.win();burst(hero.px+8,hero.py+2,"#ffe14a",22)}else SFX.blip();say(pages)}}
setInterval(()=>{if(!document.hidden)pull()},45000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)pull()});

/* ---------- rappel du matin : une notification par jour sur le téléphone (voir CLAUDE.md) ---------- */
// Un site sans serveur ne peut pas envoyer de notification tout seul : l'envoi passe par un petit service à part, qui ne
// reçoit que l'adresse de notification de ce téléphone. Le texte du rappel est écrit par le téléphone lui-même
// (source/sw.js), à partir de la partie que notifSync() range dans la réserve "qb-notif".
const NF={url:"https://collab-topaz.vercel.app/api/jeu",cle:"BMfZpR9dFYqycY7s9h9AYbnoHURjkDz2kEErOSGMOyhkme4pPBs4yO65V7L7LSYJiQIj8-CdDR7uu-Rfz9mRkR8",etat:"",occupe:false,saisi:""};
let NP={on:false,code:"",vu:0},rappelDu=false;
try{const j=JSON.parse(localStorage.getItem("qb_notif")||"null");if(j&&typeof j==="object")NP={on:j.on===true,code:String(j.code||"").slice(0,20),vu:+j.vu||0}}catch(e){}
const nfGarder=()=>{try{localStorage.setItem("qb_notif",JSON.stringify(NP))}catch(e){}};
// l'épreuve du jour : la première qui reste dans le donjon en cours ; le gardien en dernier ; un troll des refus seulement s'il ne reste que lui
function prochaine(){for(let i=0;i<4;i++){const r=steps(i).filter(s=>!S.done[s.id]);if(!r.length)continue;const o=r.filter(s=>s.type!=="b");return o.length?(o.find(s=>!(s.need>S.refus))||o[0]):r[0]}return null}
function notifSync(){try{if(!("caches"in window))return;const file=[],tot=[];
  for(let i=0;i<4;i++){const st=steps(i);tot.push(st.length);for(const s of st)if(!S.done[s.id])file.push({id:s.id,d:i,nom:s.nom,txt:s.txt,b:s.type==="b"?1:0,need:s.need||0})}
  caches.open("qb-notif").then(c=>c.put("etat.json",new Response(JSON.stringify({v:1,t:Date.now(),refus:S.refus,fin:FIN.getTime(),dj:DJ.map(d=>d.nom),tot,file}),{headers:{"content-type":"application/json"}}))).catch(()=>{})}catch(e){}}
const nfPossible=()=>"serviceWorker"in navigator&&"PushManager"in window&&"Notification"in window;
const estIphone=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
const estInstallee=()=>{try{return navigator.standalone===true||matchMedia("(display-mode:standalone)").matches||matchMedia("(display-mode:fullscreen)").matches}catch(e){return false}};
const octets=s=>{const b=atob((s+"===".slice((s.length+3)%4)).replace(/-/g,"+").replace(/_/g,"/")),o=new Uint8Array(b.length);for(let i=0;i<b.length;i++)o[i]=b.charCodeAt(i);return o};
const nfDelai=(p,ms)=>Promise.race([p,new Promise((_,non)=>setTimeout(()=>non(new Error("délai dépassé")),ms))]);
// un envoi de texte simple : le navigateur n'a pas de permission préalable à demander au service
const nfAppel=(quoi,corps)=>fetch(NF.url+"?"+quoi+"=1",{method:"POST",cache:"no-store",body:JSON.stringify(corps)}).then(r=>r.json().catch(()=>null).then(j=>({statut:r.status,j})));
const nfAbonnement=()=>nfPossible()?nfDelai(navigator.serviceWorker.ready,15000).then(reg=>reg.pushManager.getSubscription()):Promise.resolve(null);
const NF_QUOI="Chaque matin, entre 8\u00a0h et 9\u00a0h, une notification te dit où tu en es et ton action du jour.";
const NF_AIDE={
  installer:"Sur iPhone, les notifications ne marchent que depuis l'icône du jeu sur l'écran d'accueil. Dans Safari : touche le bouton Partager, puis \"Sur l'écran d'accueil\". Ouvre ensuite le jeu depuis cette icône et reviens ici.",
  impossible:"Ce téléphone ou ce navigateur ne sait pas recevoir les notifications du jeu. Sur iPhone, il faut iOS 16.4 ou plus. Sur Android, ouvre le jeu avec Chrome.",
  refuse:"Les notifications sont bloquées pour le jeu sur ce téléphone. Sur Android : appuie longuement sur l'icône du jeu, puis \"Infos sur l'appli\", \"Notifications\", et autorise-les. Sur iPhone : Réglages, Notifications, Bâtisseur, puis \"Autoriser les notifications\". Reviens ensuite ici et touche à nouveau le bouton.",
  attente:"Tu n'as pas encore donné l'autorisation. Touche à nouveau le bouton, puis choisis \"Autoriser\".",
  code:NF_QUOI+" Pour l'activer, entre le code du jeu donné dans ta conversation Claude. C'est une seule fois par téléphone.",
  mauvais:"Ce code n'est pas le bon. Il fait 8 caractères, par exemple ABCD-2345 : regarde dans ta conversation Claude.",
  pasPret:"Le rappel n'est pas encore branché. Dis-le dans ta conversation Claude.",
  erreur:"L'activation n'a pas abouti. Vérifie ta connexion et réessaie."};
function nfUI(){const b=$("nf");if(!b)return;
  if(NP.on){b.innerHTML=`<p class="chapt">Activé sur ce téléphone. ${NF_QUOI}</p><div class="acts"><button id="nfT">Essayer</button><button id="nfX">Arrêter</button></div>`;
    $("nfT").onclick=()=>{SFX.blip();nfEssai()};$("nfX").onclick=()=>{SFX.blip();nfArreter()};return}
  const et=NF.etat||(nfPossible()&&!NP.code?"code":""),champ=et==="code"||et==="mauvais";
  b.innerHTML=`<p class="chapt">${esc(NF_AIDE[et]||NF_QUOI)}</p>${champ?`<input id="nfCode" class="code" type="text" value="${esc(NF.saisi)}" maxlength="12" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Ton code ici" aria-label="Code du jeu">`:""}<div class="acts"><button id="nfA" class="y"${NF.occupe?" disabled":""}>${NF.occupe?"Activation en cours":"Activer le rappel du matin"}</button></div>`;
  $("nfA").onclick=()=>{SFX.blip();nfActiver()}}
function nfActiver(){if(NF.occupe)return;const ch=$("nfCode");if(ch)NF.saisi=ch.value;
  if(!nfPossible()){NF.etat=estIphone()&&!estInstallee()?"installer":"impossible";return nfUI()}
  const code=String(NF.saisi||NP.code||"").trim();
  if(!code){NF.etat="code";return nfUI()}
  if(Notification.permission==="denied"){NF.etat="refuse";return nfUI()}
  NF.occupe=true;nfUI();const fin=et=>{NF.occupe=false;NF.etat=et;nfUI()};
  // la demande d'autorisation doit partir tout de suite après le geste, sinon l'iPhone la refuse
  Promise.resolve(Notification.requestPermission()).then(rep=>{
    if(rep!=="granted"){fin(rep==="denied"?"refuse":"attente");return null}
    return nfDelai(navigator.serviceWorker.ready,15000).then(reg=>reg.pushManager.getSubscription().then(a=>{
        const neuf=()=>reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:octets(NF.cle)});
        // un ancien abonnement fait avec une autre clé ne marcherait plus : on le refait
        return a||neuf().catch(()=>reg.pushManager.getSubscription().then(x=>x?x.unsubscribe():null).then(neuf))}))
      .then(ab=>nfAppel("abonner",{code,abonnement:ab.toJSON()}).then(({statut,j})=>{
        if(j&&j.ok){NP={on:true,code,vu:Date.now()};nfGarder();NF.saisi="";notifSync();fin("");nfEssai(ab,"Rappel du matin activé : une notification d'essai arrive")}
        else fin(j&&j.raison==="code"?"mauvais":(j&&j.raison==="pas-pret")||statut===404?"pasPret":"erreur")}))
  }).catch(()=>fin(typeof Notification!=="undefined"&&Notification.permission==="denied"?"refuse":"erreur"))}
function nfEssai(ab,dit){(ab?Promise.resolve(ab):nfAbonnement()).then(a=>a?nfAppel("essai",{code:NP.code,endpoint:a.endpoint}):null)
  .then(x=>toast(x&&x.j&&x.j.ok?dit||"Notification envoyée : elle arrive dans quelques secondes":dit?"Rappel du matin activé":"L'essai n'est pas parti : arrête puis réactive le rappel"))
  .catch(()=>toast(dit?"Rappel du matin activé":"L'essai n'est pas parti : vérifie ta connexion"))}
function nfArreter(){nfAbonnement().then(ab=>{if(!ab)return null;const e=ab.endpoint;return ab.unsubscribe().catch(()=>{}).then(()=>nfAppel("desabonner",{endpoint:e}).catch(()=>{}))}).catch(()=>{})
  .then(()=>{NP.on=false;nfGarder();NF.etat="";nfUI();toast("Rappel du matin arrêté sur ce téléphone")})}
// au lancement, une fois par jour : si ce téléphone était abonné, on vérifie que c'est toujours vrai et on le redit au service
function nfReprise(){if(!NP.on||!nfPossible()||Date.now()-(NP.vu||0)<864e5)return;
  nfAbonnement().then(ab=>{if(!ab||Notification.permission!=="granted"){NP.on=false;nfGarder();return}
    NP.vu=Date.now();nfGarder();nfAppel("abonner",{code:NP.code,abonnement:ab.toJSON()}).catch(()=>{})}).catch(()=>{})}
// le jeu ouvert en touchant le rappel : le sage redit l'action du jour
try{if(/[?&]rappel=1/.test(location.search)){rappelDu=true;history.replaceState(null,"",location.pathname)}}catch(e){}
if("serviceWorker"in navigator)navigator.serviceWorker.addEventListener("message",e=>{if(e.data&&e.data.qb==="rappel")rappelDu=true});

/* ---------- commandes ---------- */
document.querySelectorAll(".dp button").forEach(b=>{const[dx,dy]=b.dataset.d.split(",").map(Number);
  b.addEventListener("pointerdown",e=>{e.preventDefault();audioInit();held=[dx,dy];route=null;b.classList.add("on")});
  ["pointerup","pointerleave","pointercancel"].forEach(t=>b.addEventListener(t,()=>{if(held&&held[0]===dx&&held[1]===dy)held=null;b.classList.remove("on")}))});
const KEYS={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],z:[0,-1],s:[0,1],q:[-1,0],d:[1,0],w:[0,-1],a:[-1,0]};
addEventListener("keydown",e=>{if(e.target.tagName==="TEXTAREA"||e.target.tagName==="INPUT")return;const k=KEYS[e.key];if(k){e.preventDefault();held=k;route=null}
  else if(e.key==="Enter"||e.key===" "){const b=!$("win").hidden&&$("wCh").querySelector("button:not(:disabled)");if(b){e.preventDefault();b.click()}else if(mode==="dlg"&&DP){e.preventDefault();DP.skip()}}});
addEventListener("keyup",e=>{const k=KEYS[e.key];if(k&&held&&held[0]===k[0]&&held[1]===k[1])held=null});
cv.addEventListener("pointerdown",e=>{if(mode!=="map")return;audioInit();const r=cv.getBoundingClientRect();goTo(Math.floor(((e.clientX-r.left)/Z+cam.x)/T),Math.floor(((e.clientY-r.top)/Z+cam.y)/T))});
$("bRefus").onclick=()=>{if(mode!=="map")return;audioInit();SFX.blip();say([{who:"Refus encaissé",txt:"Tu viens d'encaisser un vrai \"non\" ? Chaque refus est une victoire : le suivant sera plus facile.",ch:[["Oui, je l'ai encaissé",()=>{S.refus++;SFX.ref();burst(hero.px+8,hero.py+2,"#ffe14a",20);const up=gain(25,"Refus encaissé n°"+S.refus);toast("Refus n°"+S.refus+" · +25 XP"+(up?" · Niveau "+up+" !":""));if(up)setTimeout(()=>SFX.lvl(),400)},1],["Pas encore"]]}])};
function intro(){if(mode!=="map")return;say([{who:"Le sage du Val",txt:"Te voilà, bâtisseur. Quatre donjons te séparent de ton premier client. Chaque monstre est une action à faire dans la vraie vie : il ne tombe que si tu l'as vraiment faite."},{who:"Le sage du Val",txt:"Commence par la Grotte du Premier Pas, au sud-ouest du village : suis la flèche dorée. Touche la carte ou utilise la croix pour marcher. Et viens me parler quand tu veux."}])}
$("bStart").onclick=()=>{if(started)return;if(!AU.ctx)AU.want=zik();audioInit();SFX.blip();started=true;fade(()=>{$("title").hidden=true;mode="map";loadMap();ui();banner(S.map<0?"Le Val d'Aix":DJ[S.map].nom,"Chapitre 1 : L'entreprise sur les rails");if(!S.intro){introDue=true;setTimeout(()=>{introDue=false;S.intro=1;saveLocal();intro()},900)}pull()})};

$("title").addEventListener("pointerdown",e=>{if(!started&&e.target.id!=="bStart")audioInit()});

/* ---------- écran-titre : img/titre.webp, avec des étoiles et un lac qui scintillent ---------- */
function ecranTitre(t){const s=img("titre");if(!s){G.imageSmoothingEnabled=false;return drawTitle(G,VW,VH,t)}
  if(!ecranTitre.t0)ecranTitre.t0=t;const k=Math.max(VW/s.width,VH/s.height),w=s.width*k,h=s.height*k,x0=(VW-w)*(w>VW+2?.5-.5*Math.cos(Math.max(0,t-ecranTitre.t0-1500)/11000):.5),y0=(VH-h)*.5;   // la vue glisse lentement du héros vers le château, puis revient
  D(G,s,x0,y0,w,h);
  G.save();G.globalCompositeOperation="lighter";
  for(let i=0;i<26;i++){const a=Math.sin(t/620+i*1.9);if(a<0)continue;const x=x0+hsh(i,1,9)*w,y=y0+hsh(i,2,9)*h*.2,r=.5+hsh(i,3,9)*.9;G.fillStyle="rgba(255,244,214,"+(a*.8).toFixed(2)+")";G.beginPath();G.arc(x,y,r,0,7);G.fill();if(r>1.1){G.fillRect(x-r*2.4,y-.16,r*4.8,.32);G.fillRect(x-.16,y-r*2.4,.32,r*4.8)}}
  for(let i=0;i<14;i++){const u=(t/5200+hsh(i,6,17))%1,x=VW*hsh(i,7,17)+Math.sin(t/900+i*2.1)*8,y=VH*(1-.55*u);G.fillStyle="rgba(255,220,130,"+(Math.sin(u*Math.PI)*.8).toFixed(2)+")";G.beginPath();G.arc(x,y,.8,0,7);G.fill()}
  G.restore();const q=G.createLinearGradient(0,0,0,VH);q.addColorStop(0,"rgba(14,8,40,.55)");q.addColorStop(.3,"rgba(14,8,40,.05)");q.addColorStop(.66,"rgba(14,8,40,0)");q.addColorStop(1,"rgba(10,6,28,.88)");G.fillStyle=q;G.fillRect(0,0,VW,VH)}

/* ---------- boucle ---------- */
function frame(t){now=t;const dt=Math.min(60,t-(frame.l||t));frame.l=t;
  try{update(dt);if(mode==="title"||!map){ecranTitre(RM?0:t);L.clearRect(0,0,VW,VH)}else if(B){drawBattle(t);L.clearRect(0,0,VW,VH)}else{drawMap(t);lights(t)}}catch(e){if(!frame.err){frame.err=1;console.error(e)}}
  requestAnimationFrame(frame)}
resize();portrait();imgLoad("titre");ui();label();uiVis();requestAnimationFrame(frame);pull();notifSync();nfReprise();
setTimeout(()=>Object.keys(MEDIA).forEach(k=>{if(k.slice(0,4)==="img/")imgLoad(k.slice(4,-5))}),250);
if(location.protocol==="file:"||location.hostname==="localhost")window.__qb={get S(){return S},set S(v){S=fix(v)},enter:i=>{S.map=i;loadMap()},reload:()=>refreshDungeon(),fight:k=>{const a=map.actors.filter(a=>a.kind==="mon")[k];a&&fight(a.st,a)},hero,place,camUp,pull,etatTexte,monSprite,heroBattle,sEnt,sShop,sHut,sTree,sPine,sDead,sPeak,propSpr,chestSpr,HERO,SAGE,MON,get map(){return map},attack,steps,prochaine,notifSync,nfUI,NF,get NP(){return NP},get mode(){return mode},AU,MB,IMG,MEDIA,imgMon,music,get B(){return B}};
})();
