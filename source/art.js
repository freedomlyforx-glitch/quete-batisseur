(()=>{"use strict";
/* ================= Outils de dessin en pixels ================= */
const $=id=>document.getElementById(id),T=16;
const mk=(w,h,f)=>{const c=document.createElement("canvas");c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));const g=c.getContext("2d");g.imageSmoothingEnabled=false;if(f)f(g,c);return c};
const hsh=(x,y,s)=>{let n=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul((s|0)+7,2246822519);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296};
const hex=c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];
const mix=(a,b,t)=>{const A=hex(a),B=hex(b);return"#"+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,"0")).join("")};
const RAMP={},ramp=c=>RAMP[c]||(RAMP[c]=[mix(c,"#fff4cc",.4),c,mix(c,"#241440",.34),mix(c,"#160c2c",.58)]);
const K="#1b1124";
const CACHE={},memo=(k,f)=>CACHE[k]||(CACHE[k]=f());

/* Petit atelier : formes ombrées (lumière en haut à gauche), contour automatique. Coordonnées multipliées par u. */
function Pix(w,h,u){u=u||1;const b=new Array(w*h).fill(null);
  const set=(x,y,c)=>{if(x>=0&&y>=0&&x<w&&y<h)b[y*w+x]=c};
  const tone=(R,c,l,flat)=>flat?c:l>.55?R[0]:l<-.68?R[3]:l<-.28?R[2]:R[1];
  const o={w,h,b,u,
    r(x,y,ww,hh,c){const x0=Math.round(x*u),y0=Math.round(y*u),x1=Math.max(x0+1,Math.round((x+ww)*u)),y1=Math.max(y0+1,Math.round((y+hh)*u));for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++)set(i,j,c);return o},
    e(cx,cy,rx,ry,c,flat){cx*=u;cy*=u;rx=Math.max(.7,rx*u);ry=Math.max(.7,ry*u);const R=ramp(c);
      for(let y=Math.floor(cy-ry);y<=Math.ceil(cy+ry);y++)for(let x=Math.floor(cx-rx);x<=Math.ceil(cx+rx);x++){const dx=(x+.5-cx)/rx,dy=(y+.5-cy)/ry;if(dx*dx+dy*dy>1)continue;set(x,y,tone(R,c,-dx*.55-dy*.8,flat))}return o},
    t(x1,y1,x2,y2,x3,y3,c){x1*=u;y1*=u;x2*=u;y2*=u;x3*=u;y3*=u;const ar=(ax,ay,bx,by,px,py)=>(bx-ax)*(py-ay)-(by-ay)*(px-ax),A=ar(x1,y1,x2,y2,x3,y3);if(!A)return o;
      for(let y=Math.floor(Math.min(y1,y2,y3));y<=Math.ceil(Math.max(y1,y2,y3));y++)for(let x=Math.floor(Math.min(x1,x2,x3));x<=Math.ceil(Math.max(x1,x2,x3));x++){const px=x+.5,py=y+.5;if(ar(x1,y1,x2,y2,px,py)/A>=-.03&&ar(x2,y2,x3,y3,px,py)/A>=-.03&&ar(x3,y3,x1,y1,px,py)/A>=-.03)set(x,y,c)}return o},
    l(x1,y1,x2,y2,th,c,sh){x1*=u;y1*=u;x2*=u;y2*=u;const rad=Math.max(.7,th*u/2),R=ramp(c),vx=x2-x1,vy=y2-y1,LL=vx*vx+vy*vy||1;
      for(let y=Math.floor(Math.min(y1,y2)-rad);y<=Math.ceil(Math.max(y1,y2)+rad);y++)for(let x=Math.floor(Math.min(x1,x2)-rad);x<=Math.ceil(Math.max(x1,x2)+rad);x++){const px=x+.5,py=y+.5;let k=((px-x1)*vx+(py-y1)*vy)/LL;k=k<0?0:k>1?1:k;const dx=(px-x1-vx*k)/rad,dy=(py-y1-vy*k)/rad;if(dx*dx+dy*dy>1)continue;set(x,y,tone(R,c,-dx*.55-dy*.8,!sh))}return o},
    sp(x,y,ww,hh,from,to,den,seed){const x0=Math.round(x*u),y0=Math.round(y*u),x1=Math.round((x+ww)*u),y1=Math.round((y+hh)*u);for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++)if(i>=0&&j>=0&&i<w&&j<h&&b[j*w+i]===from&&hsh(i,j,seed||0)<den)b[j*w+i]=to;return o},
    ol(c){c=c||K;const m=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!b[y*w+x]&&((x>0&&b[y*w+x-1])||(x<w-1&&b[y*w+x+1])||(y>0&&b[(y-1)*w+x])||(y<h-1&&b[(y+1)*w+x])))m.push(y*w+x);for(const i of m)b[i]=c;return o},
    cv(){return mk(w,h,g=>{for(let i=0;i<b.length;i++)if(b[i]){g.fillStyle=b[i];g.fillRect(i%w,(i/w)|0,1,1)}})}};
  return o}
const asc=(rows,pal)=>mk(rows[0].length,rows.length,g=>rows.forEach((r,y)=>{for(let x=0;x<r.length;x++){const c=pal[r[x]];if(c){g.fillStyle=c;g.fillRect(x,y,1,1)}}}));
const flipH=c=>mk(c.width,c.height,g=>{g.translate(c.width,0);g.scale(-1,1);g.drawImage(c,0,0)});
const tri=(g,x1,y1,x2,y2,x3,y3,c)=>{g.fillStyle=c;const E=[[x1,y1,x2,y2],[x2,y2,x3,y3],[x3,y3,x1,y1]];
  for(let y=Math.floor(Math.min(y1,y2,y3));y<=Math.ceil(Math.max(y1,y2,y3));y++){let a=1e9,b=-1e9;const yc=y+.5;
    for(const[ax,ay,bx,by]of E){if(ay===by||yc<Math.min(ay,by)||yc>Math.max(ay,by))continue;const x=ax+(bx-ax)*(yc-ay)/(by-ay);if(x<a)a=x;if(x>b)b=x}
    if(b>=a)g.fillRect(Math.round(a),y,Math.max(1,Math.round(b)-Math.round(a)),1)}};
const disc=(g,cx,cy,r,c,ry)=>{g.fillStyle=c;ry=ry||r;for(let y=-Math.ceil(ry);y<=Math.ceil(ry);y++){const k=1-(y*y)/(ry*ry);if(k<0)continue;const hw=Math.sqrt(k)*r;g.fillRect(Math.round(cx-hw),Math.round(cy+y),Math.max(1,Math.round(hw*2)),1)}};
const DIG=["111101101101111","010110010010111","111001111100111","111001111001111","101101111001001","111100111001111","111100111101111","111001010010010","111101111101111","111101111001111"];
function num(g,s,x,y,sc,col){s=String(s);x=Math.round(x-(s.length*4*sc-sc)/2);for(const pass of[0,1])for(let i=0;i<s.length;i++){const d=DIG[+s[i]];if(!d)continue;for(let k=0;k<15;k++)if(d[k]==="1"){const px=x+i*4*sc+(k%3)*sc,py=y+((k/3)|0)*sc;if(pass){g.fillStyle=col;g.fillRect(px,py,sc,sc)}else{g.fillStyle=K;g.fillRect(px-1,py-1,sc+2,sc+2)}}}}

/* ================= Personnages de la carte (16 px) ================= */
const HP={o:K,h:"#4a2a1a",H:"#70432a",s:"#f6cba3",S:"#dba47c",w:"#ffffff",k:K,r:"#e2513a",R:"#b53a2c",g:"#f2b632",b:"#34406e",B:"#4a2c1c",u:"#3f57c8",U:"#7088ea",y:"#f2b632",c:"#c9c6dc"};
const HF=["................",".....oooooo.....","....ohHHHHho....","...ohHHHHHHho...","...ohhhhhhhho...","...ohssssssho...","...oswksswkso...","....osSSSSso....","...orrrrrrrro...","..osrrrrrrrrso..","...oRggggggRo...","...orrrrrrrro...","....obboobbo....","....oBBooBBo....",".....oo..oo.....","................"];
const HB=["................",".....oooooo.....","....ohHHHHho....","...ohHHHHHHho...","...ohhHHHHhho...","...ohhhhhhhho...","...ohhhhhhhho...","....ohhhhhho....","...orrrrrrrro...","..osrrrrrrrrso..","...oRRRRRRRRo...","...orrrrrrrro...","....obboobbo....","....oBBooBBo....",".....oo..oo.....","................"];
const HS=["................",".....oooooo.....","....ohHHHHho....","...ohHHHHHHho...","...ohhhhhhsso...","...ohhhhsssso...","...ohhhsswkso...","....ohhsSSso....","....orrrrrro....","....orrsrrro....","....oRggggRo....","....orrrrrro....",".....obbbbo.....",".....oBBBBo.....","......oooo......","................"];
const LW=["....obboobbo....","....oBBo.oo.....",".....oo........."],LS=["....obbo.obbo...","...oBBo...oBBo..","....oo.....oo..."];
const wk=(b,l)=>b.slice(0,12).concat(l,b.slice(15));
const SG=[".......oo.......","......ouuo......",".....ouUuuo.....","....ouUuuyuo....","..oouuuuuuuuoo..","..ouuuuuuuuuuo..","....osksskso....","....owwsswwo....","....owwwwwwo....","...ouwwwwwwuo...","..ouuuwwwwuuuo..","..osuuuwwuuuso..","...ouuuuuuuuo...","...ouuyuuuyuo...","...oooooooooo...","................"];
const hf=asc(HF,HP),hfa=asc(wk(HF,LW),HP),hb=asc(HB,HP),hba=asc(wk(HB,LW),HP),hs=asc(HS,HP),hsa=asc(wk(HS,LS),HP);
const HERO=[[hf,hfa,hf,flipH(hfa)],[hb,hba,hb,flipH(hba)],[flipH(hs),flipH(hsa),flipH(hs),flipH(hsa)],[hs,hsa,hs,hsa]];
const SAGE=asc(SG,HP);
const ICON={
  bang:asc([".ooo.","oyyyo","oyyyo","oyyyo","oyyyo",".oyo.",".ooo.","oyyyo",".ooo."],HP),
  arrow:asc(["ooooooooo","oyyyyyyyo",".oyyyyyo.","..oyyyo..","...oyo...","....o...."],HP),
  lock:asc(["..ooooo..",".occccco.",".ocoooco.",".oco.oco.","ooooooooo","oyyyyyyyo","oyyyoyyyo","oyyyoyyyo","oyyyyyyyo","ooooooooo"],HP),
  flag:asc(["oo.....","oyyyyo.","oyyyyyo","oyyyyo.","oo.....","o......","o......","o......","o......"],HP)};

