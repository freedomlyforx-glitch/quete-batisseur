
/* ================= Haute définition =================
   Tout le jeu compte en "unités" : une case de la carte fait 16 unités. Une image de img/ a 4 pixels par unité, et la
   toile est réglée sur la finesse de l'écran (ECH pixels par unité) : les images gardent donc tous leurs détails.
   D() dessine indifféremment une image fine ({im,width,height}) ou un petit dessin du code (repli quand une image manque). */
const DEN=4;let ECH=4;
const D=(g,s,x,y,w,h)=>{g.imageSmoothingEnabled=!!s.im;g.drawImage(s.im||s,x,y,w==null?s.width:w,h==null?s.height:h)};
const mkHD=(w,h,f,k)=>{k=k||ECH;const c=mk(w*k,h*k);const g=c.getContext("2d");g.setTransform(k,0,0,k,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";if(f)f(g,c);return{im:c,iw:c.width,ih:c.height,width:w,height:h}};
// ombre ronde et douce sous un personnage ou un objet
const ombre=(g,x,y,r,a)=>{g.save();g.translate(x,y);g.scale(1,.42);const q=g.createRadialGradient(0,0,r*.2,0,0,r);q.addColorStop(0,"rgba(8,4,20,"+(a||.5)+")");q.addColorStop(.7,"rgba(8,4,20,"+(a||.5)*.6+")");q.addColorStop(1,"rgba(8,4,20,0)");g.fillStyle=q;g.fillRect(-r,-r,r*2,r*2);g.restore()};
// une image tenue dans une boîte, posée au sol, centrée en x
const pose=(g,s,x,y,mw,mh)=>{const k=Math.min(mw/s.width,mh/s.height),w=s.width*k,h=s.height*k;D(g,s,x-w/2,y-h,w,h);return[w,h]};
// petits repères au-dessus des personnages et des donjons, tracés finement
const REP={
  bang(g){g.beginPath();g.moveTo(-2.1,-9.5);g.lineTo(2.1,-9.5);g.lineTo(1.1,-2.8);g.lineTo(-1.1,-2.8);g.closePath();g.moveTo(1.5,0);g.arc(0,0,1.5,0,7)},
  arrow(g){g.beginPath();g.moveTo(-1.8,-9);g.lineTo(1.8,-9);g.lineTo(1.8,-4.6);g.lineTo(5,-4.6);g.lineTo(0,1);g.lineTo(-5,-4.6);g.lineTo(-1.8,-4.6);g.closePath()},
  flag(g){g.beginPath();g.moveTo(-3.6,1);g.lineTo(-3.6,-10.5);g.lineTo(-2.4,-10.5);g.quadraticCurveTo(1,-12,5.4,-9.6);g.lineTo(3.6,-7.2);g.lineTo(5.4,-4.6);g.quadraticCurveTo(1,-6.6,-2.4,-5);g.lineTo(-2.4,1);g.closePath()}};
function repere(g,k,x,y){g.save();g.translate(x,y);g.lineJoin="round";g.lineCap="round";
  if(k==="lock"){g.strokeStyle="#1b1124";g.lineWidth=4;g.beginPath();g.arc(0,-6,2.9,Math.PI,0);g.stroke();g.strokeStyle="#e8ecff";g.lineWidth=1.7;g.stroke();
    g.fillStyle="#1b1124";g.fillRect(-5.7,-6.7,11.4,9.4);const q=g.createLinearGradient(0,-6,0,2);q.addColorStop(0,"#ffe58a");q.addColorStop(1,"#e09a22");g.fillStyle=q;g.fillRect(-4.8,-5.8,9.6,7.6);
    g.fillStyle="#1b1124";g.beginPath();g.arc(0,-2.8,1.2,0,7);g.fill();g.fillRect(-.6,-2.6,1.2,2.8);g.restore();return}
  REP[k](g);g.strokeStyle="#1b1124";g.lineWidth=2.4;g.stroke();const q=g.createLinearGradient(0,-10,0,1);q.addColorStop(0,"#fff2a8");q.addColorStop(1,"#f2a01e");g.fillStyle=q;g.fill();g.restore()}
// un nombre qui saute (dégâts), écrit avec la police des titres
function grandNombre(g,s,x,y,col){g.save();g.font='800 20px "Titre QB",Georgia,serif';g.textAlign="center";g.textBaseline="middle";g.lineJoin="round";g.lineWidth=4.5;g.strokeStyle="#1b1124";g.strokeText(s,x,y);g.fillStyle=col;g.fillText(s,x,y);g.restore()}

/* ---------- donjons : sols, murs et objets fins ---------- */
// objets posés dans les salles : [premier, second] pour chaque donjon ; le second des donjons 2 et 4 éclaire
const OBJD=[["cristaux","stalagmites"],["bibliotheque","brasero"],["champignons","souche"],["statue","brasero"]];
const TAID={cristaux:[17,19],stalagmites:[16,21],bibliotheque:[19,25],brasero:[14,23],champignons:[17,18],souche:[17,15],statue:[15,27]};
// décor accroché aux murs, trois sortes par donjon
const MURD=[["cristaux","cristaux","champignons"],["vitrail","bibliotheque","vitrail"],["champignons","champignons","champignons"],["banniere","banniere","vitrail"]];
const DJIMG=["donjons","torche","cristaux","stalagmites","bibliotheque","brasero","champignons","souche","statue","vitrail","banniere"];
const donjonPret=()=>DJIMG.every(n=>img(n));
function cuireDonjon(m){const{w:W,h:H,g,i}=m,A=img("donjons"),at=(x,y)=>(g[y]&&g[y][x])||0,sol=v=>v===1||v===5||v===6,k=Math.min(DEN,ECH);
  // une case de texture couvre 4 cases de carte, prise à la bonne place pour que le motif continue de l'une à l'autre
  const tex=(c,x,y,mur)=>{const q=A.ih/2/4,sx=i*q*4+(x%4)*q,sy=(mur?q*4:0)+(y%4)*q;c.drawImage(A.im,sx,sy,q,q,x*T,y*T,T+.02,T+.02)};
  return mkHD(W*T,H*T,c=>{c.fillStyle=m.th.top;c.fillRect(0,0,W*T,H*T);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const v=g[y][x];if(!v)continue;const X=x*T,Y=y*T;
      if(sol(v))tex(c,x,y,0);
      else{let r=v===2?y:y-1;const q=A.ih/8;c.drawImage(A.im,i*q*4+(x%4)*q,q*4+((r*2+(v===3?1:0))%4)*q,q,q,X,Y,T+.02,T+.02);
        const lg=c.createLinearGradient(0,Y-(v===3?T:0),0,Y+(v===3?T:T*2));lg.addColorStop(0,"rgba(6,4,18,.5)");lg.addColorStop(.35,"rgba(6,4,18,.06)");lg.addColorStop(1,"rgba(6,4,18,.34)");c.fillStyle=lg;c.fillRect(X,Y,T+.02,T+.02)}}
    // ombres : au pied des murs du haut, et sur les côtés des salles
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const v=g[y][x],X=x*T,Y=y*T;if(!sol(v))continue;
      const bord=(x0,y0,x1,y1,a,rx,ry,rw,rh)=>{const q=c.createLinearGradient(x0,y0,x1,y1);q.addColorStop(0,"rgba(4,2,14,"+a+")");q.addColorStop(1,"rgba(4,2,14,0)");c.fillStyle=q;c.fillRect(rx,ry,rw,rh)};
      if(at(x,y-1)===3)bord(0,Y,0,Y+12,.62,X,Y,T+.02,12);if(!at(x-1,y))bord(X,0,X+7,0,.55,X,Y,7,T+.02);if(!at(x+1,y))bord(X+T,0,X+T-7,0,.55,X+T-7,Y,7,T+.02);if(!at(x,y+1))bord(0,Y+T,0,Y+T-6,.55,X,Y+T-6,T+.02,6)}
    // arête claire en haut des murs, pour détacher la salle du noir
    c.fillStyle=m.th.rim2;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const v=g[y][x],X=x*T,Y=y*T;if(v===2&&!at(x,y-1)){c.fillRect(X-.02,Y-1.4,T+.04,1.8)}
      if(v&&!at(x-1,y))c.fillRect(X-1.4,Y-.02,1.6,T+.04);if(v&&!at(x+1,y))c.fillRect(X+T-.2,Y-.02,1.6,T+.04);if(sol(v)&&!at(x,y+1))c.fillRect(X-1.4,Y+T-.2,T+2.8,1.6)}
    // tapis des salles de la tour et du château
    if(i===1||i===3)for(const[ox,oy]of m.rooms){const X=(ox+2)*T+2,Y=(oy+4)*T+3,w=60,h=27;c.fillStyle="rgba(4,2,14,.45)";c.fillRect(X-1,Y+1,w+2,h+2);
      const q=c.createLinearGradient(0,Y,0,Y+h);q.addColorStop(0,i===1?"#3a4fc0":"#b02a3c");q.addColorStop(1,i===1?"#26348c":"#7c1a2c");c.fillStyle=q;c.fillRect(X,Y,w,h);
      c.strokeStyle="#e9b44a";c.lineWidth=1.1;c.strokeRect(X+1.8,Y+1.8,w-3.6,h-3.6);c.lineWidth=.45;c.strokeRect(X+3.8,Y+3.8,w-7.6,h-7.6);
      c.save();c.translate(X+w/2,Y+h/2);c.lineWidth=.7;for(const s of[1,.62]){c.beginPath();c.moveTo(0,-7*s);c.lineTo(13*s,0);c.lineTo(0,7*s);c.lineTo(-13*s,0);c.closePath();c.stroke()}c.fillStyle="#e9b44a";for(const s of[-1,1]){c.beginPath();c.moveTo(s*19,-2.4);c.lineTo(s*22,0);c.lineTo(s*19,2.4);c.lineTo(s*16,0);c.closePath();c.fill()}c.restore();
      c.strokeStyle="#e9b44a";c.lineWidth=.5;for(let k=0;k<=h;k+=1.5){c.beginPath();c.moveTo(X-1.6,Y+k);c.lineTo(X,Y+k);c.moveTo(X+w,Y+k);c.lineTo(X+w+1.6,Y+k);c.stroke()}}
    // la sortie : des marches éclairées
    const[ex,ey]=[m.rooms[0][0]+1,m.rooms[0][1]+4],X=ex*T,Y=ey*T;for(let k=0;k<4;k++){c.fillStyle=["#fff6d2","#e9d9a4","#bfa977","#8d7750"][k];c.fillRect(X+k*4,Y+k*.6,4,T-k*1.2);c.fillStyle="rgba(40,20,10,.5)";c.fillRect(X+k*4+3.5,Y+k*.6,.5,T-k*1.2)}
    for(const d of m.deco){const X=d.x*T+8,Y=d.y*T;
      if(d.k==="torch")pose(c,img("torche"),X,Y+15,9,21);
      else{const n=MURD[i][d.v],s=img(n);if(n==="cristaux"||n==="champignons"){ombre(c,X,Y+35,9,.5);pose(c,s,X,Y+37,n==="cristaux"?17:15,17)}else pose(c,s,X,Y+(n==="bibliotheque"?34:28),n==="bibliotheque"?19:15,n==="bibliotheque"?28:26)}}
  },k)}
const HAUT=[30.5,6.19,18.31,2.23]; // haut de chaque entrée de donjon sur la carte fine, en cases (écrit par source/outils/carte.py)
