
/* ================= Données du jeu ================= */
const PATH="jeu/v2",FIN=new Date(2027,2,15),MV=3;
const TITRES=["Apprenti marchand","Colporteur","Négociant","Conteur de foire","Maître des process","Chasseur de refus","Seigneur des automates","Roi du monde"];
const XPV={e:20,m:30,b:100};
const DJ=[
  {nom:"La Grotte du Premier Pas",duree:"Semaines 1 et 2",fin:"La Grotte du Premier Pas est conquise.",ouv:"La Grotte du Premier Pas s'ouvre sur la carte.",s:[
    ["e","L'énigme de l'accroche","Écris ta phrase d'accroche et dis-la 3 fois à voix haute : \"J'ai automatisé tout l'administratif de mon magasin avec l'IA, je cherche deux ou trois entreprises du coin pour faire pareil.\"","enigme"],
    ["m","Le gobelin de la porte voisine","Pousse la porte de Camif Habitat et demande s'ils ont dix minutes cette semaine.","gobelin"],
    ["m","Le crapaud du fournisseur","Contacte Calipage pour proposer un échange de dix minutes.","crapaud"],
    ["e","L'énigme de la troisième porte","Trouve la troisième entreprise à démarcher : agence immobilière, artisan ou boutique de ta rue.","enigme",{glow:"#ff8ad0"}],
    ["m","Le loup des voisins","Contacte cette troisième entreprise.","loup"],
    ["b","Le Spectre du Jugement","Obtiens ton premier rendez-vous de dix minutes.","spectre"]]},
  {nom:"La Tour de la Vitrine",duree:"Semaines 3 et 4",fin:"La Tour de la Vitrine est conquise.",ouv:"La Tour de la Vitrine s'ouvre sur la carte.",s:[
    ["e","L'énigme des trois chiffres","Écris le cas de ton magasin, avant et après l'automatisation, avec 3 chiffres.","enigme",{glow:"#ffd24a"}],
    ["e","L'énigme du nom","Choisis le nom de ta marque (pas ton propre nom).","enigme",{glow:"#9dff8a"}],
    ["m","La gargouille de la page","Crée une page web simple qui présente ton offre.","gargouille"],
    ["m","Le corbeau de la caméra","Tourne une vidéo d'une minute sur ton cas.","corbeau"],
    ["b","Le Golem du Perfectionnisme","Montre ta page à 3 personnes, même imparfaite.","golem"]]},
  {nom:"Les Marais du Refus",duree:"Semaines 5 à 8",fin:"Les Marais du Refus sont conquis.",ouv:"Les Marais du Refus s'ouvrent sur la carte.",s:[
    ["m","Les sangsues du premier cercle","Contacte 5 nouvelles entreprises.","nuee"],
    ["m","Le troll des cinq refus","Arrive à 5 refus encaissés au total.","troll",{},5],
    ["m","La nuée du second cercle","Contacte 10 nouvelles entreprises de plus.","nuee",{c:"#7a4fc4",bat:1}],
    ["m","Le troll des dix refus","Arrive à 10 refus encaissés au total.","troll",{skin:"#8a6fb0"},10],
    ["m","Le roi des marais","Arrive à 20 refus encaissés au total.","crapaud",{crown:1,skin:"#4f9a6a"},20],
    ["b","L'Hydre du Doute","Fais 3 audits gratuits de trente minutes.","hydre"]]},
  {nom:"Le Château du Premier Trésor",duree:"Jusqu'au 15 mars",fin:"Le Château du Premier Trésor est conquis.",ouv:"Le Château du Premier Trésor s'ouvre sur la carte.",s:[
    ["e","L'énigme du prix","Prépare une proposition chiffrée pour ton meilleur prospect.","enigme",{glow:"#ffd24a"}],
    ["m","Le chevalier de la présentation","Présente-la de vive voix.","chevalier"],
    ["m","La sorcière des objections","Réponds à ses objections, sans baisser ton prix tout de suite.","sorciere"],
    ["b","Le Dragon de l'Hésitation","Signe ton premier client payant hors famille.","dragon"]]}];