/* ================= Monstres (dessinés dans un carré de 48, rendus à l'échelle voulue) ================= */
const MON={
  gobelin(p,c){const s=c.skin||"#6fbf4a",s2=ramp(s)[2];
    p.t(3,17,15,13,14,25,s2).t(45,17,33,13,34,25,s2).l(38,36,43,18,3,"#7a4a26",1).e(43,13,4.2,5.4,"#94602e")
     .e(18.5,44,4.6,2.6,s2).e(29.5,44,4.6,2.6,s2).e(24,34,9.2,9,s).e(24,39.5,9.6,4.4,c.cloth||"#8a5a2b")
     .e(13,32,3.4,6,s).e(36,33,3.4,5,s).e(24,19,10.6,9.2,s)
     .e(19.5,18,3,3,"#ffe14a",1).e(28.5,18,3,3,"#ffe14a",1).r(19,17.4,1.8,2.4,K).r(28,17.4,1.8,2.4,K)
     .r(19,23.4,10,1.3,K).t(20,24.6,21.5,27.6,23,24.6,"#ffffff").t(25,24.6,26.5,27.6,28,24.6,"#ffffff")},
  crapaud(p,c){const s=c.skin||"#7da03a",s2=ramp(s)[2];
    p.e(8.5,41,6.5,4,s2).e(39.5,41,6.5,4,s2).e(24,34,17,11,s).e(24,39.5,11,5.6,"#e6dc9a")
     .e(14,22.5,6.2,6.2,s).e(34,22.5,6.2,6.2,s).e(14,22,3.8,3.8,"#fff8d8",1).e(34,22,3.8,3.8,"#fff8d8",1)
     .r(11.6,21.3,4.8,1.7,K).r(31.6,21.3,4.8,1.7,K).r(13,31,22,1.3,K)
     .e(7.5,31,1.5,1.5,ramp(s)[0],1).e(40.5,32,1.5,1.5,ramp(s)[0],1).e(29,27.5,1.3,1.3,ramp(s)[0],1).e(19,28,1.2,1.2,ramp(s)[0],1)
     .e(15,44.5,4.2,2,s2).e(33,44.5,4.2,2,s2);
    if(c.crown)p.r(16,11,16,4.4,"#f2b632").t(16,11,16,4,21,11,"#f2b632").t(21,11,24,3,27,11,"#f2b632").t(27,11,32,4,32,11,"#f2b632").r(23,12,2,2,"#e2513a").r(17.5,12,1.6,1.6,"#5fe0e6").r(29,12,1.6,1.6,"#5fe0e6")},
  loup(p,c){const f=c.fur||"#8b8fa8",f2=ramp(f)[2];
    p.l(9,28,5,17,5,f2,1).r(11,34,3.6,11,f2).r(28.5,34,3.6,11,f2).e(21,30,14,8.6,f).e(20,34.5,9,3.2,"#c9cbe0")
     .r(15,35,3.6,11,f).r(33,35,3.6,11,f).r(14.4,44.6,5,1.8,f2).r(32.4,44.6,5,1.8,f2)
     .t(30.5,19,32.5,9,36,18,f2).t(37,18,40,9,42.5,19,f).e(37,24,7.6,6.6,f).e(43.4,26.6,4,3,f).e(43.6,27.6,3.4,1.8,"#c9cbe0")
     .r(45.4,24.4,2,2,K).r(37.6,21.6,2.6,2.4,"#ffe14a").r(38.8,22.2,1.2,1.4,K).r(40,29,6,1,K).t(41,29.6,42,32.4,43,29.6,"#ffffff")},
  gargouille(p,c){const s=c.stone||"#8e8aa4",s2=ramp(s)[2],w=c.wing||"#6a6688";
    p.t(2,7,19,22,5,35,w).t(2,7,12,21,5,35,ramp(w)[2]).t(46,7,29,22,43,35,w).t(46,7,36,21,43,35,ramp(w)[0])
     .e(17,44.4,4.2,2.3,s2).e(31,44.4,4.2,2.3,s2).e(24,33,9.6,10.6,s).e(14,33,3.5,6,s).e(34,33,3.5,6,s)
     .t(15.5,13,18.5,3,21.5,13,s2).t(32.5,13,29.5,3,26.5,13,s2).e(24,18,8.2,7.6,s)
     .r(19.2,16.2,3.4,2.4,"#ff5a4a").r(25.4,16.2,3.4,2.4,"#ff5a4a").r(20,22,8,1.2,K).t(21,23,22,25.4,23,23,"#ffffff").t(25,23,26,25.4,27,23,"#ffffff")
     .sp(0,0,48,48,s,ramp(s)[2],.05,3)},
  corbeau(p,c){const b=c.body||"#3a3358",b2=ramp(b)[2],bk="#f2b632";
    p.t(14,21,1,25,13,38,b2).t(14,21,2,31,13,38,ramp(b)[1]).t(34,21,47,25,35,38,b2).t(20,39,24,47,28,39,b2)
     .l(20.5,41,19.5,46,1.4,bk).l(27.5,41,28.5,46,1.4,bk).e(24,30,10,12,b).e(24,33,5.5,6,"#5a5290").e(24,16,7.6,7.6,b)
     .t(24.5,14.5,24.5,20.5,34,18.6,bk).e(21,14.6,2.2,2.2,"#ffffff",1).r(20.6,14.2,1.4,1.4,K)},
  nuee(p,c){const col=c.c||"#c8324a";
    [[11,37,6,4.6],[29,41,7.4,4.8],[38,28,5.6,4.6],[20,25,6,4.6],[33,14,4.6,3.8]].forEach(([x,y,rx,ry],i)=>{
      if(c.bat)p.t(x-rx-5,y-3,x-rx+2,y-1,x-rx+1,y+3,ramp(col)[2]).t(x+rx+5,y-3,x+rx-2,y-1,x+rx-1,y+3,ramp(col)[2]);
      p.e(x,y,rx,ry,col).e(x+rx*.35,y-ry*.22,1.8,1.8,"#ffffff",1).r(x+rx*.35-.2,y-ry*.22-.3,1.1,1.2,K).r(x-rx*.45,y+ry*.3,rx*.8,1,K);
      if(i%2===0)p.t(x-rx*.3,y+ry*.3+1,x-rx*.3+1,y+ry*.3+2.6,x-rx*.3+2,y+ry*.3+1,"#ffffff")})},
  troll(p,c){const s=c.skin||"#5f9a8c",s2=ramp(s)[2];
    p.e(8,31,5.6,10,s).e(40,31,5.6,10,s).e(8,41,5.6,4.6,s2).e(40,41,5.6,4.6,s2).r(15,38,7,8,s2).r(26,38,7,8,s2).r(14,45,9,2,K).r(25,45,9,2,K)
     .e(24,29,15,13,s).e(24,32,9.5,6.5,ramp(s)[0]).e(24,39.5,13.4,4,c.cloth||"#6b4a2e").r(22.6,37.6,2.8,2.8,"#f2b632")
     .e(24,13,8.6,7.6,s).r(19,10.6,3.2,2.2,"#ffe14a").r(25.8,10.6,3.2,2.2,"#ffe14a").r(20.2,11,1.3,1.4,K).r(27,11,1.3,1.4,K).e(24,14.6,2.4,1.9,s2)
     .r(19,18,10,1.3,K).t(19,18,20.4,13.6,21.8,18,"#ffffff").t(26.2,18,27.6,13.6,29,18,"#ffffff")},
  chevalier(p,c){const s=c.steel||"#7d8fb8",s2=ramp(s)[2];
    p.l(39.5,37,44,7,2.2,"#e3e9f7").r(35.5,30.6,8.6,2,"#f2b632").r(18,36,5,9.6,s2).r(25,36,5,9.6,s2).r(17,44.6,7,2,K).r(24,44.6,7,2,K)
     .e(24,28,9.6,10,s).r(23.2,20,1.6,16,s2).e(13,22,5.2,4.2,s).e(35,22,5.2,4.2,s).e(37,32,3,5,s2)
     .e(11,32,6.6,8.6,"#b0323e").r(10.2,25,1.8,14,"#f2b632").r(5.6,31,11,1.8,"#f2b632")
     .e(28,5,4.6,3.2,"#e2513a").e(24,13,7.2,8,s).r(18.4,12,11.2,2.6,K).r(20,12.5,2.2,1.5,"#ff5a4a").r(25.8,12.5,2.2,1.5,"#ff5a4a").r(23.3,15,1.4,5,s2)},
  sorciere(p,c){const r=c.robe||"#6a3fa0",h=c.hat||"#4a2c78",sk="#a8d08a";
    p.l(40,45,38,15,1.7,"#7a4a26").e(38,11,3.6,3.6,"#ff6ad5").r(37,9.6,1.4,1.4,"#ffffff")
     .t(24,21,9,45,39,45,r).e(24,41,14,5,r).t(24,21,9,45,17,45,ramp(r)[0]).t(24,21,31,45,39,45,ramp(r)[2])
     .e(13,31,3.2,5,r).e(35.4,30,3.2,5,r).e(36.6,34.4,2,2,sk).e(24,22,6.6,6,sk)
     .r(20.4,20.8,2.6,2.2,"#ffe14a").r(25.4,20.8,2.6,2.2,"#ffe14a").r(21.3,21.2,1.1,1.3,K).r(26.3,21.2,1.1,1.3,K).t(23,23,24,27.4,26.2,24,ramp(sk)[2]).r(21,27.2,6,1,K)
     .e(24,17,13.4,3.2,h).t(14.5,17,33.5,17,28,1,h).t(14.5,17,24,17,28,1,ramp(h)[0]).r(18,13.6,13.4,2.2,"#f2b632")},
  enigme(p,c){const s=c.stone||"#8a8fa8",gl=c.glow||"#5fe0e6",R=ramp(s);
    p.r(9,41,30,5,R[2]).r(9,41,30,1.4,R[1]).r(13,11,22,31,s).e(24,12,11,7,s).r(13,13,1.8,28,R[0]).r(33,13,2,28,R[2])
     .sp(0,0,48,48,s,R[2],.06,5).sp(0,0,48,48,s,R[0],.04,9)
     .r(19.6,16,8.4,2.5,gl).r(25.8,18,2.6,6,gl).r(22.2,22.6,6,2.5,gl).r(22.2,24.6,2.6,4.4,gl).r(22.2,32,2.6,2.8,gl)
     .e(5.5,21,3,3,s).e(42.5,27,3.4,3.4,s).r(4.8,20.3,1.5,1.5,gl).r(41.8,26.3,1.5,1.5,gl).e(6,37,2,2,s).r(5.4,36.4,1.2,1.2,gl)
     .e(15.5,40.4,3.4,1.6,"#5a9a4a",1).e(31,41,4.2,1.5,"#5a9a4a",1)},
  spectre(p,c){const cl=c.cloak||"#4a3f96",gl="#b8f4ff";
    p.l(12,26,6,31,3.4,cl,1).l(36,26,42,31,3.4,cl,1).e(5,31,3.6,2.8,"#d8d0f0").e(43,31,3.6,2.8,"#d8d0f0")
     .e(24,31,13,13,cl).e(14,41,5,5.6,cl).e(24,43,5.2,4.6,cl).e(34,41,5,5.6,cl).e(24,17,13,13.6,cl)
     .e(24,19,8.4,9.6,"#0c0818",1).t(17.4,15.6,22.2,18,18.2,20.6,gl).t(30.6,15.6,25.8,18,29.8,20.6,gl).r(21,25,6,1,"#3a2f6a");
    [[5.5,10],[43,8],[44,43],[4,44]].forEach(([x,y])=>p.e(x,y,3.2,3.2,"#fff8f0",1).e(x,y,1.7,1.7,"#b0323e",1).r(x-.5,y-.5,1,1,K))},
  golem(p,c){const s=c.stone||"#9aa3c4",R=ramp(s),bl=(x,y,w,h)=>p.r(x,y,w,h,s).r(x,y,w,1.5,R[0]).r(x,y,1.5,h,R[0]).r(x,y+h-1.7,w,1.7,R[2]).r(x+w-1.7,y,1.7,h,R[2]);
    bl(13,35,9,11);bl(26,35,9,11);bl(2,17,8,13);bl(38,17,8,13);bl(1,30,10,8);bl(37,30,10,8);bl(11,15,26,20);bl(17,3,14,11);
    p.sp(0,0,48,48,s,R[2],.05,7).r(20,7,3.2,2.3,"#5fe0e6").r(25,7,3.2,2.3,"#5fe0e6").r(20,11,8,1,K)
     .e(24,25,4.8,4.8,"#ffd24a",1).e(24,25,2.6,2.6,"#fff6c8",1);
    for(let i=0;i<6;i++)p.r(13.5+i*4,31.4,1,i%2?1.6:2.6,K)},
  hydre(p,c){const s=c.skin||"#3f9a8a",s2=ramp(s)[2];
    p.l(9,39,3,44,4.4,s2,1).e(13,45,4.6,2.4,s2).e(35,45,4.6,2.4,s2).e(24,38,15,8.6,s).e(24,41.4,10,4.2,"#d8e6a0")
     .l(15,34,8,16,5.6,s,1).l(33,34,40,16,5.6,s,1).l(24,32,24,11,5.8,s,1);
    [[7,12],[41,12],[24,7]].forEach(([x,y])=>p.t(x-2,y-4,x,y-8.4,x+2,y-4,"#f2b632").e(x,y,6.2,5.2,s).r(x-3.8,y-2,2.4,2.2,"#ffe14a").r(x+1.5,y-2,2.4,2.2,"#ffe14a").r(x-3,y-1.6,1.1,1.4,K).r(x+2.3,y-1.6,1.1,1.4,K).r(x-3.2,y+2,6.4,1.1,K).t(x-2,y+3,x-1.2,y+5,x-.4,y+3,"#ffffff").t(x+.6,y+3,x+1.4,y+5,x+2.2,y+3,"#ffffff"))},
  dragon(p,c){const r=c.red||"#c8323c",r2=ramp(r)[2],w="#8a2038",bel="#f2c46a";
    p.t(21,25,4,3,31,16,w).t(4,3,12,23,21,25,ramp(w)[2]).t(4,3,17,10,21,25,ramp(w)[0])
     .l(10,36,4,43,4.4,r,1).t(2,41,6,44,3,47.4,r2).r(12,38,5.2,8,r2).r(25,38,5.2,8,r2).r(11,45,7.4,2,K).r(24,45,7.4,2,K)
     .e(20,33,14,10,r).e(21,37,9.6,5.4,bel).t(12,24,14.5,18.6,17,24.4,r2).t(18,23,20.5,17.6,23,23.6,r2)
     .l(29,27,36,15,6.6,r,1).t(32.5,7,34.5,1,37,8,"#f2e6c8").t(38,7,41,1.6,42.4,8.6,"#f2e6c8")
     .e(38,12.4,7.6,5.6,r).e(44.2,14,3.6,3,r).r(37.6,9.6,2.8,2.4,"#ffe14a").r(38.8,10.2,1.2,1.5,K).r(40,16,7,1,K).t(41,16.6,42,19,43,16.6,"#ffffff").r(45.6,12,1.2,1.2,K)}};
