/* eslint-disable no-sequences, no-unused-expressions, no-mixed-operators */
/*
  The signature board at the end of the exhibition. A visitor types a name; it
  becomes a signature in a random hand, and a pen writes it on the nearest free
  spot. strokes.json holds the pen's path through every letter of every hand.
*/
import STROKES from "./strokes.json";
import "./board.css";

/* each hand: font, relative size, pen thickness range, can the letters wobble one by one */
const HANDS=[["reenie-beanie",1.25,[.2,1.5],1],["nothing-you-could-do",.82,[0,1.3],1],["covered-by-your-grace",1,[0,.8],1],["rock-salt",.62,[0,.5],1],["permanent-marker",.72,[0,0],1],["gochi-hand",.95,[0,.5],1],["over-the-rainbow",.8,[0,1.2],1],["just-me-again-down-here",1.2,[.2,1.4],1],["waiting-for-the-sunrise",.95,[.2,1.3],1],["shadows-into-light",.92,[.2,1.5],1],["cedarville-cursive",.85,[.1,1.2],0],["la-belle-aurore",1,[.2,1.3],0],["zeyada",1.15,[.2,1.2],0],["mrs-saint-delafield",1.35,[.5,1.6],0],["herr-von-muellerhoff",1.3,[.5,1.5],0],["kristi",1.45,[.4,1.5],0],["mr-dafoe",.95,[0,.5],0]];
const rnd=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* ɔ and ɛ are missing from handwriting fonts, so they are written as a turned c and 3 */
const TURN={'ɔ':['c',1],'Ɔ':['C',1],'ɛ':['3',.74],'Ɛ':['3',1]};