const POOL=["gobelin","crapaud","loup","gargouille","corbeau","nuee","troll","sorciere"];
const def=()=>({xp:0,refus:0,done:{},extra:[[],[],[],[]],coffres:[],journal:[],chat:[],map:-1,x:13,y:29,mv:MV,rev:0,intro:0});
let S=def();
function steps(i){const ov=S.txt||{},d=DJ[i].s.map((s,k)=>{const id="d"+i+"s"+k,o=ov[id]||{};return{id,type:s[0],nom:o.nom?String(o.nom).slice(0,48):s[1],txt:o.action?String(o.action).slice(0,240):s[2],spr:s[3],pal:s[4]||{},need:s[5]||0}}),b=d.pop();
  const ex=(S.extra[i]||[]).map((e,k)=>({id:String(e.id),type:e.type==="e"?"e":"m",nom:String(e.nom||"Monstre"),txt:String(e.txt||""),spr:e.type==="e"?"enigme":e.spr&&MON[e.spr]?e.spr:POOL[(hsh(k,i,String(e.nom||"").length)*POOL.length)|0],pal:e.type==="e"?{glow:"#c9a8ff"}:{},need:0}));
  return[...d,...ex,b]}
const djDone=i=>steps(i).every(s=>S.done[s.id]);
const unlocked=i=>i===0||djDone(i-1);
const lvlOf=xp=>Math.floor(Math.sqrt(xp/60))+1,need=l=>60*(l-1)*(l-1);
const joursRestants=()=>Math.max(0,Math.ceil((FIN-new Date())/864e5));

/* ================= Carte du monde ================= */
const YO=3,OW0=[
"^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
"^^^PPPPPPPPP^^^^^^^^^^^^^^^^^^",
"^PPP......PPPP^^^rrrrrrrrr^^^^",
"^PP........PPP^^rrrrrrrrrrr^^^",
"^P.......f..PP^^rrrrrrrrrrr^^^",
"^P.f........PP^^rrrrrrrrrro^^^",
"^P...........P^^rorrrr=rrrr^^^",
"^P...........P^^^rrrrr=rrr^^^^",
"^P....=..T...PP^^^^^^^=^^^^^^^",
"^PP...=...f...PP^^^^^^=^^^^^^^",
"^P....=================....T^^",
"^P....=.......=....T...o...T^^",
"^P.T..=....~~~V~~~~........TT^",
"^P....=...~~~~V~~~~~...wwwwDT^",
"^PP...=...~~~~V~~~~~.wwwuuwwD^",
"^PPo..=...~~~~V~~~~~wwDwwuwww^",
"^P....=....~~~V~~~~..wwwwwwwD^",
"^P.f..=.....~~V~~~..wwwwwwwww^",
"^PP...=.......=......wwwwwwwD^",
"^PP...===================wwuD^",
"^P..T........=.......wwuuwwwD^",
"^P..........f=....T...wwwwuwD^",
"^T...........=.........wDwwTT^",
"^T...f.......=.......o......T^",
"^T......L....=....L.........T^",
"^T......===========....T....T^",
"^T.....============.........T^",
"^TT....=....f...f.....f.....T^",
"^TTrrrr=..T.........o.......T^",
"^Trrrrr=.........~~~~.......T^",
"^Trrrrr=..f.....~~~~~~...T..T^",
"^Trr====.........~~~~......TT^",
"^TTrrr.T...T......T...T..TTTT^",
"^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^"],MTN="^".repeat(30),OW=[...Array(YO).fill(MTN),...OW0,...Array(9).fill(MTN)],SPAWN=[13,26+YO];
// Textes de la Pierre du Cap, au milieu du village : le cap de la quête, à relire les jours de doute.
const PIERRE=["Gravé dans la pierre : ton cap.",
  "Cette quête est un essai. Tu lances une seconde entreprise à côté de ton magasin, qui continue de tourner.",
  "Premier but : qu'elle rapporte assez pour que quelqu'un te remplace au magasin une partie de la semaine. Alors, tu n'y es plus qu'à mi-temps.",
  "Ensuite, tu choisis. Si elle te plaît, tu fonces, et tu peux même quitter le magasin. Sinon, tu restes moitié magasin, moitié entreprise.",
  "Et si elle ne te plaît pas, ou si elle met trop longtemps à te payer, tu arrêtes. Rien ne t'engage : ton magasin est toujours là.",
  "Tu ne perds rien à essayer. Avance une porte à la fois."];