function monSprite(n,u,pal){pal=pal||{};return memo("m"+n+u+JSON.stringify(pal),()=>{const s=Math.ceil(48*u)+2,p=Pix(s,s,u);(MON[n]||MON.gobelin)(p,pal);return p.ol().cv()})}
function heroBattle(u,atk){return memo("hb"+u+atk,()=>{const s=Math.ceil(48*u)+2,p=Pix(s,s,u);
  p.t(27,22,41,44,24,42,"#2f46b0").t(27,22,33,43,24,42,"#3f57c8").r(19,38,4.6,7,"#34406e").r(25,38,4.6,7,"#2a3358").r(18,44,6,2.6,"#4a2c1c").r(25,44,6,2.6,"#3a2216")
   .e(24,31,7.6,8.6,"#e2513a").r(17,34.4,14,2,"#f2b632").e(31,30,3,5,"#e2513a");
  if(atk)p.l(13,31,3,41,2.2,"#e8eefc").r(10.4,29.4,6,2,"#f2b632");else p.l(13,30,6,12,2.2,"#e8eefc").r(9.4,28.4,7,2,"#f2b632");
  p.e(16,29.5,3,4.6,"#e2513a").e(13.6,30,2.3,2.3,"#f6cba3").e(24,17,8,8,"#f6cba3").e(24.5,12,8.8,5.6,"#4a2a1a").e(31,16.5,3.2,5.4,"#4a2a1a")
   .r(16.6,15.6,5.2,4.2,K).r(17.6,16.6,3.2,2.2,"#bfe6ff").r(22.8,15.6,5.2,4.2,K).r(23.8,16.6,3.2,2.2,"#bfe6ff").r(21.6,17,1.4,1,K).r(27.8,17,3,1,K).r(19,22,5,1,"#b0705a");
  return p.ol().cv()})}

/* ================= Terrain de la carte du monde ================= */
const GC=["#5aa648","#4c9840","#6ab854","#3f8638","#8ed06a"],SC=["#3f6e4e","#376446","#4a7c58","#2c5238","#5e9068"];
function grassT(g,X,Y,x,y,sw,fl){const c=sw?SC:GC;g.fillStyle=c[0];g.fillRect(X,Y,T,T);
  for(let i=0;i<9;i++){const a=hsh(x,y,i),b=hsh(x,y,i+20);g.fillStyle=c[1+((a*3)|0)];g.fillRect(X+((a*971)%15|0),Y+((b*877)%15|0),a>.62?2:1,1)}
  if(hsh(x,y,50)<.3){const px=X+2+((hsh(x,y,51)*11)|0),py=Y+4+((hsh(x,y,52)*9)|0);g.fillStyle=c[3];g.fillRect(px,py,1,3);g.fillRect(px+2,py+1,1,2);g.fillStyle=c[4];g.fillRect(px+1,py-1,1,3)}
  if(!sw&&(fl||hsh(x,y,53)<.07)){const px=X+3+((hsh(x,y,54)*9)|0),py=Y+3+((hsh(x,y,55)*9)|0);g.fillStyle=["#ff9ac0","#ffe14a","#ffffff","#c9a8ff"][(hsh(x,y,56)*4)|0];g.fillRect(px-1,py,3,1);g.fillRect(px,py-1,1,3);g.fillStyle="#f2b632";g.fillRect(px,py,1,1)}
  if(sw&&hsh(x,y,57)<.14){g.fillStyle="#2c5238";g.fillRect(X+4+((hsh(x,y,58)*8)|0),Y+6+((hsh(x,y,59)*6)|0),3,2)}}