export default function mountBoard(root,{names,add,remove}){
const NS="http://www.w3.org/2000/svg",mk=(t,a={},p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.append(e);return e};
const $=s=>root.querySelector(s),board=$('.board'),world=$('.world'),svg=$('.world svg'),defs=$('defs'),cx=document.createElement('canvas').getContext('2d');
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const placed=[];let uid=0,gone=false;const off=new AbortController();

/* Everything about a signature comes from its seed, so it looks the same for every visitor. */
function design(name,seed){const r=rnd(seed),joined=r()<.55,pick=a=>a[Math.floor(r()*a.length)];const [font,rel,pen,loose]=pick(HANDS.filter(h=>!h[3]===joined));
 let size=(20+Math.pow(r(),2.3)*62)*(name.length>14?.72:1)*rel,lines=[name];
 if(loose&&r()<.16)lines=[name.toUpperCase()];const sp=name.indexOf(' ');if(sp>0&&r()<.4)lines=[lines[0].slice(0,sp),lines[0].slice(sp+1)];
 const stroke=(pen[0]+r()*(pen[1]-pen[0]))*size/44,f=`${size}px "${font}", cursive`;cx.font=f;const parts=[];let L=1e9,R=-1e9,T=1e9,B=-1e9,indent=r()*.5*size;
 lines.forEach((ln,k)=>{let x=k*indent,y=k*size*(loose?.82:.68);const special=[...ln].some(c=>TURN[c]);
  let pre="";[...ln].forEach(c=>{const tn=TURN[c],s=tn?tn[1]:1,g=tn?tn[0]:c,m=cx.measureText(g),w=m.width*s,dy=loose?(r()-.5)*size*.09:0,rot=loose?(r()-.5)*9:0;
   parts.push({g,x,y:y+dy,rot,flip:!!tn,s,w});
   if(c.trim()){L=Math.min(L,x-m.actualBoundingBoxLeft*s);R=Math.max(R,x+Math.max(w,m.actualBoundingBoxRight*s));T=Math.min(T,y+dy-m.actualBoundingBoxAscent*s);B=Math.max(B,y+dy+m.actualBoundingBoxDescent*s);}
   if(loose||special)x+=w+(loose?(r()-.45)*size*.03:0);else{pre+=c;x=k*indent+cx.measureText(pre).width;}});});
 const marks=[],e=r(),u=size/40,W=R-L,line=clamp(size*.045,1.1,3.2);
 if(e<.12){const x=R+6*u,y=T+(B-T)*.45,k=u*(.8+r()*.5);marks.push(`M${x+8*k} ${y+13*k}C${x-5*k} ${y+3*k} ${x+1*k} ${y-6*k} ${x+8*k} ${y+1*k}C${x+16*k} ${y-7*k} ${x+21*k} ${y+4*k} ${x+7*k} ${y+14*k}`);R=x+19*k;}
 else if(e<.3){const n=r()<.25?2:1;for(let i=0;i<n;i++){const y=B+(5+i*6)*u,a=L+W*r()*.12,b=R-W*r()*.15;marks.push(`M${a} ${y+(r()-.3)*5*u}Q${(a+b)/2} ${y-(r()-.3)*7*u} ${b} ${y-r()*6*u}`);}B+=(6+(n-1)*6)*u;}
 else if(e<.36){const x=R+9*u,y=B-(B-T)*.55;marks.push(`M${x} ${y}l.1 0`,`M${x+7*u} ${y-1*u}l.1 0`,`M${x-3*u} ${y+7*u}Q${x+4*u} ${y+15*u} ${x+11*u} ${y+5*u}`);R=x+12*u;}
 const q=r();let deg=q<.62?-26+r()*22:q<.86?-6+r()*18:-78+r()*42;if(name.length>14&&deg<-40)deg*=.4;
 return{name,size,font,loose,stroke,parts,marks,line,L,R,T,B,w:R-L,h:B-T,a:deg*Math.PI/180,deg,r};}

/* two tilted boxes touch? */
const corners=(b,x,y,p)=>{const c=Math.cos(b.a),s=Math.sin(b.a),w=b.w/2+p,h=b.h/2+p;return[[-w,-h],[w,-h],[w,h],[-w,h]].map(([i,j])=>[x+i*c-j*s,y+i*s+j*c]);};
const hit=(P,Q)=>{for(const S of[P,Q])for(let i=0;i<2;i++){const ax=S[i+1][0]-S[i][0],ay=S[i+1][1]-S[i][1];let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const p of P){const v=p[0]*ax+p[1]*ay;a=Math.min(a,v);b=Math.max(b,v);}for(const p of Q){const v=p[0]*ax+p[1]*ay;c=Math.min(c,v);d=Math.max(d,v);}if(b<c||d<a)return false;}return true;};
/* the free spot nearest the middle */
function place(d){const wide=clamp(board.clientWidth/board.clientHeight,.6,1.7),pad=-Math.min(2,d.h*.05),rad=Math.hypot(d.w,d.h)/2;
 /* on a full board, only look for gaps near the edge */
 const from=placed.length>150?Math.max(0,Math.max(...placed.slice(-60).map(q=>q.R0))-220):0;
 for(let R=from;;R+=16){const n=R?Math.min(48,10+Math.floor(R/14)):1,o=d.r()*6.283;for(let i=0;i<n;i++){const t=o+i/n*6.283,x=Math.cos(t)*R*Math.sqrt(wide),y=Math.sin(t)*R/Math.sqrt(wide),P=corners(d,x,y,pad);
  if(!placed.some(q=>Math.hypot(q.x-x,q.y-y)<q.rad+rad&&hit(P,q.P))){d.x=x;d.y=y;d.P=P;d.rad=rad;d.R0=R;placed.push(d);return d;}}}}

/* ---- signing ---- */
const letterT=p=>`translate(${p.x+(p.flip?p.w:0)} ${p.y}) rotate(${p.rot}) scale(${p.flip?-p.s:1} ${p.s})`;
function render(d,delay){const g=d.g=mk('g',{transform:`translate(${d.x} ${d.y}) rotate(${d.deg}) translate(${-(d.L+d.R)/2} ${-(d.T+d.B)/2})`},svg);
 const t=mk('g',{style:`font:${d.size}px "${d.font}",cursive;stroke-width:${d.stroke}`},g);
 const ls=d.parts.map(p=>{const h=mk('g',{transform:letterT(p)},t),e=mk('text',{},h);e.textContent=p.g;return{p,h,e};}),ms=d.marks.map(q=>mk('path',{d:q,'stroke-width':d.line},g));
 if(!still&&delay!==undefined)g.animate([{opacity:0},{opacity:1}],{duration:500,delay,fill:'backwards'});return{g,ls,ms};}