const sPierre=()=>memo("pierre",()=>{const p=Pix(14,22);p.r(1,18,12,4,"#5a5068").r(3,3,8,16,"#9a94a8").r(4,1,6,3,"#9a94a8").r(3,3,1,16,"#bdb8c8").r(10,3,1,16,"#6e6880")
  .r(5,6,4,1,"#ffd24a").r(5,9,4,1,"#4c4660").r(5,11,3,1,"#4c4660").r(5,13,4,1,"#4c4660").r(5,15,2,1,"#4c4660").r(6,1,2,1,"#ffe9a0").r(0,20,14,2,"#3a3048");return p.ol().cv()});
const OBJ=[{k:"shop",x:9,y:22,w:3,h:3,door:[10,24]},{k:"hut",x:15,y:22,w:3,h:3,door:[16,24]},{k:"dj",i:0,x:3,y:28,w:3,h:3,door:[4,30]},{k:"dj",i:1,x:5,y:6,w:3,h:2,door:[6,7]},{k:"dj",i:2,x:23,y:17,w:3,h:2,door:[24,18]},{k:"dj",i:3,x:20,y:3,w:5,h:3,door:[22,5]}].map(o=>Object.assign(o,{y:o.y+YO,door:[o.door[0],o.door[1]+YO]}));
const LP={shop:[[15,40,"255,214,140",22],[40,40,"255,214,140",22]],hut:[[36,40,"255,214,140",30]],d0:[[9,42,"95,224,230",24],[45,42,"95,224,230",24]],d1:[[27,48,"255,214,140",30]],d2:[[27,17,"180,255,154",34]],d3:[[43,32,"255,214,140",26],[14,42,"255,214,140",20],[72,42,"255,214,140",20]]};
const kindOf=c=>c==="="?"p":c==="V"?"b":c==="r"?"r":c==="~"?"a":c==="u"?"u":c==="w"||c==="D"?"w":c==="^"?"m":"g";
function buildWorld(){const H=OW.length,W=OW[0].length,m={kind:"ow",w:W,h:H,actors:[],lights:[],trig:{},bg:"#2a2140",water:[],ents:[],deco:[]};
  const ch=(x,y)=>(OW[y]&&OW[y][x])||"^",kd=(x,y)=>kindOf(ch(x,y));
  OBJ.forEach(o=>{for(let y=o.y;y<o.y+o.h;y++)for(let x=o.x;x<o.x+o.w;x++)m.trig[x+","+y]={block:1,fn:()=>bumpObj(o),o}});
  m.solid=(x,y)=>x<0||y<0||x>=W||y>=H||"TPD^oL~u".includes(ch(x,y))||!!m.trig[x+","+y];
  m.actors.push({x:14,y:24+YO,spr:SAGE,solid:1,kind:"npc",bob:1,bump:()=>openSage()});
  // La Pierre du Cap, sur la place du village : pourquoi cette quête (textes dans PIERRE)
  m.actors.push({x:13,y:27+YO,spr:sPierre(),solid:1,kind:"sign",bump:()=>say(PIERRE.map(t=>({who:"La Pierre du Cap",txt:t})))});
  const ground=mk(W*T,H*T),over=mk(W*T,H*T),g=ground.getContext("2d"),o=over.getContext("2d");
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=ch(x,y),k=kindOf(c),X=x*T,Y=y*T;
    if(k==="g")grassT(g,X,Y,x,y,0,c==="f");else if(k==="w")grassT(g,X,Y,x,y,1);else if(k==="p")pathT(g,X,Y,x,y);else if(k==="r")rockT(g,X,Y,x,y);else if(k==="m")mtnT(g,X,Y,x,y);
    else{waterT(g,X,Y,x,y,k==="u",(dx,dy)=>{const q=kd(x+dx,y+dy);return q==="a"||q==="u"||q==="b"});if(k==="b")bridgeT(g,X,Y);else m.water.push([x,y,k==="u"])}
    if(k==="p"||k==="r"||k==="w")[[0,-1],[0,1],[-1,0],[1,0]].forEach(([dx,dy],s)=>{const q=kd(x+dx,y+dy);if(q==="g")fringe(g,X,Y,x,y,s,GC[0],k==="p"?"#b89658":null);else if(q==="w"&&k!=="w")fringe(g,X,Y,x,y,s,SC[0],k==="p"?"#b89658":null)})}
  const list=[];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=ch(x,y);let s=null;
    if(c==="T")s=sTree((hsh(x,y,400)*3)|0);else if(c==="P")s=sPine();else if(c==="D")s=sDead();else if(c==="^")s=sPeak(hsh(x,y,401)<.5?0:1);else if(c==="o")s=sRock();else if(c==="L"){s=sLamp();m.lights.push({x:x*T+8,y:y*T-6,r:40,c:"255,220,140"})}
    if(s)list.push({s,px:x*T+8-(s.width>>1),py:(y+1)*T-s.height-(c==="^"?0:1),top:y*T,by:y,sh:c==="^"?0:c==="L"?2:6})}
  OBJ.forEach(ob=>{const s=ob.k==="shop"?sShop():ob.k==="hut"?sHut():sEnt(ob.i),px=Math.round((ob.x+ob.w/2)*T-s.width/2),py=(ob.y+ob.h)*T-s.height;
    list.push({s,px,py,top:ob.y*T,by:ob.y+ob.h-1,sh:0});(LP[ob.k==="dj"?"d"+ob.i:ob.k]||[]).forEach(([lx,ly,c,r])=>m.lights.push({x:px+lx,y:py+ly,r,c}));
    if(ob.k==="hut")m.smoke=[px+37,py+7];if(ob.k==="dj")m.ents[ob.i]={top:py,cx:px+s.width/2}});
  list.sort((a,b)=>a.by-b.by);
  for(const it of list){if(it.sh)disc(g,it.px+it.s.width/2,it.py+it.s.height-1,it.sh+2,"rgba(20,10,40,.22)",2.4);g.drawImage(it.s,it.px,it.py);if(it.py<it.top)o.drawImage(it.s,0,0,it.s.width,it.top-it.py,it.px,it.py,it.s.width,it.top-it.py)}
  m.ground=ground;m.over=over;return m}