function pathT(g,X,Y,x,y){g.fillStyle="#dcc088";g.fillRect(X,Y,T,T);const c=["#cbab70","#e8d29e","#b89658"];for(let i=0;i<7;i++){const a=hsh(x,y,i+70),b=hsh(x,y,i+80);g.fillStyle=c[(a*3)|0];g.fillRect(X+((a*971)%15|0),Y+((b*877)%15|0),a>.7?2:1,1)}}
function rockT(g,X,Y,x,y){g.fillStyle="#a39a98";g.fillRect(X,Y,T,T);const c=["#928986","#b5aca8","#857c7a"];for(let i=0;i<8;i++){const a=hsh(x,y,i+90),b=hsh(x,y,i+100);g.fillStyle=c[(a*3)|0];g.fillRect(X+((a*971)%14|0),Y+((b*877)%15|0),1+((b*3)|0),1)}
  if(hsh(x,y,110)<.2){const px=X+3+((hsh(x,y,111)*9)|0),py=Y+4+((hsh(x,y,112)*8)|0);g.fillStyle="#7a716f";g.fillRect(px,py,4,2);g.fillStyle="#c4bbb6";g.fillRect(px,py,3,1)}}
function mtnT(g,X,Y,x,y){g.fillStyle="#74697c";g.fillRect(X,Y,T,T);for(let i=0;i<5;i++){const a=hsh(x,y,i+120),b=hsh(x,y,i+130);g.fillStyle=a>.5?"#665b70":"#857a8e";g.fillRect(X+((a*971)%14|0),Y+((b*877)%15|0),2,1)}}
function waterT(g,X,Y,x,y,sw,wet){const c=sw?["#2c6660","#265a56","#3a7a70"]:["#3a7bd0","#3270c4","#4a8ce0"];g.fillStyle=c[0];g.fillRect(X,Y,T,T);
  for(let i=0;i<5;i++){const a=hsh(x,y,i+140),b=hsh(x,y,i+150);g.fillStyle=c[1+((a*2)|0)];g.fillRect(X+((a*971)%12|0),Y+((b*877)%15|0),3+((b*3)|0),1)}
  const foam=sw?"#6aa894":"#bfe2ff";
  if(!wet(0,-1)){g.fillStyle=sw?"#2a3a2c":"#6a4a30";g.fillRect(X,Y,T,3);g.fillStyle=sw?"#1c2a20":"#4a3220";g.fillRect(X,Y+3,T,1);g.fillStyle=foam;for(let i=0;i<T;i++)if(hsh(x*T+i,y,160)<.6)g.fillRect(X+i,Y+4,1,1)}
  if(!wet(0,1)){g.fillStyle=foam;for(let i=0;i<T;i++)if(hsh(x*T+i,y,161)<.7)g.fillRect(X+i,Y+T-1,1,1)}
  if(!wet(-1,0)){g.fillStyle=foam;for(let i=0;i<T;i++)if(hsh(x,y*T+i,162)<.7)g.fillRect(X,Y+i,1,1)}
  if(!wet(1,0)){g.fillStyle=foam;for(let i=0;i<T;i++)if(hsh(x,y*T+i,163)<.7)g.fillRect(X+T-1,Y+i,1,1)}
  g.fillStyle=sw?SC[0]:GC[0];const cor=(a,b,sx,sy)=>{for(let k=0;k<4;k++)g.fillRect(sx>0?X:X+T-(4-k),sy>0?Y+k:Y+T-1-k,4-k,1)};
  if(!wet(-1,0)&&!wet(0,-1))cor(0,0,1,1);if(!wet(1,0)&&!wet(0,-1))cor(0,0,-1,1);if(!wet(-1,0)&&!wet(0,1))cor(0,0,1,-1);if(!wet(1,0)&&!wet(0,1))cor(0,0,-1,-1)}
function bridgeT(g,X,Y){g.fillStyle="#8a5c34";g.fillRect(X+1,Y,14,T);g.fillStyle="#a8743f";for(let k=0;k<4;k++)g.fillRect(X+3,Y+k*4,10,3);g.fillStyle="#c08a50";for(let k=0;k<4;k++)g.fillRect(X+3,Y+k*4,10,1);g.fillStyle="#6a4426";g.fillRect(X+1,Y,2,T);g.fillRect(X+13,Y,2,T);g.fillStyle="#4a2e1a";g.fillRect(X+1,Y+7,2,2);g.fillRect(X+13,Y+7,2,2)}
function fringe(g,X,Y,x,y,side,col,dark){for(let i=0;i<T;i++){const hg=1+((hsh(side<2?x*T+i:x,side<2?y:y*T+i,side+60)*2.5)|0);g.fillStyle=col;
  if(side===0)g.fillRect(X+i,Y,1,hg);else if(side===1)g.fillRect(X+i,Y+T-hg,1,hg);else if(side===2)g.fillRect(X,Y+i,hg,1);else g.fillRect(X+T-hg,Y+i,hg,1);
  if(dark){g.fillStyle=dark;if(side===0)g.fillRect(X+i,Y+hg,1,1);else if(side===1)g.fillRect(X+i,Y+T-hg-1,1,1);else if(side===2)g.fillRect(X+hg,Y+i,1,1);else g.fillRect(X+T-hg-1,Y+i,1,1)}}}

/* ================= Décors de la carte du monde ================= */
const sTree=v=>memo("tree"+v,()=>{const p=Pix(24,30),c=["#35894a","#3c9450","#4a9a3c"][v];
  p.r(10,20,4,8,"#6e4628").r(10,20,1.2,8,"#8a5c36").r(13,21,1,7,"#4e3020").e(8.6,27.6,2.4,1.2,"#5a3a22",1).e(15.4,27.6,2.4,1.2,"#5a3a22",1)
   .e(6.5,15,5,4.6,c).e(17.5,15,5,4.6,c).e(12,11,9.6,9.4,c).e(12,6,6,5,c)
   .sp(0,0,24,24,c,ramp(c)[0],.08,v+1).sp(0,0,24,24,c,ramp(c)[2],.1,v+5);
  if(v===2)p.r(7,12,2,2,"#ff6a5a").r(15,9,2,2,"#ff6a5a").r(12,16,2,2,"#ff6a5a");
  return p.ol().cv()});
const sPine=()=>memo("pine",()=>{const p=Pix(22,31),a="#2f7a58",d="#205c46";p.r(9,24,4,6,"#5e3c24").r(9,24,1.2,6,"#7a5034");
  [[2,12,6.6],[7,18,8.4],[12,25,10]].forEach(([t0,b0,hw])=>p.t(11,t0,11-hw,b0,11+hw,b0,d).t(11,t0,11-hw,b0,11,b0,a).t(11,t0+2,11-hw*.55,b0-2,11-hw*.2,b0-2,"#3f9670"));
  return p.ol().cv()});
const sDead=()=>memo("dead",()=>{const p=Pix(22,30),c="#5a4654";p.l(11,28,11,11,3.2,c,1).l(11,17,4.5,10,1.9,c,1).l(11,14,17,7,1.9,c,1).l(4.5,10,2.5,5,1.3,c).l(17,7,19,3,1.3,c).l(11,11,10,3.5,1.6,c,1).e(8.5,28,2.2,1.1,c,1).e(13.5,28,2.2,1.1,c,1);return p.ol().cv()});
const sPeak=v=>memo("peak"+v,()=>{const p=Pix(24,28),h0=v?5:1,c="#8c809c",R=ramp(c);
  p.t(12,h0,1,27,23,27,R[2]).t(12,h0,1,27,12,27,c).t(12,h0,7.6,h0+8,12,h0+6.4,"#f6f2ff").t(12,h0,16.4,h0+8,12,h0+6.4,"#cfc6e6").t(7,h0+9,9,h0+7,10,h0+11,"#f6f2ff")
   .sp(0,0,24,28,c,R[0],.07,v+2).sp(0,0,24,28,R[2],R[3],.09,v+4);return p.ol("#3a3048").cv()});
const sRock=()=>memo("rock",()=>{const p=Pix(18,14);p.e(4.6,10.4,3.4,2.4,"#8a8498").e(9.6,8,6.8,5,"#9a94a8").sp(0,0,18,14,"#9a94a8",ramp("#9a94a8")[2],.08,2);return p.ol().cv()});
const sLamp=()=>memo("lamp",()=>{const p=Pix(12,28);p.r(5,9,2,17,"#3a3048").r(3,25,6,2,"#3a3048").r(3,3,6,6,"#ffe9a0").r(5,4,2,3,"#ffffff").t(6,0,2,3.4,10,3.4,"#3a3048").r(3,8.6,6,1,"#3a3048");return p.ol().cv()});
const sShop=()=>memo("shop",()=>{const p=Pix(54,52),w="#f2e6d0",br="#7a4a2a",rf="#d5523c";
  p.r(40,2,6,9,"#9a8a80").r(39,1,8,2.4,"#6e625c").r(2,8,50,22,rf).r(2,6,50,3,"#ea7a60").r(2,29,50,1.4,"#8a2e24");
  for(let k=0;k<5;k++){p.r(2,12+k*4,50,1,"#a83a2c");for(let i=0;i<7;i++)p.r(4+i*7+(k%2)*3.5,9+k*4,1,3,"#a83a2c")}
  p.r(5,30,44,19,w).r(5,30,44,2,br).r(5,30,2,19,br).r(47,30,2,19,br).r(5,46,44,3,"#b8a890").sp(5,32,44,14,w,"#e0d2b8",.06,4)
   .r(23,36,8,13,br).e(27,36,4,3,br,1).r(24,37,6,11,"#94602e").r(29,42,1,1.4,"#f2b632").r(21,48.4,12,1.6,"#d8cdb8")
   .r(9,35,11,9,K).r(10,36,9,7,"#8fd0f0").r(10,36,9,2,"#c4ecff").r(34,35,11,9,K).r(35,36,9,7,"#8fd0f0").r(35,36,9,2,"#c4ecff").r(39,36,1,7,K).r(35,39.4,9,1,K)
   .r(11,39,3,3,K).r(12,40,1,1,"#ffffff").r(15,39,3,3,K).r(16,40,1,1,"#ffffff").r(14,40,1,1,K);
  for(let i=0;i<7;i++)p.r(8+i*2,32,2,3,i%2?"#ffffff":"#e2513a").r(33+i*2,32,2,3,i%2?"#ffffff":"#e2513a");
  p.r(19,20,16,10,K).r(20,21,14,8,"#fff6e0").r(22,23,4,4,K).r(23,24,2,2,"#8fd0f0").r(28,23,4,4,K).r(29,24,2,2,"#8fd0f0").r(26,24.4,2,1,K);
  return p.ol().cv()});