/* smooth curve through the points, sampled closely */
function curve(P){if(P.length<3)return P;const o=[];for(let i=0;i<P.length-1;i++){const a=P[i-1]||P[i],b=P[i],c=P[i+1],e=P[i+2]||c,n=Math.max(1,Math.round(Math.hypot(c[0]-b[0],c[1]-b[1])/7));for(let k=0;k<n;k++){const t=k/n,u=t*t,v=u*t;o.push([0,1].map(q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-e[q])*u+(3*b[q]-a[q]-3*c[q]+e[q])*v)));}}o.push(P[P.length-1]);return o;}
/* how long a hand takes along a stroke: slower into bends, and at the start and end */
function pace(P,k){const L=[0],T=[0];let tot=0;for(let i=1;i<P.length;i++)tot+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);
 for(let i=1;i<P.length;i++){const dx=P[i][0]-P[i-1][0],dy=P[i][1]-P[i-1][1],l=Math.hypot(dx,dy);let turn=0;if(i<P.length-1){const ex=P[i+1][0]-P[i][0],ey=P[i+1][1]-P[i][1];turn=Math.abs(Math.atan2(dx*ey-dy*ex,dx*ex+dy*ey));}
  const at=(L[i-1]+l/2)/(tot||1),end=1+.9*Math.exp(-at*9)+.5*Math.exp(-(1-at)*9);L.push(L[i-1]+l);T.push(T[i-1]+(l*end+turn*13)*k);}
 return{P,L,T,len:tot,dur:Math.max(45,T[T.length-1])};}