/* ================= Donjons ================= */
function buildDungeon(i){const st=steps(i),n=st.length,rooms=n+1,R=Math.ceil(rooms/3),W=24,H=R*8+12,th=TH[i];
  const g=[];for(let y=0;y<H;y++)g.push(new Array(W).fill(0));
  const cell=k=>{const r=(k/3)|0,c=r%2?2-(k%3):k%3;return[c*8,r*8+3,c,r]};
  const m={kind:"dj",i,w:W,h:H,g,th,actors:[],lights:[],trig:{},bg:th.top,deco:[],rooms:[]};
  for(let k=0;k<rooms;k++){const[ox,oy]=cell(k);m.rooms.push([ox,oy]);for(let x=ox+1;x<=ox+6;x++){g[oy+1][x]=2;g[oy+2][x]=3;for(let y=oy+3;y<=oy+6;y++)g[y][x]=1}}
  const corr=[];
  for(let k=0;k<rooms-1;k++){const[ox,oy,c,r]=cell(k),[,,c2,r2]=cell(k+1);let tl;
    if(r2===r){const y=oy+4,xs=c2>c?[ox+7,ox+8]:[ox,ox-1];tl=xs.map(x=>[x,y]);for(const x of xs){g[y][x]=1;g[y-1][x]=3;g[y-2][x]=2}}
    else{const x=ox+3;tl=[[x,oy+7],[x,oy+8],[x,oy+9],[x,oy+10]];for(const[a,b]of tl)g[b][a]=g[b][a]>=2?5:1}
    corr.push(tl)}
  const walk=v=>v===1||v===5;
  m.solid=(x,y)=>!(g[y]&&walk(g[y][x]));
  const[ex,ey]=cell(0);g[ey+4][ex+1]=6;m.spawn=[ex+2,ey+4];m.trig[(ex+1)+","+(ey+4)]={block:1,fn:askLeave};m.lights.push({x:(ex+1)*T+8,y:(ey+4)*T+8,r:36,c:"255,244,200"});
  const LC=[["95,224,230","95,224,230","255,138,208"],["255,170,120",null,"255,170,120"],[null,"157,255,138",null],[null,null,"255,200,120"]];
  for(let k=0;k<rooms;k++){const[ox,oy]=cell(k);
    for(const tx of[ox+2,ox+5])if(g[oy+2][tx]===3){m.deco.push({k:"torch",x:tx,y:oy+2});m.lights.push({x:tx*T+8,y:(oy+2)*T+6,r:56,f:1,c:"255,150,70"})}
    for(const tx of[ox+3,ox+4])if(g[oy+1][tx]===2&&g[oy+2][tx]===3&&hsh(tx,oy,i+20)<.75){const v=(hsh(tx,oy,i+23)*3)|0;m.deco.push({k:"wall",x:tx,y:oy+1,v});if(LC[i][v])m.lights.push({x:tx*T+8,y:(oy+2)*T+10,r:30,c:LC[i][v]})}
    [[ox+1,oy+3],[ox+6,oy+3],[ox+1,oy+6],[ox+6,oy+6]].forEach(([px,py])=>{if(hsh(px,py,i+31)<.55&&g[py][px]===1){const v=(hsh(px,py,i+32)*2)|0;m.actors.push({x:px,y:py,spr:propSpr(i,v),v,solid:1,kind:"prop"});if((i===1||i===3)&&v)m.lights.push({x:px*T+8,y:py*T+2,r:34,f:1,c:"255,150,70"})}})}
  const reg=st.slice(0,-1),boss=st[n-1],left=reg.filter(s=>!S.done[s.id]).length;
  reg.forEach((s,j)=>{if(S.done[s.id])return;const[ox,oy]=cell(j+1);m.actors.push({x:ox+4,y:oy+5,spr:monSprite(s.spr,.5,s.pal),solid:1,kind:"mon",st:s,bob:1,bump:a=>fight(s,a)})});
  const fc=corr[n-1];
  if(left>0){m.actors.push({x:fc[0][0],y:fc[0][1],kind:"seal",solid:1,bump:()=>say([{who:"Sceau magique",txt:"Il reste "+left+" épreuve"+(left>1?"s":"")+" à vaincre dans ce donjon avant d'affronter le gardien."}])});m.lights.push({x:fc[0][0]*T+8,y:fc[0][1]*T+8,r:26,c:"255,106,213"})}
  if(!S.done[boss.id]){const bt=fc.length>2?fc[2]:fc[1];m.actors.push({x:bt[0],y:bt[1],spr:monSprite(boss.spr,.75,boss.pal),solid:1,kind:"mon",st:boss,bob:1,boss:1,bump:a=>fight(boss,a)})}
  const[cx,cy]=cell(rooms-1);m.actors.push({x:cx+4,y:cy+5,kind:"chest",solid:1,spr:chestSpr(S.coffres.includes(i)),bump:chestBump});m.lights.push({x:(cx+4)*T+8,y:(cy+5)*T+8,r:30,c:"255,214,110"});
  m.ready=st.every(s=>S.done[s.id])&&!S.coffres.includes(i);bakeDungeon(m);return m}