const sHut=()=>memo("hut",()=>{const p=Pix(50,54),st="#b9b2c8",rf="#6a48b0";
  p.r(35,9,5,11,"#8a8298").r(34,8,7,2.2,"#6a627a").e(25,40,17,11,st).r(8,42,34,9,st).sp(0,30,50,24,st,ramp(st)[2],.09,6).sp(0,30,50,24,st,ramp(st)[0],.06,8)
   .r(21,38,8,13,"#5e3a28").e(25,38,4,3.6,"#5e3a28",1).r(22,39,6,12,"#7a4e34").r(27,44,1,1.4,"#f2b632")
   .e(36,40,3.2,3.2,K,1).e(36,40,2.4,2.4,"#ffe08a",1).r(35.6,37.6,.8,4.8,K).r(33.6,39.6,4.8,.8,K)
   .t(25,2,2,31,48,31,rf).t(25,2,2,31,25,31,"#7c5cc8").e(25,31,23,3.4,"#5a3a9a",1).sp(0,0,50,31,rf,"#5a3a9a",.12,3).sp(0,0,50,31,"#7c5cc8",rf,.12,5)
   .r(24,7,2,2,"#f2b632").r(16,18,2,2,"#f2b632").r(32,22,2,2,"#f2b632");
  return p.ol().cv()});
const sEnt=i=>memo("ent"+i,()=>{let p;
  if(i===0){p=Pix(54,50);const r="#8f8490";
    p.e(13,37,11,11,"#857a88").e(41,37,11,11,"#857a88").e(27,30,24,18,r).e(27,18,13,9,"#9b909e").r(3,40,48,8,"#857a88")
     .sp(0,0,54,50,r,ramp(r)[2],.07,2).sp(0,0,54,50,"#857a88",ramp("#857a88")[2],.08,4).sp(0,0,54,50,r,ramp(r)[0],.04,6)
     .e(27,36,9,11,"#0f0a12",1).r(18,36,18,12,"#0f0a12").t(20,26.6,22,33,24,26.6,"#c9c0d0").t(28,25.6,30,31,32,25.6,"#c9c0d0").t(24,25.6,25.4,29,27,25.6,"#a89eb0")
     .t(5,47,8,36,11,47,"#5fe0e6").t(9,47,11.4,40,14,47,"#2aa8b4").t(6.4,45,8,38,8,45,"#c8fbff").t(42,47,45,37,48,47,"#5fe0e6").t(39,47,41,42,43,47,"#2aa8b4")}
  else if(i===1){p=Pix(54,90);const s="#8c94b6",R=ramp(s);
    p.r(27,2,1.2,6,K).t(28,2,35,4.4,28,7,"#e2513a").t(27,7,10,25,44,25,"#3f57c8").t(27,7,10,25,27,25,"#5a72e2")
     .r(16,24,22,50,s).r(16,24,3,50,R[0]).r(35,24,3,50,R[2]).r(11,33,32,4.4,"#a2aacb").r(11,30,4,3.4,"#a2aacb").r(19,30,4,3.4,"#a2aacb").r(27,30,4,3.4,"#a2aacb").r(35,30,4,3.4,"#a2aacb").r(39,30,4,3.4,"#a2aacb").r(11,37,32,1.2,R[2])
     .r(13,72,28,16,"#7c84a6").r(13,72,28,1.6,R[0]).r(13,72,3,16,"#8c94b6");
    for(let y=42;y<72;y+=6)for(let x=19;x<35;x+=8)p.r(x+((y/6)%2)*4,y,5,1,R[2]);
    p.r(23.6,43,6.8,10,K).e(27,43.4,3.4,3,K,1).r(24.6,44,4.8,9,"#ffd870").e(27,44.2,2.4,2.2,"#ffd870",1).r(26.6,41.6,.9,11.4,K)
     .r(24.4,60,5.2,6,K).r(25.4,61,3.2,4,"#ffd870").r(21,74,12,14,"#2c2244").e(27,74,6,4.6,"#2c2244",1).r(23,76,8,12,"#3e3060").e(27,76,4,3,"#3e3060",1).r(19,87,16,1.6,"#b6bcd6")}
  else if(i===2){p=Pix(54,46);const c="#4a3a44";
    p.e(27,31,12,15,"#0e1a16",1).r(15,31,24,15,"#0e1a16").e(21,41,6,3,"#2f6a52",1).e(32,43,7,3,"#3a7a5e",1).e(26,37,4,2,"#245442",1)
     .l(8,45,13,10,6.4,c,1).l(46,45,41,10,6.4,c,1).l(12,10,27,5.4,5.4,c,1).l(27,5.4,42,10,5.4,c,1).l(12,11,5,3.6,2.2,c,1).l(42,11,49,3.6,2.2,c,1).l(20,7,18,1.6,1.6,c).l(34,7,36,1.6,1.6,c)
     .e(5,45,3.4,1.6,c,1).e(49,45,3.4,1.6,c,1).l(27,7.6,27,13.6,1,K).e(27,17,3.2,3.8,"#b4ff9a",1).r(26,15.6,2,2.4,"#f4ffe0").r(25,13.4,4,1,K)
     .r(5.4,22,5.2,4.4,"#e8e4d8").r(6.4,26.2,3.2,1.6,"#e8e4d8").r(6.2,23.4,1.4,1.5,K).r(8.6,23.4,1.4,1.5,K)
     .sp(0,0,54,46,c,"#3f7a4e",.07,3)}
  else{p=Pix(86,80);const s="#a69bb6",R=ramp(s),t="#9a8fac",rf="#b0323e";
    p.r(42.4,1,1.2,6,K).t(43.6,1,50,3.4,43.6,6,"#f2b632").t(43,6,28,22,58,22,rf).t(43,6,28,22,43,22,"#d24e56").r(31,21,24,24,"#8c819e").r(31,21,3,24,"#9c91ae").r(52,21,3,24,"#74698a")
     .r(41,28,4.6,8,K).r(42,29,2.6,6,"#ffd870")
     .t(14,5,3,24,25,24,rf).t(14,5,3,24,14,24,"#d24e56").t(72,5,61,24,83,24,rf).t(72,5,61,24,72,24,"#d24e56")
     .r(5,26,18,52,t).r(5,26,3,52,ramp(t)[0]).r(20,26,3,52,ramp(t)[2]).r(63,26,18,52,t).r(63,26,3,52,ramp(t)[0]).r(78,26,3,52,ramp(t)[2]);
    for(let k=0;k<3;k++)p.r(5+k*7,23,4,4,t).r(63+k*7,23,4,4,t);
    p.r(23,42,40,36,s).r(23,42,40,2,R[0]);for(let k=0;k<5;k++)p.r(23+k*9,38,5,4.4,s);
    p.sp(0,0,86,80,s,R[2],.07,2).sp(0,0,86,80,t,ramp(t)[2],.07,4).sp(0,0,86,80,s,R[0],.04,6)
     .r(36,58,14,20,"#241a2c").e(43,58,7,6,"#241a2c",1).r(38,54,1,24,"#6a5f7a").r(42.5,53,1,25,"#6a5f7a").r(47,54,1,24,"#6a5f7a").r(36,63,14,1,"#6a5f7a").r(36,70,14,1,"#6a5f7a")
     .r(27,48,6,13,rf).t(27,61,30,65,33,61,rf).r(29,52,2,2,"#f2b632").r(53,48,6,13,rf).t(53,61,56,65,59,61,rf).r(55,52,2,2,"#f2b632")
     .r(11.6,38,4.8,8,K).r(12.6,39,2.8,6,"#ffd870").r(69.6,38,4.8,8,K).r(70.6,39,2.8,6,"#ffd870").r(11.6,56,4.8,8,K).r(12.6,57,2.8,6,"#ffd870").r(69.6,56,4.8,8,K).r(70.6,57,2.8,6,"#ffd870")}
  return p.ol().cv()});

/* ================= Donjons : thèmes, murs, sols, décors ================= */
const TH=[
  {fl:["#5a463c","#4e3c34","#66503f"],wall:["#7a5e4c","#93735c","#5a4336"],top:"#1e1618",top2:"#2a1f20",rim:"#4a3830",rim2:"#6a5244",rock:1,dark:"rgba(10,6,14,.8)",amb:"255,170,110"},
  {fl:["#4a5684","#3f4a76","#566396"],wall:["#6474aa","#7e8ec4","#48568a"],top:"#141830",top2:"#1c2240",rim:"#35407a",rim2:"#5664a0",slab:1,dark:"rgba(8,8,24,.78)",amb:"190,200,255"},
  {fl:["#3f5e46","#36533e","#4c6e52"],wall:["#40584a","#557060","#2c4034"],top:"#0c1812",top2:"#14241a",rim:"#28402e",rim2:"#3c5c44",puddle:"#2f6f68",dark:"rgba(4,12,10,.8)",amb:"150,255,170"},
  {fl:["#6a3a4e","#5a2e42","#7a465a"],wall:["#8a4e64","#a4647c","#683a4e"],top:"#1a0c14",top2:"#26121c",rim:"#4e2638",rim2:"#743c54",slab:1,dark:"rgba(14,4,10,.78)",amb:"255,190,130"}];