const pen=mk('g',{class:'pen'});pen.innerHTML='<circle r="4.5"/>';
let turnToSign=0;
function sign(d,delay,done){const mine=++turnToSign,{ls,ms}=render(d);if(still){done();return;}
 const k=d.size/200,S=[],set=STROKES[d.font]||{},c=Math.cos(d.a),s=Math.sin(d.a),mx=(d.L+d.R)/2,my=(d.T+d.B)/2,out=(x,y)=>{x-=mx;y-=my;return[d.x+x*c-y*s,d.y+x*s+y*c];};
 ls.forEach(({p,h,e})=>{if(!p.g.trim())return;const st=set[p.g];e.style.opacity=0;if(!st){S.push({P:[[0,0],[p.w,0]].map(q=>out(p.x+q[0],p.y-d.size*.2)),L:[0,1],T:[0,90],len:1,dur:90,draw(){e.style.opacity=1;}});return;}
  const id='w'+uid++,m=mk('mask',{id,maskUnits:'userSpaceOnUse',x:-600*k,y:-600*k,width:1800*k,height:1400*k},defs),q=mk('g',{transform:`scale(${k})`},m);h.setAttribute('mask',`url(#${id})`);
  const cr=Math.cos(p.rot*Math.PI/180),sr=Math.sin(p.rot*Math.PI/180),loc=([x,y])=>{x*=k*(p.flip?-p.s:1);y*=k*p.s;return out(p.x+(p.flip?p.w:0)+x*cr-y*sr,p.y+x*sr+y*cr);};
  st.forEach((v,n)=>{let x=0,y=0;const P=[];for(let i=1;i<v.length;i+=2){x+=v[i];y+=v[i+1];P.push([x,y]);}if(P.length<2)P.push([x+.5,y]);const C=curve(P),z=pace(C,d.loose?.62:.5),w=mk('path',{d:'M'+C.map(a=>a[0].toFixed(1)+' '+a[1].toFixed(1)).join('L'),'stroke-width':v[0]+d.stroke/k*1.2,style:'stroke:#fff;opacity:0'},q);
   S.push({...z,P:C.map(loc),draw(l){e.style.opacity=1;w.style.opacity=1;w.setAttribute('stroke-dasharray',`${Math.max(.1,l)} 99999`);},end(){w.removeAttribute('stroke-dasharray');if(n===st.length-1){h.removeAttribute('mask');m.remove();}}});});});
 ms.forEach(w=>{const n=w.getTotalLength(),N=Math.max(2,Math.round(n/3)),P=[...Array(N+1)].map((_,i)=>{const q=w.getPointAtLength(n*i/N);return[q.x,q.y];}),z=pace(P,1/k*.42);w.style.opacity=0;S.push({...z,P:P.map(q=>out(...q)),draw(l){w.style.opacity=1;w.setAttribute('stroke-dasharray',`${Math.max(.1,l)} 99999`);},end(){w.removeAttribute('stroke-dasharray');}});});
 /* lifting the pen between strokes takes a moment too */
 let t=0;S.forEach((q,i)=>{const o=S[i-1];q.gap=o?clamp(35+Math.hypot(q.P[0][0]-o.P[o.P.length-1][0],q.P[0][1]-o.P[o.P.length-1][1])/k*.42,40,230):0;t+=q.gap+q.dur;});
 const f=clamp(t,1500,5600)/t;t=0;S.forEach(q=>{t+=q.gap*f;q.t0=t;q.dur*=f;q.T=q.T.map(v=>v*f*(q.dur/f)/(q.T[q.T.length-1]||1)/1);t+=q.dur;q.t1=t;});
 const start=performance.now()+delay;let i=0;svg.append(pen);pen.style.opacity=0;const put=(p,up)=>{pen.setAttribute('transform',`translate(${p[0]} ${p[1]}) scale(${(1-.45*Math.min(up,1))/Z})`);};
 (function tick(){if(gone)return;if(mine!==turnToSign){S.slice(i).forEach(q=>{q.draw(q.len);q.end&&q.end();});return;}
  const n=performance.now()-start;if(n<0){if(n>-420){const u=clamp(-n/420,0,1);pen.style.opacity=1-u;put(S[0].P[0],1+u*5);}return requestAnimationFrame(tick);}pen.style.opacity=1;
  while(i<S.length&&n>=S[i].t1){S[i].draw(S[i].len);S[i].end&&S[i].end();i++;}
  if(i>=S.length){const P=S[S.length-1].P;put(P[P.length-1],0);const a=performance.now();(function leave(){if(mine!==turnToSign)return;const u=clamp((performance.now()-a)/520,0,1);put(P[P.length-1],u*7);pen.style.opacity=1-u;if(u<1)requestAnimationFrame(leave);else pen.remove();})();return done();}
  const q=S[i];if(n<q.t0){const o=S[i-1],a=o?o.P[o.P.length-1]:q.P[0],b=q.P[0],u=clamp(1-(q.t0-n)/Math.max(1,q.t0-(o?o.t1:0)),0,1),e=u*u*(3-2*u);put([a[0]+(b[0]-a[0])*e,a[1]+(b[1]-a[1])*e],Math.sin(u*Math.PI)*.9);}
  else{const w=n-q.t0;let j=1;while(j<q.T.length-1&&q.T[j]<w)j++;const u=clamp((w-q.T[j-1])/Math.max(.001,q.T[j]-q.T[j-1]),0,1);q.draw(q.L[j-1]+(q.L[j]-q.L[j-1])*u);put([q.P[j-1][0]+(q.P[j][0]-q.P[j-1][0])*u,q.P[j-1][1]+(q.P[j][1]-q.P[j-1][1])*u],0);}
  requestAnimationFrame(tick);})();}