function bakeDungeon(m){const{w:W,h:H,g,th,i}=m,at=(x,y)=>(g[y]&&g[y][x])||0,walk=v=>v===1||v===5||v===6;
  m.ground=mk(W*T,H*T,c=>{
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const v=g[y][x],X=x*T,Y=y*T;
      if(v===0){c.fillStyle=th.top;c.fillRect(X,Y,T,T);for(let k=0;k<3;k++){c.fillStyle=th.top2;c.fillRect(X+((hsh(x,y,k+500)*14)|0),Y+((hsh(x,y,k+510)*15)|0),2,1)}
        const dn=at(x,y+1),l=at(x-1,y),r=at(x+1,y),up=at(x,y-1),rim=(a,b,ww,hh,la,lb,lw,lh)=>{c.fillStyle=th.rim;c.fillRect(X+a,Y+b,ww,hh);c.fillStyle=th.rim2;c.fillRect(X+la,Y+lb,lw,lh)};
        if(dn===2)rim(0,T-5,T,5,0,T-5,T,1);if(l>0)rim(0,0,5,T,4,0,1,T);if(r>0)rim(T-5,0,5,T,T-5,0,1,T);if(walk(up))rim(0,0,T,5,0,4,T,1);
        c.fillStyle=th.rim;
        if(!l&&!walk(up)&&at(x-1,y-1)>0)c.fillRect(X,Y,5,5);if(!r&&!walk(up)&&at(x+1,y-1)>0)c.fillRect(X+T-5,Y,5,5);if(!l&&dn!==2&&at(x-1,y+1)>0)c.fillRect(X,Y+T-5,5,5);if(!r&&dn!==2&&at(x+1,y+1)>0)c.fillRect(X+T-5,Y+T-5,5,5)}
      else if(v===2||v===3)wallT(c,X,Y,x,y,v,th);else floorT(c,X,Y,x,y,v,th,at)}
    if(i===1||i===3)for(const[ox,oy]of m.rooms){const X=(ox+2)*T,Y=(oy+4)*T,col=i===1?"#3f57c8":"#a8323e",c2=i===1?"#5a72e2":"#c84a54";
      c.fillStyle="#f2b632";c.fillRect(X+2,Y+3,60,26);c.fillStyle=col;c.fillRect(X+4,Y+5,56,22);c.fillStyle=c2;for(let k=0;k<7;k++){c.fillRect(X+8+k*8,Y+9,2,2);c.fillRect(X+8+k*8,Y+21,2,2)}c.fillRect(X+10,Y+15,44,2);c.fillStyle="rgba(0,0,0,.18)";c.fillRect(X+2,Y+29,60,1)}
    for(const d of m.deco){const X=d.x*T,Y=d.y*T;
      if(d.k==="wall"){wallDeco(c,i,X,Y,d.v);if(i===1&&d.v!==1){c.globalAlpha=.14;tri(c,X+3,Y+32,X+13,Y+32,X+22,Y+62,"#ffb070");tri(c,X+3,Y+32,X-4,Y+62,X+22,Y+62,"#ffb070");c.globalAlpha=1}}
      else{c.fillStyle="#3a2a20";c.fillRect(X+7,Y+7,2,6);c.fillStyle="#6a4a30";c.fillRect(X+6,Y+6,4,2)}}})}