function wallT(c,X,Y,x,y,v,th){const[b,l,d]=th.wall;c.fillStyle=b;c.fillRect(X,Y,T,T);
  if(th.rock){for(let k=0;k<3;k++){const a=hsh(x,y,k+200),bb=hsh(x,y,k+230);c.fillStyle=a>.5?l:d;c.fillRect(X+((a*971)%12|0),Y+((bb*877)%13|0),3,2)}
    for(let r=0;r<3;r++)for(let px=0;px<T;px++){const ax=x*T+px,yy=Y+3+r*5+Math.round(Math.sin(ax*.33+r*2.1+y*1.3)*1.3);c.fillStyle=d;c.fillRect(X+px,yy,1,1);if(hsh(ax,y*4+r,203)<.4){c.fillStyle=l;c.fillRect(X+px,yy+1,1,1)}}}
  else{c.fillStyle=d;for(let r=0;r<4;r++){c.fillRect(X,Y+r*4+3,T,1);for(let bx=(r%2)*4;bx<T;bx+=8)c.fillRect(X+bx,Y+r*4,1,3)}
    for(let r=0;r<4;r++)for(let k=0;k<2;k++){const h0=hsh(x*2+k,y*4+r,280);if(h0<.2){c.fillStyle=l;c.fillRect(X+(r%2)*4+k*8+1,Y+r*4,Math.min(7,T-((r%2)*4+k*8+1)),3)}else if(h0>.86){c.fillStyle=d;c.fillRect(X+(r%2)*4+k*8+1,Y+r*4,Math.min(7,T-((r%2)*4+k*8+1)),3)}}
    if(th.puddle)for(let k=0;k<3;k++){const vx=X+1+((hsh(x,y,k+290)*13)|0),len=4+((hsh(x,y,k+295)*10)|0);c.fillStyle="#3f8a52";c.fillRect(vx,Y,1,len);c.fillStyle="#62b06a";c.fillRect(vx+1,Y+len-2,1,2);c.fillRect(vx-1,Y+((len/2)|0),1,1)}}
  if(v===2){c.fillStyle=l;c.fillRect(X,Y,T,2);c.fillStyle=th.rim2;c.fillRect(X,Y,T,1)}
  else{c.fillStyle="rgba(0,0,0,.16)";c.fillRect(X,Y+T-7,T,3);c.fillStyle="rgba(0,0,0,.32)";c.fillRect(X,Y+T-4,T,4)}}
function floorT(c,X,Y,x,y,v,th,at){const[b,b2,b3]=th.fl;
  if(th.slab){c.fillStyle=(x+y)%2?b:b2;c.fillRect(X,Y,T,T);c.fillStyle="rgba(255,255,255,.08)";c.fillRect(X,Y,T,1);c.fillRect(X,Y,1,T);c.fillStyle="rgba(0,0,0,.18)";c.fillRect(X,Y+T-1,T,1);c.fillRect(X+T-1,Y,1,T)}
  else{c.fillStyle=b;c.fillRect(X,Y,T,T);for(let k=0;k<7;k++){const a=hsh(x,y,k+300),bb=hsh(x,y,k+340);c.fillStyle=a>.55?b3:b2;c.fillRect(X+((a*971)%13|0),Y+((bb*877)%14|0),2+((bb*31)%3|0),1+((a*17)%2|0))}}
  if(v===1&&hsh(x,y,390)<.26){for(let k=0;k<3;k++){const px=X+2+((hsh(x,y,k+391)*11)|0),py=Y+3+((hsh(x,y,k+395)*10)|0);c.fillStyle="rgba(0,0,0,.3)";c.fillRect(px,py+1,2,1);c.fillStyle=th.slab?"rgba(255,255,255,.2)":b3;c.fillRect(px,py,2,1);c.fillStyle="rgba(255,255,255,.16)";c.fillRect(px,py,1,1)}}
  if(v===1&&th.rock&&hsh(x,y,399)<.05){c.fillStyle="#e8e0d0";c.fillRect(X+5,Y+8,5,1);c.fillRect(X+4,Y+7,1,3);c.fillRect(X+10,Y+7,1,3)}
  if(hsh(x,y,377)<.1){c.fillStyle="rgba(0,0,0,.26)";const px=X+3+((hsh(x,y,378)*8)|0),py=Y+3+((hsh(x,y,379)*8)|0);c.fillRect(px,py,2,1);c.fillRect(px+2,py+1,2,1);c.fillRect(px+3,py+2,1,2)}
  if(th.puddle&&v===1&&hsh(x,y,380)<.16){disc(c,X+8,Y+9,5,th.puddle,2.6);c.fillStyle="#7ad0c0";c.fillRect(X+5,Y+8,3,1)}
  if(th.rock&&v===1&&hsh(x,y,381)<.1){c.fillStyle=b3;c.fillRect(X+5,Y+9,3,2);c.fillStyle="#8a705c";c.fillRect(X+5,Y+9,2,1)}
  const up=at(x,y-1);if(up===2||up===3){c.fillStyle="rgba(0,0,0,.32)";c.fillRect(X,Y,T,3);c.fillStyle="rgba(0,0,0,.15)";c.fillRect(X,Y+3,T,2)}
  if(at(x-1,y)===0){c.fillStyle="rgba(0,0,0,.2)";c.fillRect(X,Y,2,T)}
  if(v===5){c.fillStyle="rgba(0,0,0,.34)";c.fillRect(X,Y,T,T);c.fillStyle=th.wall[2];c.fillRect(X,Y,2,T);c.fillRect(X+T-2,Y,2,T);c.fillStyle=th.wall[1];c.fillRect(X+2,Y,1,T);
    if(at(x,y-1)!==5){c.fillStyle=th.wall[2];c.fillRect(X,Y,T,2);c.fillRect(X+2,Y+2,3,2);c.fillRect(X+T-5,Y+2,3,2);c.fillRect(X+2,Y+4,1,2);c.fillRect(X+T-3,Y+4,1,2)}}
  if(v===6){for(let k=0;k<5;k++){c.fillStyle=mix(th.fl[2],"#fff4cc",.12+k*.13);c.fillRect(X+13-k*3,Y+1,3,T-2);c.fillStyle="rgba(0,0,0,.25)";c.fillRect(X+13-k*3,Y+1,1,T-2)}c.fillStyle="#fff4cc";c.fillRect(X,Y+1,2,T-2)}}
function wallDeco(c,i,X,Y,v){ /* motif sur deux tuiles de mur (16 x 32) */
  if(i===0){const col=v===2?["#ff8ad0","#c84a98","#ffe0f4"]:["#5fe0e6","#2aa8b4","#c8fbff"];tri(c,X+2,Y+32,X+5,Y+18,X+8,Y+32,col[0]);tri(c,X+7,Y+32,X+10,Y+22,X+13,Y+32,col[1]);tri(c,X+3,Y+30,X+5,Y+20,X+5,Y+30,col[2]);tri(c,X+11,Y+32,X+13,Y+26,X+15,Y+32,col[0])}
  else if(i===1){if(v===1){c.fillStyle="#4a2e1c";c.fillRect(X+1,Y+6,14,24);const bk=["#e2513a","#f2b632","#3f9a8a","#c9a8ff","#eef0ff","#5fe0e6"];for(let r=0;r<3;r++){c.fillStyle="#2c1a10";c.fillRect(X+2,Y+8+r*7,12,6);for(let k=0;k<6;k++){c.fillStyle=bk[(hsh(X+k,Y+r,2)*6)|0];c.fillRect(X+2+k*2,Y+9+r*7+((hsh(X+k,Y+r,3)*2)|0),2,5)}}}
    else{c.fillStyle="#232a52";c.fillRect(X+3,Y+7,10,21);disc(c,X+8,Y+8,5,"#232a52");const sk=["#3a1468","#86247e","#e25a72","#f99a5e","#ffd06a"];for(let k=0;k<19;k++){c.fillStyle=sk[Math.min(4,(k/4)|0)];c.fillRect(X+4,Y+8+k,8,1)}disc(c,X+8,Y+8,4,"#3a1468");disc(c,X+8,Y+23,3,"#fff0a8");c.fillStyle="#232a52";c.fillRect(X+7,Y+4,2,24);c.fillRect(X+3,Y+17,10,1)}}
  else if(i===2){if(v===1){[[4,29],[9,30],[13,28]].forEach(([dx,dy],k)=>{c.fillStyle="#d8ffd0";c.fillRect(X+dx,Y+dy-1,1,3);disc(c,X+dx+.5,Y+dy-2,2.4,k%2?"#62e08a":"#9dff8a",1.6);c.fillStyle="#f4ffe0";c.fillRect(X+dx,Y+dy-3,1,1)})}
    else{c.fillStyle="#3f8a52";for(let k=0;k<4;k++){const vx=X+2+k*4,len=14+((hsh(X,k,7)*14)|0);c.fillRect(vx,Y+2,1,len);c.fillStyle=k%2?"#62b06a":"#3f8a52";c.fillRect(vx-1,Y+8+k*3,3,1);c.fillRect(vx-1,Y+2+len,3,2)}if(v===2){c.fillStyle="#e8e4d8";c.fillRect(X+5,Y+14,6,5);c.fillRect(X+6,Y+19,4,2);c.fillStyle=K;c.fillRect(X+6,Y+16,1,2);c.fillRect(X+9,Y+16,1,2)}}}
  else{if(v===2){c.fillStyle="#2a1420";c.fillRect(X+3,Y+6,10,22);disc(c,X+8,Y+7,5,"#2a1420");["#e2513a","#f2b632","#3f57c8","#8a4fc4"].forEach((col,k)=>{c.fillStyle=col;c.fillRect(X+4+k*2,Y+5+(k===0||k===3?3:0),2,22-(k===0||k===3?3:0))});c.fillStyle="#2a1420";c.fillRect(X+3,Y+15,10,1);c.fillRect(X+7,Y+3,2,25)}
    else{const col=v?"#3f57c8":"#b0323e";c.fillStyle="#f2b632";c.fillRect(X+2,Y+4,12,2);c.fillStyle=col;c.fillRect(X+3,Y+6,10,18);tri(c,X+3,Y+24,X+8,Y+29,X+13,Y+24,col);c.fillStyle="#f2b632";c.fillRect(X+3,Y+6,1,18);c.fillRect(X+12,Y+6,1,18);tri(c,X+5,Y+16,X+8,Y+10,X+11,Y+16,"#f2b632");c.fillRect(X+5,Y+16,6,2)}}}