/* the view: drag, scroll or pinch */
let X=0,Y=0,Z=1,fly;const cam=()=>world.style.transform=`translate(${board.clientWidth/2-X*Z}px,${board.clientHeight/2-Y*Z}px) scale(${Z})`;
const extent=()=>{let x=1,y=1;placed.forEach(p=>p.P.forEach(c=>{x=Math.max(x,Math.abs(c[0]));y=Math.max(y,Math.abs(c[1]));}));return[x,y];};
function hold(){const[x,y]=extent();Z=clamp(Z,.35,2.6);X=clamp(X,-x,x);Y=clamp(Y,-y,y);cam();}
function go(x,y,z,ms){cancelAnimationFrame(fly);if(still||!ms){X=x;Y=y;Z=z;return cam();}const a=[X,Y,Z],s=performance.now();(function f(){const k=clamp((performance.now()-s)/ms,0,1),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;X=a[0]+(x-a[0])*e;Y=a[1]+(y-a[1])*e;Z=a[2]+(z-a[2])*e;cam();if(k<1)fly=requestAnimationFrame(f);})();}
/* start close enough that names run off every edge */
const home=()=>{const[x,y]=extent();if(!placed.length)return 1.4;if(placed.length<14)return clamp(Math.min(board.clientWidth/(x*2.7),board.clientHeight/(y*2.9)),.7,2);return clamp(Math.max(board.clientWidth/(x*1.62),board.clientHeight/(y*1.62)),.62,1.5);};
const zoomAt=(k,px,py)=>{const b=board.getBoundingClientRect(),dx=px-b.left-b.width/2,dy=py-b.top-b.height/2,z=clamp(Z*k,.35,2.6);X+=dx/Z-dx/z;Y+=dy/Z-dy/z;Z=z;hold();};
const pt=new Map();board.onpointerdown=e=>{cancelAnimationFrame(fly);board.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);board.classList.add('drag');};
board.onpointermove=e=>{const o=pt.get(e.pointerId);if(!o)return;const n=[e.clientX,e.clientY];if(pt.size===1){X-=(n[0]-o[0])/Z;Y-=(n[1]-o[1])/Z;hold();}else{const q=[...pt].find(([i])=>i!==e.pointerId)[1];zoomAt(Math.hypot(n[0]-q[0],n[1]-q[1])/Math.max(1,Math.hypot(o[0]-q[0],o[1]-q[1])),(n[0]+q[0])/2,(n[1]+q[1])/2);}pt.set(e.pointerId,n);};
board.onpointerup=board.onpointercancel=e=>{pt.delete(e.pointerId);if(!pt.size)board.classList.remove('drag');};
board.addEventListener('wheel',e=>{e.preventDefault();cancelAnimationFrame(fly);if(e.ctrlKey)return zoomAt(Math.exp(-e.deltaY*.01),e.clientX,e.clientY);X+=e.deltaX/Z;Y+=e.deltaY/Z;hold();},{passive:false});
window.addEventListener('resize',hold,{signal:off.signal});

const form=$('form'),inp=$('input'),btn=$('form button'),say=$('.say'),clean=s=>s.replace(/\s+/g,' ').trim();
inp.oninput=()=>btn.disabled=!clean(inp.value);
const WHY={name:"That can't go on the board. Please use your name.",later:'A lot of names have come from here. Please try again in an hour.',full:'The board is full. Thank you for coming.'};
const failed=e=>{say.textContent=WHY[e.message]||"Your name couldn't be saved. Please try again.";};
let busy=false;
form.onsubmit=async e=>{e.preventDefault();const typed=clean(inp.value);if(!typed||busy)return;busy=btn.disabled=true;const seed=Math.random()*2**31|0;let n,id;
 try{({name:n,id}=await add(typed,seed));}catch(x){failed(x);busy=btn.disabled=false;return;}
 busy=false;if(gone)return;inp.value='';inp.blur();btn.disabled=true;
 const d=place(design(n,seed)),z=clamp(Math.min(board.clientWidth*.55/Math.max(90,d.w),board.clientHeight*.5/Math.max(60,d.h)),1,2.6);d.id=id;say.textContent=' ';buttons();
 go(d.x,d.y,z,1400);sign(d,still?0:1750,()=>{say.textContent=`Thank you, ${n.split(' ')[0]}. You're on the board.`;setTimeout(()=>{if(!pt.size&&!inp.value){const k=placed.length<14?0:.62;go(d.x*k,d.y*k,home(),2400);};},still?0:1500);});};