const propSpr=(i,v)=>memo("prop"+i+v,()=>{const p=Pix(18,24);
  if(i===0){if(v)p.e(9,19,7,3.6,"#857a88").t(5,19,8,7,11,19,"#5fe0e6").t(9,19,12,11,14,19,"#2aa8b4").t(6,18,8,9,8,18,"#c8fbff");else p.t(3,22,8,3,13,22,"#93735c").t(3,22,8,3,8,22,"#a8866a").t(10,22,13.4,12,16,22,"#7a5e4c")}
  else if(i===1||i===3){const s=i===1?"#8e9cd0":"#b08a9a";if(v){p.r(5,17,8,5,"#5a4632").r(4,15.6,10,2,"#3a2c20").e(9,15,4.4,1.8,"#2a1c14",1).t(6,15,9,6,12,15,"#e2513a").t(7.4,15,9,9,10.6,15,"#ffd24a")}
    else p.r(4,19,10,3,ramp(s)[2]).r(5.4,5,7.2,14,s).r(5.4,5,1.6,14,ramp(s)[0]).r(11,5,1.6,14,ramp(s)[2]).r(3.6,2,10.8,3.2,s).r(3.6,2,10.8,1,ramp(s)[0])}
  else{if(v)p.l(5,22,4,8,1.2,"#6a9a5a").l(9,22,9.6,5,1.2,"#6a9a5a").l(13,22,14,10,1.2,"#6a9a5a").e(4,7,1.4,2.4,"#7a4a2a").e(9.6,4,1.4,2.4,"#7a4a2a").e(14,9,1.4,2.4,"#7a4a2a");
    else p.e(9,18.4,6.6,3.8,"#6a4a34").e(9,15.6,5.6,2.6,"#8a6444").r(4,20,2,1.6,"#f4ffe0").e(5,18.6,2.6,1.8,"#9dff8a").r(13,20,1.6,1.6,"#f4ffe0").e(13.8,18.8,2.2,1.6,"#62e08a")}
  return p.ol().cv()});
const chestSpr=open=>memo("chest"+open,()=>{const p=Pix(18,18),w="#8a5a2b";
  if(open)p.r(3,3,12,5,"#6e4420").r(3,3,12,1.4,"#f2b632").r(3,8,12,2.4,"#fff2a8").r(5,7,2,2,"#ffe14a").r(9,6.6,2.4,2.4,"#ffffff").r(12,7.4,1.6,1.6,"#ffe14a");
  else p.e(9,8,6,3.6,"#a06a34").r(3,7.6,12,1.4,"#f2b632");
  p.r(3,10,12,6,w).r(3,10,1.4,6,ramp(w)[0]).r(13.6,10,1.4,6,ramp(w)[2]).r(3,12.4,12,1.3,"#f2b632").r(8,11,2,3.4,"#ffe14a").r(8.6,12,.8,1.2,K);return p.ol().cv()});
function flame(g,x,y,f){g.fillStyle="#e2513a";if(f===0){g.fillRect(x-2,y-2,4,5);g.fillRect(x-1,y-4,2,2)}else if(f===1){g.fillRect(x-2,y-1,4,4);g.fillRect(x-1,y-4,3,3)}else{g.fillRect(x-2,y-2,4,5);g.fillRect(x,y-5,1,3)}
  g.fillStyle="#ffb03a";g.fillRect(x-1,y-2+(f===1?1:0),2,4);g.fillStyle="#fff2a8";g.fillRect(x-1+(f===2?1:0),y,1,2)}

/* ================= Fonds de combat et écran titre ================= */
const SKY=["#150c38","#221050","#3a1468","#5c1a78","#86247e","#b8367c","#e25a72","#f78a62","#fdba68","#ffe08a"];
function bands(g,x,y,w,h,cols,pw){for(let j=0;j<h;j++){const k=Math.pow(j/h,pw||1)*(cols.length-1),i=Math.floor(k),f=k-i,c0=cols[Math.min(cols.length-1,i)],c1=cols[Math.min(cols.length-1,i+1)];g.fillStyle=f>.72?c1:c0;g.fillRect(x,y+j,w,1);if(f>.3&&f<=.72&&c1!==c0){g.fillStyle=c1;for(let px=f>.52?(j&1):(j&1)*2;px<w;px+=f>.52?2:4)g.fillRect(x+px,y+j,1,1)}}}
function sunset(g,x,y,w,h,t){bands(g,x,y,w,h,SKY.slice(1),1.2);const r=Math.min(w,h)*.3,sx=x+w/2,sy=y+h-r*.25;
  for(let j=-Math.ceil(r);j<=r;j++){const yy=Math.round(sy+j);if(yy>=y+h||yy<y)continue;if(j>-r*.1&&(((j+Math.floor(t/160))%6)+6)%6<2)continue;const hw=Math.round(Math.sqrt(r*r-j*j));g.fillStyle=j<-r*.35?"#fff4b8":j<r*.15?"#ffd76a":"#ff9a5c";g.fillRect(Math.round(sx-hw),yy,hw*2,1)}}
function battleBg(i,w,h,fy){return mk(w,h,g=>{
  if(i===0){bands(g,0,0,w,fy,["#120c12","#1a1216","#24181c","#302024"]);
    for(let k=0;k<7;k++)disc(g,hsh(k,1,5)*w,fy-2-hsh(k,2,5)*8,16+hsh(k,3,5)*24,k%2?"#281c20":"#2e2024",8+hsh(k,4,5)*14);
    for(let x=-2;x<w;x+=6+((hsh(x,0,6)*6)|0)){const len=6+hsh(x,1,6)*fy*.3;tri(g,x,0,x+7,0,x+3.5,len,"#2c2024");tri(g,x,0,x+2.4,0,x+3,len*.8,"#44323a")}
    for(let k=0;k<9;k++){const x=hsh(k,5,21)*w,hh=10+hsh(k,6,21)*fy*.22;tri(g,x-5-hh*.12,fy+1,x,fy-hh,x+5+hh*.12,fy+1,k%2?"#34252a":"#3c2a2e");tri(g,x-5-hh*.12,fy+1,x,fy-hh,x-1,fy+1,"#4a363a")}
    g.globalAlpha=.04;for(let k=0;k<6;k++)disc(g,w*.5,fy-4,w*(.3+k*.09),"#5fe0e6",fy*(.05+k*.03));g.globalAlpha=1;
    const cr=(x,y,hh,a,b)=>{tri(g,x-hh*.3,y,x,y-hh,x+hh*.3,y,a);tri(g,x-hh*.3,y,x,y-hh,x-hh*.04,y,b)};
    g.globalAlpha=.14;disc(g,w*.1,fy-8,30,"#5fe0e6");disc(g,w*.9,fy-6,26,"#5fe0e6");g.globalAlpha=1;
    cr(w*.06,fy+3,22,"#2aa8b4","#5fe0e6");cr(w*.13,fy+4,32,"#5fe0e6","#c8fbff");cr(w*.2,fy+3,14,"#2aa8b4","#5fe0e6");cr(w*.86,fy+3,18,"#2aa8b4","#5fe0e6");cr(w*.93,fy+4,28,"#5fe0e6","#c8fbff");
    bands(g,0,fy,w,h-fy,["#66503f","#5a463c","#4e3c34","#3e2f2a"],.7);g.fillStyle="#7a6050";g.fillRect(0,fy,w,1);
    for(let k=0;k<40;k++){g.fillStyle=k%2?"#3e2f2a":"#75604e";g.fillRect((hsh(k,7,8)*w)|0,fy+3+((hsh(k,8,8)*(h-fy-4))|0),2+((hsh(k,9,8)*3)|0),1)}}
  else if(i===1){g.fillStyle="#353e6c";g.fillRect(0,0,w,fy);g.fillStyle="#272e54";for(let y=0;y<fy;y+=8){g.fillRect(0,y+7,w,1);for(let x=((y/8)%2)*8;x<w;x+=16)g.fillRect(x,y,1,7)}
    const ww=Math.round(Math.min(w*.36,fy*.62)),wh=Math.round(fy*.5),wx=Math.round(w*.52-ww/2),r=Math.round(ww/2),wy=Math.round(fy*.1)+r;
    g.fillStyle="#141830";g.fillRect(wx-3,wy,ww+6,wh+3);disc(g,wx+r,wy,r+3,"#141830");
    g.drawImage(mk(ww,wh+r,q=>{sunset(q,0,0,ww,wh+r,0);for(let x=0;x<ww;x++){const hg=5+3*Math.sin(x*.3)+2*Math.sin(x*.9+1);q.fillStyle="#3a1258";q.fillRect(x,wh+r-Math.round(hg),1,Math.round(hg))}
      for(let j=0;j<r;j++){const hw=Math.sqrt(Math.max(0,r*r-(r-j-.5)*(r-j-.5)));q.clearRect(0,j,Math.round(r-hw),1);q.clearRect(Math.round(r+hw),j,ww,1)}}),wx,wy-r);
    g.fillStyle="#141830";g.fillRect(wx+r-1,wy-r,2,wh+r);g.fillRect(wx,wy+Math.round(wh*.4),ww,2);
    g.globalAlpha=.1;tri(g,wx,wy+wh,wx+ww,wy+wh,wx+ww+w*.16,h,"#ffb070");tri(g,wx,wy+wh,wx-w*.16,h,wx+ww+w*.16,h,"#ffb070");g.globalAlpha=1;
    for(const cx of[Math.round(w*.08),Math.round(w*.9)]){g.fillStyle="#56639c";g.fillRect(cx-6,0,12,fy);g.fillStyle="#7080bc";g.fillRect(cx-6,0,3,fy);g.fillStyle="#3c4878";g.fillRect(cx+3,0,3,fy);g.fillStyle="#7080bc";g.fillRect(cx-9,fy-6,18,6);g.fillRect(cx-9,0,18,5)}
    for(let r=0;r<7;r++){const y0=fy+Math.round((h-fy)*Math.pow(r/7,1.5)),y1=fy+Math.round((h-fy)*Math.pow((r+1)/7,1.5)),tw=14+r*7;const km=Math.ceil(w/2/tw)+1;for(let k=-km;k<km;k++){g.fillStyle=((k+r)%2+2)%2?"#4a5684":"#39426e";g.fillRect(Math.round(w/2+k*tw),y0,tw,y1-y0)}}
    g.fillStyle="#6474aa";g.fillRect(0,fy,w,1)}
  else if(i===2){bands(g,0,0,w,fy,["#081416","#0c1e20","#11302e","#184440","#226052"]);
    g.globalAlpha=.12;disc(g,w*.74,fy*.3,Math.min(w,fy)*.26,"#eaf6c8");g.globalAlpha=1;disc(g,w*.74,fy*.3,Math.min(w,fy)*.15,"#eaf6c8");disc(g,w*.74-4,fy*.3-3,3,"#cfdcaa");disc(g,w*.74+6,fy*.3+5,2,"#cfdcaa");
    for(let k=0;k<6;k++){const x=Math.round(hsh(k,1,11)*w),hh=fy*(.35+hsh(k,2,11)*.4),c="#0a1a18";g.fillStyle=c;g.fillRect(x,fy-Math.round(hh),4,Math.round(hh));tri(g,x+2,fy-hh*.7,x-12,fy-hh*.98,x+2,fy-hh*.62,c);tri(g,x+2,fy-hh*.5,x+16,fy-hh*.86,x+2,fy-hh*.44,c);tri(g,x,fy-hh,x+2,fy-hh-9,x+4,fy-hh,c)}
    g.globalAlpha=.1;for(let k=0;k<4;k++){g.fillStyle="#bfffd8";g.fillRect(0,fy-16+k*5,w,3)}g.globalAlpha=1;
    bands(g,0,fy,w,h-fy,["#226052","#1e4e46","#183e3a","#102c2a"],.8);
    for(let k=0;k<26;k++){g.fillStyle=k%3?"#3a7a6a":"#5aa88c";g.fillRect((hsh(k,3,12)*w)|0,fy+2+((hsh(k,4,12)*(h-fy-3))|0),4+((hsh(k,5,12)*8)|0),1)}
    for(let k=0;k<5;k++){const x=hsh(k,6,13)*w,y=fy+6+hsh(k,7,13)*(h-fy-10);disc(g,x,y,5,"#3f8a4a",2);g.fillStyle="#183e3a";g.fillRect(Math.round(x),Math.round(y),3,1)}}
  else{g.fillStyle="#36182a";g.fillRect(0,0,w,fy);g.fillStyle="#2a1220";for(let y=0;y<fy;y+=8){g.fillRect(0,y+7,w,1);for(let x=((y/8)%2)*8;x<w;x+=16)g.fillRect(x,y,1,7)}
    for(const cx of[w*.3,w*.5,w*.7]){const ww=Math.max(10,Math.round(w*.09)),x0=Math.round(cx-ww/2),y0=Math.round(fy*.16),hh=Math.round(fy*.5);g.globalAlpha=.16;disc(g,cx,y0+hh/2,ww*1.5,"#ffc878",hh*.8);g.globalAlpha=1;
      g.fillStyle="#1a0c14";g.fillRect(x0-2,y0-2,ww+4,hh+4);disc(g,cx,y0,ww/2+2,"#1a0c14");const cs=["#e2513a","#f2b632","#3f57c8","#8a4fc4","#3f9a8a"];
      for(let k=0;k<ww;k++){g.fillStyle=cs[((k/Math.max(2,ww/5))|0)%5];g.fillRect(x0+k,y0,1,hh)}disc(g,cx,y0,ww/2,"#f2b632");g.fillStyle="#1a0c14";g.fillRect(x0,y0+Math.round(hh*.45),ww,1);g.fillRect(Math.round(cx),y0-Math.round(ww/2),1,hh+Math.round(ww/2))}
    for(const cx of[w*.12,w*.88]){const x0=Math.round(cx-8);g.fillStyle="#f2b632";g.fillRect(x0-1,Math.round(fy*.12),18,2);g.fillStyle="#b0323e";g.fillRect(x0,Math.round(fy*.12)+2,16,Math.round(fy*.5));tri(g,x0,fy*.62+2,x0+8,fy*.62+11,x0+16,fy*.62+2,"#b0323e");g.fillStyle="#f2b632";g.fillRect(x0,Math.round(fy*.12)+2,1,Math.round(fy*.5));g.fillRect(x0+15,Math.round(fy*.12)+2,1,Math.round(fy*.5));tri(g,x0+4,fy*.4,x0+8,fy*.3,x0+12,fy*.4,"#f2b632");g.fillRect(x0+4,Math.round(fy*.4),8,3)}
    g.fillStyle="#c99a3a";g.fillRect(0,fy-12,w,2);bands(g,0,fy,w,h-fy,["#3a1c2c","#301626","#261020"],.8);
    tri(g,w*.5-w*.16,fy,w*.5+w*.16,fy,w*.5+w*.42,h,"#a8323e");tri(g,w*.5-w*.16,fy,w*.5-w*.42,h,w*.5+w*.42,h,"#a8323e");
    for(let j=fy;j<h;j++){const k=(j-fy)/(h-fy),hw=w*(.16+.26*k);g.fillStyle="#f2b632";g.fillRect(Math.round(w*.5-hw),j,2,1);g.fillRect(Math.round(w*.5+hw)-2,j,2,1)}
    g.fillStyle="#5a2e42";g.fillRect(0,fy,w,1)}})}
function drawTitle(g,w,h,t){const hz=Math.round(h*.6);g.drawImage(memo("sky"+w+"x"+hz,()=>mk(w,hz,q=>bands(q,0,0,w,hz,SKY,1.25))),0,0);
  for(let i=0;i<46;i++){const tw=Math.sin(t/500+i*1.7);if(tw>-.4){g.fillStyle=tw>.6?"#ffffff":"#d8c8ff";g.fillRect((hsh(i,1,9)*w)|0,(hsh(i,2,9)*hz*.5)|0,1,1)}}
  const sr=Math.round(Math.min(w,hz)*.27),sx=Math.round(w/2),sy=hz-Math.round(sr*.85);
  for(let j=-sr;j<=sr;j++){const yy=sy+j;if(yy>=hz)break;if(j>-sr*.12&&(((j+Math.floor(t/180))%7)+7)%7<(j>sr*.4?3:2))continue;const hw=Math.round(Math.sqrt(sr*sr-j*j));g.fillStyle=j<-sr*.35?"#fff4b8":j<sr*.2?"#ffd76a":"#ff9a5c";g.fillRect(sx-hw,yy,hw*2,1)}
  const ridge=(base,amp,seed,col)=>{g.fillStyle=col;for(let x=0;x<w;x++){const hg=base+amp*(.55*Math.sin(x*.045+seed)+.3*Math.sin(x*.11+seed*2.3)+.15*Math.sin(x*.27+seed*5))+hsh(x,seed*10,3)*1.5;g.fillRect(x,Math.round(hz-hg),1,Math.round(hg)+1)}};
  ridge(hz*.12,hz*.05,1.3,"#5a1c6e");ridge(hz*.065,hz*.04,4.1,"#3a1258");
  const cx=Math.round(w*.8),cb=hz-Math.round(hz*.07),cc="#2a0c48";g.fillStyle=cc;g.fillRect(cx-14,cb-16,28,18);g.fillRect(cx-18,cb-26,8,28);g.fillRect(cx+10,cb-26,8,28);g.fillRect(cx-5,cb-30,10,16);
  tri(g,cx-19,cb-26,cx-14,cb-36,cx-9,cb-26,cc);tri(g,cx+9,cb-26,cx+14,cb-36,cx+19,cb-26,cc);tri(g,cx-6,cb-30,cx,cb-40,cx+6,cb-30,cc);g.fillStyle="#ffd76a";g.fillRect(cx-15,cb-18,2,3);g.fillRect(cx+13,cb-18,2,3);g.fillRect(cx-1,cb-24,2,3);g.fillRect(cx-3,cb-8,6,8);
  const tx=Math.round(w*.16),tb=hz-Math.round(hz*.06);g.fillStyle=cc;g.fillRect(tx-4,tb-30,8,32);tri(g,tx-6,tb-30,tx,tb-42,tx+6,tb-30,cc);g.fillStyle="#ffd76a";g.fillRect(tx-1,tb-24,2,3);
  g.drawImage(memo("lac"+w+"x"+h,()=>mk(w,h-hz,q=>{bands(q,0,0,w,h-hz,["#f78a62","#e25a72","#b8367c","#86247e","#5c1a78","#3a1468","#221050","#150c38"],.8);q.fillStyle="rgba(26,10,56,.3)";q.fillRect(0,0,w,h-hz)})),0,hz);
  for(let j=hz+1;j<h*.9;j+=2){const k=(j-hz)/(h-hz),hw=Math.round(sr*(.8-k*.5)+Math.sin(t/300+j)*2);if(hw>0){g.fillStyle=k<.3?"#ffe08a":"#ffb46a";g.globalAlpha=.8-k*.6;g.fillRect(sx-hw,j,hw*2,1)}}g.globalAlpha=1;
  for(let i=0;i<30;i++){const y=hz+3+((hsh(i,3,14)*(h-hz)*.5)|0),x=((hsh(i,4,14)*w+t/90*(i%2?1:-1))%w+w)%w;g.fillStyle="rgba(255,226,210,.4)";g.fillRect(x|0,y,3+((hsh(i,5,14)*6)|0),1)}
  const gy=Math.round(h*.84),top=x=>(h-gy)+Math.round(18*Math.exp(-Math.pow((x-w*.26)/(w*.24),2))+4*Math.sin(x*.07)+hsh(x,5,16)*2);g.fillStyle="#140828";for(let x=0;x<w;x++){const hg=top(x);g.fillRect(x,h-hg,1,hg)}
  const s=Math.max(2,Math.round(Math.min(w,h*.55)/70)),hx=Math.round(w*.26-8*s);g.drawImage(HERO[1][0],hx,h-top(Math.round(w*.26))-15*s+1,16*s,16*s);
  for(let i=0;i<10;i++){const a=t/900+i*2.1,x=w*(.1+.8*hsh(i,6,17))+Math.sin(a)*8,y=h*(.62+.3*hsh(i,7,17))+Math.cos(a*1.3)*5;if(Math.sin(t/260+i*3)>0){g.fillStyle="#fff2a8";g.fillRect(x|0,y|0,1,1)}}}