const undo=$('.undo'),save=$('.export'),last=()=>placed.filter(d=>d.id).pop();
 function buttons(){undo.hidden=!last();save.hidden=!placed.length;}
 undo.onclick=async()=>{const d=last();if(!d||busy)return;busy=true;try{await remove(d.id);placed.splice(placed.indexOf(d),1);turnToSign++;pen.remove();d.g.remove();buttons();say.textContent=`${d.name} has been taken off.`;}catch(x){failed(x);}busy=false;};
 /* the whole board as a picture, drawn afresh at print size */
 function picture(){let l=1e9,r=-1e9,t=1e9,b=-1e9;placed.forEach(d=>d.P.forEach(([x,y])=>{l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}));
  let w=(r-l)*1.16+40,h=(b-t)*1.16+40;const tall=h>w,wide=tall?.75:4/3;if(w/h<wide)w=h*wide;else h=w/wide;
  const c=document.createElement('canvas'),g=c.getContext('2d'),W=tall?2400:3200,H=Math.round(W/wide),k=W/w;c.width=W;c.height=H;
  g.fillStyle='#f4f1ea';g.fillRect(0,0,W,H);g.fillStyle='rgba(70,55,40,.045)';for(let i=0;i<H;i+=8)g.fillRect(0,i,W,2);for(let i=0;i<W;i+=8)g.fillRect(i,0,2,H);
  const s=g.createLinearGradient(0,0,W*.4,H);s.addColorStop(0,'rgba(255,255,255,.55)');s.addColorStop(.45,'rgba(255,255,255,0)');s.addColorStop(1,'rgba(95,72,50,.16)');g.fillStyle=s;g.fillRect(0,0,W,H);
  g.fillStyle=g.strokeStyle='#17130f';g.lineJoin=g.lineCap='round';
  placed.forEach(d=>{g.save();g.translate(W/2,H/2);g.scale(k,k);g.translate(d.x-(l+r)/2,d.y-(t+b)/2);g.rotate(d.a);g.translate(-(d.L+d.R)/2,-(d.T+d.B)/2);
   d.parts.forEach(p=>{g.save();g.translate(p.x+(p.flip?p.w:0),p.y);g.rotate(p.rot*Math.PI/180);g.scale(p.flip?-p.s:1,p.s);g.font=`${d.size}px "${d.font}", cursive`;g.fillText(p.g,0,0);if(d.stroke>.02){g.lineWidth=d.stroke;g.strokeText(p.g,0,0);}g.restore();});
   g.lineWidth=d.line;d.marks.forEach(q=>g.stroke(new Path2D(q)));g.restore();});return c;}
 save.onclick=()=>picture().toBlob(async blob=>{const name='365 signatures.png',file=new File([blob],name,{type:'image/png'});
  /* phones: the share sheet has "Save image". Computers: a normal download. */
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file]});return;}catch(e){if(e.name==='AbortError')return;}}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);},'image/png');
 let up=false;
 /* called each time the board is opened */
 function open(){const f=$('.frame');f.style.animation='none';void f.offsetWidth;f.style.animation='';if(up){Z=home();X=Y=0;cam();}}
 const ready=Promise.all(HANDS.map(h=>document.fonts.load(`40px "${h[0]}"`))).then(()=>{if(gone)return;const all=names.map(([n,seed])=>place(design(n,seed)));buttons();Z=home();up=true;cam();all.forEach(d=>render(d,1100+Math.hypot(d.x,d.y)*1.5));});
 return{open,ready,close(){gone=true;cancelAnimationFrame(fly);off.abort();}};
}
