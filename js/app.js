import * as THREE from 'three';
import {heroScene,deckScene} from './scenes.js';
import {OrbitControls} from '../vendor/OrbitControls.js';

/* ---------- data + helpers ---------- */
const T=window.TW,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const C=T.countries.map(([iso,a2,name,ci,cont,year])=>({iso,a2,name,ci,cont,year}));
const K=T.tasks.map(([id,label,c,lo,hi,fam])=>({id,label,c,lo,hi,fam}));
const byI=Object.fromEntries(C.map(c=>[c.iso,c])),byK=Object.fromEntries(K.map(k=>[k.id,k]));
const sorted=[...C].sort((a,b)=>a.ci-b.ci),WORLD=T.world;
const fmt=g=>g===0?'0 g':g>=1e6?(g/1e6).toFixed(2)+' t':g>=1e3?(g/1e3).toFixed(2)+' kg':g>=1?g.toFixed(2)+' g':(g*1e3).toFixed(1)+' mg';
const num=(x,d=1)=>(+x).toLocaleString(undefined,{maximumFractionDigits:d});
const opts=(el,l,v)=>{el.innerHTML=l.map(([a,b])=>`<option value="${a}">${b}</option>`).join('');if(v)el.value=v};
const cOpt=C.map(c=>[c.iso,c.name]),kOpt=K.map(k=>[k.id,k.label]);
const flag=(c,cls='fl')=>c&&c.a2?`<img class="${cls}" src="assets/flags/${c.a2}.svg" alt="">`:'';
const PAL={leaf:'#7dffb2',sky:'#62e4ff',sun:'#ffc15e',coral:'#ff5fa2',vio:'#8b7bff'};
const LAY=(o={})=>Object.assign({paper_bgcolor:'rgba(0,0,0,0)',plot_bgcolor:'rgba(0,0,0,0)',font:{color:'#eaf7f1',family:'Inter,sans-serif',size:12},margin:{l:60,r:16,t:10,b:48},
 xaxis:{gridcolor:'rgba(143,189,178,.18)'},yaxis:{gridcolor:'rgba(143,189,178,.18)'},legend:{bgcolor:'rgba(0,0,0,0)'},hoverlabel:{bgcolor:'#062a2e'}},o);
const CFG={displayModeBar:false,responsive:true};
const CS=[[0,'#2dd4a0'],[.25,'#a3e635'],[.5,'#fbbf24'],[.78,'#fb7185'],[1,'#be123c']];
const mix=(a,b,f)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const x=p(a),y=p(b);return `rgb(${x.map((v,i)=>Math.round(v+(y[i]-v)*f))})`};
const cs=t=>{t=Math.min(1,Math.max(0,t));for(let i=1;i<CS.length;i++)if(t<=CS[i][0]){const[a,ca]=CS[i-1],[b,cb]=CS[i];return mix(ca,cb,(t-a)/(b-a))}};
function count(el,to,d=0,ms=1400){const t0=performance.now();const f=t=>{const k=Math.min(1,(t-t0)/ms),e=1-Math.pow(1-k,3);el.textContent=num(to*e,d);if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}

/* ---------- tabs ---------- */
const TABS=[['home','Overview'],['globe','Flag globe'],['lab','Scenario lab'],['story','Data story'],['present','Live presentation']];
$('#nav').innerHTML=TABS.map(([k,l])=>`<button data-go="${k}">${l}</button>`).join('');
let active='';const inited={};
function show(k){
  if(!TABS.some(t=>t[0]===k))k='home';active=k;history.replaceState(null,'','#'+k);
  $$('nav button').forEach(b=>b.classList.toggle('on',b.dataset.go===k));
  $$('.tab').forEach(t=>t.classList.toggle('on',t.id==='t-'+k));window.scrollTo(0,0);if(k!=='present')closeDeck&&$('#deck').classList.contains('open')&&closeDeck();
  if(!inited[k]){inited[k]=1;({home:initHome,globe:initGlobe,lab:initLab,story:initStory,present:initPresent})[k]()}
  requestAnimationFrame(()=>{window.dispatchEvent(new Event('resize'));if(k==='lab')lab()});
}
document.addEventListener('click',e=>{const l=e.target.closest('[data-go]');if(l)show(l.dataset.go)});
addEventListener('hashchange',()=>show(location.hash.slice(1)));

/* ---------- space background (cheap: ~170 stars, 25 fps, paused when hidden) ---------- */
(()=>{const cv=$('#bg'),x=cv.getContext('2d');let W,H,S=[],M=[],last=0;
 const rs=()=>{W=cv.width=innerWidth;H=cv.height=innerHeight;S=Array.from({length:Math.round(Math.min(220,W*H/9000))},()=>({x:Math.random()*W,y:Math.random()*H,z:Math.random()*.9+.1,p:Math.random()*6}))};rs();addEventListener('resize',rs);
 (function f(t){requestAnimationFrame(f);if(t-last<40||document.hidden||document.body.classList.contains('deck-open'))return;last=t;x.clearRect(0,0,W,H);
  for(const s of S){s.x-=.1*s.z;if(s.x<0)s.x=W;const a=(.4+.6*Math.abs(Math.sin(t/1100*s.z+s.p)))*s.z;x.fillStyle=s.z>.7?`rgba(205,230,255,${a})`:`rgba(255,232,205,${a})`;x.fillRect(s.x,s.y,s.z*2,s.z*2)}
  if(Math.random()<.01)M.push({x:Math.random()*W,y:Math.random()*H*.5,l:0});
  M=M.filter(m=>{m.l++;x.strokeStyle=`rgba(190,230,255,${1-m.l/28})`;x.lineWidth=1.5;x.beginPath();x.moveTo(m.x+m.l*15,m.y+m.l*7);x.lineTo(m.x+m.l*15-70,m.y+m.l*7-33);x.stroke();return m.l<28})})(0)})();

/* ---------- HOME ---------- */
function initHome(){
  const metrics=[[C.length,'Electricity grids','National and territorial coverage'],[K.length,'AI workloads','From short chat to video'],[num(vd.c/sh.c,0)+'×','Video vs short chat','Reference energy per run'],[num(DZ.ci/FR.ci,1)+'×','Algeria vs France','Same workload, different grid']];
  $('#kpis').innerHTML=metrics.map(([v,l,d])=>`<div class="home-metric"><strong>${v}</strong><b>${l}</b><small>${d}</small></div>`).join('');
  $('#tiles').innerHTML=[['globe','World grid explorer','Compare national electricity mixes.','art-2.webp'],['lab','Scenario laboratory','Calculate your own footprint.','art-1.webp'],['story','After you press Send','Read a seven-chapter data comic.','art-0.webp'],['present','Live presentation','Walk through the evidence on stage.','art-3.webp']]
   .map(([k,t,d,img])=>`<button class="module-card" data-go="${k}"><img src="assets/story/${img}" alt=""><div><b>${t}</b><p>${d}</p><span>Open ↗</span></div></button>`).join('');
  try{heroScene($('#hero3d'))}catch(e){$('#hero3d').classList.add('fallback');console.warn('3D overview unavailable',e)}
}

/* ---------- GLOBE ---------- */
const ll2v=(lat,lon,r=1)=>{const p=(lon+180)*Math.PI/180,a=lat*Math.PI/180;return new THREE.Vector3(-r*Math.cos(a)*Math.cos(p),r*Math.sin(a),r*Math.cos(a)*Math.sin(p))};
let sel='DZA',G=null,setSel=()=>{};
function decode(tp){const[sx,sy]=tp.transform?tp.transform.scale:[1,1],[tx,ty]=tp.transform?tp.transform.translate:[0,0];
 const arcs=tp.arcs.map(a=>{let x=0,y=0;return a.map(p=>{x+=p[0];y+=p[1];return[x*sx+tx,y*sy+ty]})});
 const ring=r=>{const o=[];r.forEach(i=>{const a=i<0?arcs[~i].slice().reverse():arcs[i];o.push(...(o.length?a.slice(1):a))});let k=0;return o.map((q,j)=>{if(j){const d=q[0]-o[j-1][0];if(d>180)k-=360;else if(d<-180)k+=360}return[q[0]+k,q[1]]})};
 return tp.objects.countries.geometries.filter(g=>g.arcs).map(g=>{const polys=(g.type==='Polygon'?[g.arcs]:g.arcs).filter(p=>p.length).map(p=>p.map(ring));
  const b=[180,90,-180,-90];polys.forEach(p=>p[0].forEach(([x,y])=>{b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)}));
  return{id:g.id,polys,b,ct:g.properties&&g.properties.ct}})}
const bbox=r=>r.reduce((b,[x,y])=>[Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],x),Math.max(b[3],y)],[180,90,-180,-90]);
const inRing=(r,x,y)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[c,d]=r[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)s=!s}return s};
const hitGeo=(geo,l0,lat)=>{for(const off of[0,360,-360]){const lon=l0+off;for(const g of geo){if(lon<g.b[0]||lon>g.b[2]||lat<g.b[1]||lat>g.b[3])continue;for(const p of g.polys)if(inRing(p[0],lon,lat)&&!p.slice(1).some(h=>inRing(h,lon,lat)))return g.id}}};
function paint(mode,geo,imgs){const W=3072,H=1536,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
 const g0=x.createLinearGradient(0,0,0,H);g0.addColorStop(0,'#0b1448');g0.addColorStop(.5,'#070d33');g0.addColorStop(1,'#0b1448');x.fillStyle=g0;x.fillRect(0,0,W,H);
 x.strokeStyle='rgba(150,170,255,.09)';x.lineWidth=1;for(let i=0;i<=12;i++){x.beginPath();x.moveTo(i*W/12,0);x.lineTo(i*W/12,H);x.stroke()}for(let i=0;i<=6;i++){x.beginPath();x.moveTo(0,i*H/6);x.lineTo(W,i*H/6);x.stroke()}
 const X=lo=>(lo+180)/360*W,Y=la=>(90-la)/180*H,path=p=>{x.beginPath();[0,-360,360].forEach(o=>p.forEach(r=>{r.forEach(([lo,la],i)=>i?x.lineTo(X(lo+o),Y(la)):x.moveTo(X(lo+o),Y(la)));x.closePath()}))};
 for(const g of geo){const c=byI[g.id],a2=c?c.a2:T.a2[g.id],main=g.polys.reduce((m,p)=>area(p[0])>area(m[0])?p:m,g.polys[0]),mb=bbox(main[0]);
  for(const p of g.polys){x.save();path(p);x.clip('evenodd');const b=bbox(p[0]),cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2,u=cx>=mb[0]&&cx<=mb[2]&&cy>=mb[1]&&cy<=mb[3]?mb:b;
   [0,-360,360].forEach(o=>{if(mode==='flag'&&imgs[a2])x.drawImage(imgs[a2],X(u[0]+o),Y(u[3]),Math.max(14,(u[2]-u[0])/360*W),Math.max(10,(u[3]-u[1])/180*H));
   else{x.fillStyle=mode==='carbon'&&c?cs(c.ci/900):'#3a4170';x.fillRect(X(b[0]+o),Y(b[3]),(b[2]-b[0])/360*W+2,(b[3]-b[1])/180*H+2)}});x.restore()}
  x.strokeStyle='rgba(2,14,18,.9)';x.lineWidth=1.6;g.polys.forEach(p=>{path(p);x.stroke()})}
 const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
const area=r=>{let s=0;for(let i=0,j=r.length-1;i<r.length;j=i++)s+=(r[j][0]+r[i][0])*(r[j][1]-r[i][1]);return Math.abs(s/2)};

async function initGlobe(){
  const el=$('#gl'),tip=$('#gtip');
  const [tp]=await Promise.all([fetch('data/world.json').then(r=>r.json())]);const geo=decode(tp.topo);
  const imgs={};await Promise.all([...new Set(Object.values(T.a2))].map(a=>new Promise(r=>{const i=new Image();i.width=300;i.height=200;i.onload=()=>{imgs[a]=i;r()};i.onerror=r;i.src=`assets/flags/${a}.svg`})));
  const tF=paint('flag',geo,imgs);let tC=null;
  const rd=new THREE.WebGLRenderer({antialias:true,alpha:true});rd.setPixelRatio(Math.min(1.5,devicePixelRatio));el.append(rd.domElement);
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,.1,200);cam.position.set(.4,.7,3.3);sc.add(cam);
  const ctl=new OrbitControls(cam,rd.domElement);Object.assign(ctl,{enableDamping:true,enablePan:false,minDistance:1.7,maxDistance:6,autoRotate:true,autoRotateSpeed:1.4});
  const globe=new THREE.Mesh(new THREE.SphereGeometry(1,72,54),new THREE.MeshBasicMaterial({map:tF}));sc.add(globe);
  const limb=new THREE.Mesh(new THREE.SphereGeometry(1.004,96,64),new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec3 n,v;void main(){float f=1.-max(dot(n,v),0.);gl_FragColor=vec4(.0,.05,.08,pow(f,2.2)*.75);}'}));sc.add(limb);
  const atm=new THREE.Mesh(new THREE.SphereGeometry(1.14,96,64),new THREE.ShaderMaterial({transparent:true,side:THREE.BackSide,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec3 n,v;void main(){float f=pow(max(dot(-n,v),0.),3.2);gl_FragColor=vec4(.25,1.,.75,1.)*f*1.1;}'}));sc.add(atm);
  const st=new Float32Array(3000);for(let i=0;i<st.length;i+=3){const v=new THREE.Vector3().randomDirection().multiplyScalar(40+Math.random()*40);st.set([v.x,v.y,v.z],i)}
  sc.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(st,3)),new THREE.PointsMaterial({size:.13,color:0xbfffe8,transparent:true,opacity:.8})));
  const sats=[0,1,2].map(i=>{const g=new THREE.Group();g.rotation.set(i*1.1,i*.6,i*.9);const R=1.28+i*.1,pts=[];for(let k=0;k<=96;k++)pts.push(new THREE.Vector3(Math.cos(k/96*6.283)*R,0,Math.sin(k/96*6.283)*R));
   g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:[0x7dffb2,0x62e4ff,0xffc15e][i],transparent:true,opacity:.25})));
   const m=new THREE.Mesh(new THREE.OctahedronGeometry(.025),new THREE.MeshBasicMaterial({color:[0x7dffb2,0x62e4ff,0xffc15e][i]}));g.add(m);sc.add(g);return{g,m,R,s:.5-i*.13,t:i*2}});
  const ct=Object.fromEntries(geo.filter(g=>g.ct).map(g=>[g.id,[g.ct[1],g.ct[0]]])),HOME=[36.9,7.76];
  const arcs=[];const mk=(a,b,col,s)=>{const A=ll2v(...a),B=ll2v(...b),m=A.clone().add(B).multiplyScalar(.5).setLength(1+A.distanceTo(B)*.55),cv=new THREE.QuadraticBezierCurve3(A,m,B);
   const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints(cv.getPoints(72)),new THREE.LineBasicMaterial({color:col,transparent:true,opacity:.55})),dot=new THREE.Mesh(new THREE.SphereGeometry(.014,12,12),new THREE.MeshBasicMaterial({color:0xffffff}));sc.add(ln,dot);return{ln,dot,cv,s,t:Math.random()}};
  [['USA','IRL'],['IND','SGP'],['DEU','USA'],['CHN','JPN'],['BRA','PRT']].forEach(([a,b])=>ct[a]&&ct[b]&&arcs.push(mk(ct[a],ct[b],0x38bdf8,.12+Math.random()*.1)));
  const home=new THREE.Mesh(new THREE.SphereGeometry(.02,16,16),new THREE.MeshBasicMaterial({color:0xfbbf24}));home.position.copy(ll2v(...HOME,1.01));sc.add(home);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.03,.036,48),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,transparent:true}));sc.add(ring);let reqArc=null;
  const info=$('#ginfo');
  setSel=iso=>{sel=iso;const c=byI[iso];const p=ct[iso];
   if(p){ring.position.copy(ll2v(...p,1.012));ring.lookAt(ring.position.clone().multiplyScalar(2));if(reqArc){sc.remove(reqArc.ln,reqArc.dot)}reqArc=iso==='DZA'?null:mk(HOME,p,0xfbbf24,.35)}
   if(!c){info.innerHTML=`<h3>${iso}</h3><p class="mu">No grid value in the TokWatt release.</p>`;return}
   const n=sorted.length,rank=sorted.findIndex(x=>x.iso===iso)+1,col=c.ci>WORLD?PAL.coral:PAL.leaf;
   const vw=(c.ci/WORLD-1)*100,chat=sh.c*c.ci,video=vd.c*c.ci,fr=sh.c*FR.ci,delta=chat-fr;
   info.innerHTML=`<div class="ghead">${flag(c,'fbig')}<div><div class="big">${c.name}</div><span class="mu">${c.cont} · Grid year ${c.year}</span></div></div>
   <div class="country-intensity"><strong style="color:${col}">${num(c.ci)}</strong><span>gCO₂e / kWh</span></div>
   <div class="bar"><i style="width:${Math.min(100,c.ci/gMax.ci*100)}%"></i></div>
   <div class="sg"><div><small>Global rank (1 = cleanest)</small><b>${rank} / ${n}</b></div><div><small>Relative to world avg.</small><b style="color:${col}">${vw>=0?'+':''}${vw.toFixed(0)}%</b><span>${num(WORLD)} g/kWh benchmark</span></div></div>
   <div class="sec">Estimated impact · 1,000 runs</div>
   <div class="impact-list">${[sh,byK.chat_reasoning,byK.image_generation,vd].map(k=>`<div><span>${k.label}<small>${num(k.c,3)} kWh per 1,000 runs</small></span><b>${fmt(k.c*c.ci)}</b></div>`).join('')}</div>
   <div class="compare-note"><b>Same 1,000 short chats in France</b><div><span>${c.name}</span><strong>${fmt(chat)}</strong></div><div><span>France</span><strong>${fmt(fr)}</strong></div><p>${delta>0?`On France’s grid, estimated emissions would be ${(100*delta/chat).toFixed(0)}% lower.`:delta<0?`This grid is ${(100*(-delta)/fr).toFixed(0)}% lower than France for this scenario.`:'Identical grid intensity.'}</p></div>
   <button class="btn pri full" id="toLab">Compare this grid in the lab ↗</button><p class="note mu">Central reference estimates · operational electricity only.</p>`;
   $('#gsel').value=iso;$('#gsearch').value='';$('#toLab').onclick=()=>{show('lab');$('#la').value=iso;lab()}};
  info.addEventListener('click',e=>{const b=e.target.closest('[data-iso]');if(b)setSel(b.dataset.iso)});
  opts($('#gsel'),[...cOpt].sort((a,b)=>a[1].localeCompare(b[1])),'DZA');
  const focusCountry=iso=>{setSel(iso);if(ct[iso]){ctl.autoRotate=false;clearTimeout(tm);cam.position.copy(ll2v(...ct[iso],3.3));ctl.update()}};
  $('#gsel').onchange=e=>focusCountry(e.target.value);
  const search=$('#gsearch'),results=$('#country-results');
  search.addEventListener('input',()=>{const q=search.value.trim().toLowerCase();const matches=q?C.filter(c=>c.name.toLowerCase().includes(q)||c.iso.toLowerCase()===q).slice(0,8):[];results.hidden=!q;results.innerHTML=matches.length?matches.map(c=>`<button type="button" data-country="${c.iso}">${flag(c)} ${c.name}</button>`).join(''):'<p>No matching grid.</p>'});
  results.onclick=e=>{const b=e.target.closest('[data-country]');if(b){focusCountry(b.dataset.country);results.hidden=true}};
  search.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();results.querySelector('button')?.click()}if(e.key==='Escape')results.hidden=true});
  document.addEventListener('click',e=>{if(!e.target.closest('.country-search'))results.hidden=true});
  let tm;const setMode=m=>{if(m==='c'&&!tC)tC=paint('carbon',geo,imgs);globe.material.map=m==='f'?tF:tC;globe.material.needsUpdate=true;$('#mF').classList.toggle('on',m==='f');$('#mC').classList.toggle('on',m==='c')};
  $('#mF').onclick=()=>setMode('f');$('#mC').onclick=()=>setMode('c');
    ctl.addEventListener('start',()=>{ctl.autoRotate=false;clearTimeout(tm)});ctl.addEventListener('end',()=>{tm=setTimeout(()=>ctl.autoRotate=true,700)});
  const ray=new THREE.Raycaster(),pt=new THREE.Vector2();let down=null,mv=null;
  const pick=e=>{const r=rd.domElement.getBoundingClientRect();pt.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pt,cam);const h=ray.intersectObject(globe)[0];return h?hitGeo(geo,h.uv.x*360-180,h.uv.y*180-90):null};
  rd.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
  rd.domElement.addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<5){const i=pick(e);if(i)setSel(i)}down=null});
  let busy=0;rd.domElement.addEventListener('pointermove',e=>{if(down||busy)return;busy=1;requestAnimationFrame(()=>{busy=0});const i=pick(e),c=byI[i];if(i){const r=el.getBoundingClientRect();tip.style.display='block';tip.style.left=e.clientX-r.left+14+'px';tip.style.top=e.clientY-r.top+14+'px';tip.innerHTML=c?`${flag(c)}<b>${c.name}</b> · ${num(c.ci)} g/kWh`:i}else tip.style.display='none'});
  rd.domElement.addEventListener('pointerleave',()=>tip.style.display='none');
  const rs=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w)return;rd.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()};new ResizeObserver(rs).observe(el);rs();
  let t0=performance.now();(function loop(t){requestAnimationFrame(loop);if(active!=='globe')return;const dt=Math.min(.05,(t-t0)/1000);t0=t;ctl.update();
   sats.forEach(s=>{s.t+=dt*s.s;s.m.position.set(Math.cos(s.t)*s.R,0,Math.sin(s.t)*s.R);s.m.rotation.y+=dt*3});
   [...arcs,reqArc].forEach(a=>{if(!a)return;a.t=(a.t+dt*a.s)%1;a.dot.position.copy(a.cv.getPoint(a.t))});
   const k=(t/1000)%1.4/1.4;ring.scale.setScalar(1+k*2.2);ring.material.opacity=1-k;home.scale.setScalar(1+Math.sin(t/300)*.25);rd.render(sc,cam)})(t0);
  focusCountry(sel);$('#gload').remove();
}

/* ---------- LAB ---------- */
const PRE=[{l:'Algeria → France',a:'DZA',b:'FRA',c:'USA'},{l:'Coal vs hydro',a:'IND',b:'NOR',c:'POL'},{l:'Big three grids',a:'USA',b:'CHN',c:'IND'},{l:'1,000 video clips',t:'video_generation',v:3},{l:'A million short chats',t:'chat_short',v:6},{l:'Agentic coding day × 100k',t:'agentic_coding_day',v:5}];
function initLab(){
  opts($('#lt'),kOpt,'chat_short');['la','lb','lc'].forEach((i,k)=>opts($('#'+i),cOpt,['DZA','FRA','USA'][k]));
  $('#pre').innerHTML=PRE.map((p,i)=>`<button class="btn" data-p="${i}">${p.l}</button>`).join('');
  $('#pre').onclick=e=>{const p=PRE[e.target.dataset.p];if(!p)return;if(p.a){$('#la').value=p.a;$('#lb').value=p.b;$('#lc').value=p.c}if(p.t){$('#lt').value=p.t;$('#lv').value=p.v}lab()};
  let lt;$$('#t-lab select,#t-lab input').forEach(e=>e.oninput=()=>{clearTimeout(lt);lt=setTimeout(lab,120)});
}
function lab(){
  const t=$('#lt').value,k=byK[t],n=Math.round(10**$('#lv').value),cl=1-$('#ld').value/100;$('#lvl').textContent=num(n,0);$('#ldl').textContent=$('#ld').value+'%';
  const iso=['la','lb','lc'].map(i=>$('#'+i).value),v=iso.map(i=>{const c=byI[i],ci=c.ci*cl;return{c,ci,g:k.c*ci/1000*n,lo:k.lo*ci/1000*n,hi:k.hi*ci/1000*n}}),A=v[0];
  const wh=k.c*n,water=k.c/T.pue*T.wue*n/1000;
  $('#lk').innerHTML=[[fmt(A.g),'CO₂e at '+A.c.name,PAL.coral],[wh>=1000?num(wh/1000,2)+' kWh':num(wh,2)+' Wh','Energy (central)',PAL.sun],[water>=1?num(water,1)+' L':num(water*1000,0)+' mL','Cooling water (WUE '+T.wue+')',PAL.sky],[num(wh/T.phone,wh/T.phone<10?2:0),'Full smartphone charges',PAL.leaf]]
   .map(([a,b,c])=>`<div class="glass kpi" style="--c:${c}"><div class="v">${a}</div><div class="l">${b}</div></div>`).join('');
  const mx=v.reduce((a,b)=>b.g>a.g?b:a),mn=v.reduce((a,b)=>b.g<a.g?b:a);
  $('#verdict').innerHTML=mn.g>0?`${num(n,0)} × <b>${k.label.toLowerCase()}</b> emit <b style="color:var(--coral)">${fmt(mx.g)}</b> in ${flag(mx.c)}${mx.c.name} but only <b style="color:var(--leaf)">${fmt(mn.g)}</b> in ${flag(mn.c)}${mn.c.name}: <b>${(mx.g/mn.g).toFixed(1)}×</b> apart. Moving the work saves <b>${fmt(mx.g-mn.g)}</b> (${((1-mn.g/mx.g)*100).toFixed(0)}%).`:'With a fully clean grid the operational emissions of this scenario are zero. Energy and water use remain.';
  const cols=[PAL.coral,PAL.leaf,PAL.sky],lin=v.some(a=>a.g===0);
  Plotly.react('p1',[{type:'bar',x:v.map(a=>a.c.name),y:v.map(a=>a.g),marker:{color:cols},error_y:{type:'data',symmetric:false,array:v.map(a=>a.hi-a.g),arrayminus:v.map(a=>a.g-a.lo),color:'#eaf7f1'},text:v.map(a=>fmt(a.g)),textposition:'outside',cliponaxis:false}],LAY({yaxis:{title:'gCO₂e',type:lin?'linear':'log',gridcolor:'rgba(143,189,178,.18)'}}),CFG);
  const xs=[0,1,2,3,4,5,6,7,8],ys=Array.from({length:20},(_,i)=>i*50);
  Plotly.react('p2',[{type:'surface',x:xs,y:ys,z:ys.map(y=>xs.map(x=>Math.log10(Math.max(k.c*y/1000*10**x,1e-6)))),colorscale:CS,showscale:false,opacity:.92},
   {type:'scatter3d',mode:'markers+text',x:v.map(()=>+$('#lv').value),y:v.map(a=>a.ci),z:v.map(a=>Math.log10(Math.max(a.g,1e-6))),text:v.map(a=>a.c.name),marker:{size:7,color:'#fff',line:{color:'#000',width:1}},textfont:{color:'#fff'}}],
   LAY({margin:{l:0,r:0,t:0,b:0},scene:{xaxis:{title:'log₁₀ runs'},yaxis:{title:'g/kWh'},zaxis:{title:'log₁₀ gCO₂e'},camera:{eye:{x:1.6,y:-1.6,z:.9}},bgcolor:'rgba(0,0,0,0)'}}),CFG);
  const ks=[...K].sort((a,b)=>a.c-b.c);
  Plotly.react('p3',[{type:'bar',orientation:'h',y:ks.map(a=>a.label),x:ks.map(a=>a.c*A.ci/1000*n),marker:{color:ks.map((a,i)=>cs(i/ks.length*.9))},hovertemplate:'%{y}<br>%{x:.3g} g<extra></extra>'}],LAY({margin:{l:170,r:16,t:10,b:44},xaxis:{type:'log',title:'gCO₂e at Grid A',gridcolor:'rgba(143,189,178,.18)'}}),CFG);
  const pc=Array.from({length:21},(_,i)=>i*5);
  Plotly.react('p4',v.map((a,i)=>({type:'scatter',mode:'lines',name:a.c.name,x:pc,y:pc.map(p=>k.c*a.c.ci*(1-p/100)/1000*n),line:{color:cols[i],width:3},fill:'tozeroy',fillcolor:cols[i]+'18'})),
   LAY({xaxis:{title:'% cleaner grid',gridcolor:'rgba(143,189,178,.18)'},yaxis:{title:'gCO₂e',gridcolor:'rgba(143,189,178,.18)'},shapes:[{type:'line',x0:+$('#ld').value,x1:+$('#ld').value,y0:0,y1:1,yref:'paper',line:{color:PAL.sun,dash:'dash'}}]}),CFG);
}

/* ---------- DATA STORY ---------- */
const lg=Math.log10,topK=[...K].sort((a,b)=>a.c-b.c),FR=byI.FRA,DZ=byI.DZA,io=T.outlook,sh=byK.chat_short,vd=byK.video_generation;
const outv=y=>(io.find(r=>r.year==y)||{}).value,gMax=sorted.at(-1),gMin=sorted[0],spread=gMax.ci/gMin.ci,wRatio=topK.at(-1).c/topK[0].c;
const hb=(list,val,f,col)=>{const mn=lg(Math.min(...list.map(val)))-.3,mx=lg(Math.max(...list.map(val)));return `<div class="hbs">${list.map((k,i)=>`<div class="hb"><span>${k.label}</span><u><i style="--w:${(lg(val(k))-mn)/(mx-mn)*100}%;--d:${i*45}ms;background:${col(i/list.length)}"></i></u><b>${f(val(k))}</b></div>`).join('')}</div>`};
const colsH=(a,u)=>{const m=Math.max(...a.map(x=>x[1]));return `<div class="cols">${a.map(([n,v,c])=>`<div><span data-c="${v}" data-d="${v<1?2:v<10?1:0}">0</span>${u}<i style="height:0;background:${c}" data-h="${v/m*100}"></i>${n}</div>`).join('')}</div>`};
const rg=['reasoning','video_generation','agentic_coding_day','image_generation','chat_medium','chat_short','long_document','agentic_task'].map(i=>byK[i]);
const STEPS=[
 {t:'19 ways to ask, one yardstick',p:`TokWatt gives every workload a reference energy per defined run. A short chat answer needs ${sh.c} Wh. The heaviest workload needs ${num(topK.at(-1).c,0)} Wh. That is a ${num(wRatio,0)}× spread before any grid is involved.`,s:`${num(wRatio,0)}× across workloads`,v:()=>hb(topK,k=>k.c,v=>num(v,3)+' Wh',t=>cs(t*.9))},
 {t:'Nobody measured it the same way',p:`Published studies count different machines and make different assumptions, so each workload is a range, not a point. A reasoning answer runs from ${byK.chat_reasoning.lo} to ${byK.chat_reasoning.hi} Wh, a ${num(byK.chat_reasoning.hi/byK.chat_reasoning.lo,0)}× window.`,s:'Dot = central, line = low to high',v:()=>{const L=[byK.chat_short,byK.chat_medium,byK.chat_reasoning,byK.image_generation,byK.video_generation,byK.agentic_task,byK.agentic_coding_session].filter(Boolean),mn=lg(Math.min(...L.map(k=>k.lo)))-.2,mx=lg(Math.max(...L.map(k=>k.hi)))+.1,P=v=>(lg(v)-mn)/(mx-mn)*100;
   return `<div class="hbs">${L.map((k,i)=>`<div class="hb"><span>${k.label}</span><u><s class="rg" style="--l:${P(k.lo)}%;--rw:${P(k.hi)-P(k.lo)}%;--d:${i*80}ms;position:absolute"></s><i class="rg" style="display:none"></i><em style="--l:${P(k.c)}%;--d:${i*80}ms;background:${cs(i/L.length)}"></em></u><b>${num(k.lo,2)}–${num(k.hi,1)}</b></div>`).join('')}</div><p class="mu note">Wh per run, log scale.</p>`}},
 {t:`${C.length} grids, a ${num(spread,0)}× spread`,p:`Every square is a national or territorial grid, cleanest to dirtiest. ${gMin.name} sits at ${num(gMin.ci)} g/kWh and ${gMax.name} at ${num(gMax.ci)}. The world average is ${num(WORLD)}.`,s:`${gMin.name} → ${gMax.name}`,v:()=>`<div class="wf">${sorted.map((c,i)=>`<i style="--k:${i};background:${cs(c.ci/900)}" class="${c.iso==='DZA'||c.iso==='FRA'?'mk':''}" title="${c.name}: ${num(c.ci)} g/kWh"></i>`).join('')}</div><p class="mu note">White outlines: France and Algeria.</p>`},
 {t:'Same chats, different carbon',p:`1,000 short chats use ${num(sh.c)} kWh anywhere. In France that is ${fmt(sh.c*FR.ci)} of CO₂e. In Algeria it is ${fmt(sh.c*DZ.ci)}. The only change is the electricity.`,s:`${(DZ.ci/FR.ci).toFixed(1)}× from the grid alone`,v:()=>colsH([['France',sh.c*FR.ci,'#62e4ff'],['World avg',sh.c*WORLD,'#8b7bff'],['Algeria',sh.c*DZ.ci,'#ff5fa2']],' g')},
 {t:'The request can matter more than the place',p:`Moving work between the cleanest and dirtiest grids changes emissions by up to ${num(spread,0)}×. Swapping short chats for video clips changes the energy by ${num(vd.c/sh.c,0)}×. Both levers are worth pulling.`,s:`${num(vd.c/sh.c,0)}× video vs chat`,v:()=>`<div class="bigstat" data-c="${vd.c/sh.c}">0</div><span class="mu">× the energy of one short chat (central reference)</span>`+colsH([['1,000 chats (kWh)',sh.c,'#62e4ff'],['1,000 clips (kWh)',vd.c,'#ff5fa2']],'')},
 {t:'Zoom out to the whole system',p:`The IEA estimates data centres used ${outv(2024)} TWh in 2024 and projects ${outv(2030)} TWh by 2030 and about ${num(outv(2035),0)} TWh by 2035. These cover every data-centre use, not just AI.`,s:`${(outv(2030)/outv(2024)).toFixed(1)}× in six years`,v:()=>colsH([['2024',outv(2024),'#62e4ff'],['2030',outv(2030),'#8b7bff'],['2035',outv(2035),'#ff5fa2']],' TWh')},
 {t:'Your move',p:'Define the workload, pick the grid and volume, then read the range and the evidence together. The lab does the arithmetic and draws the result.',s:'Wh → kWh → × grid → gCO₂e',v:()=>`<div class="eq" style="font-size:20px"><span style="padding:12px 16px;border-radius:12px;background:rgba(139,123,255,.18)">Runs × Wh</span> → <span style="padding:12px 16px;border-radius:12px;background:rgba(139,123,255,.18)">kWh</span> → <span style="padding:12px 16px;border-radius:12px;background:rgba(139,123,255,.18)">× g/kWh</span> → <b style="color:#7dffb2">gCO₂e</b></div><div class="acts"><button class="btn pri" data-go="lab">Open the scenario lab</button><button class="btn" data-go="globe">Spin the globe</button></div>`}];
function initStory(){
 const scenes=[['art-0.webp','I pressed Send. Where does my question go?'],['art-1.webp','Inside the racks, the answer takes energy. But how much?'],['art-2.webp','That electricity has a different footprint in every country.'],['art-2.webp','Let’s send the very same question to two different grids.'],['art-1.webp','A short answer and a video are not the same job.'],['art-3.webp','Now imagine millions of requests, across thousands of servers.'],['art-0.webp','What happens next is up to us.']];
 const names=['THE REQUEST','THE MACHINE','THE PLANET','THE EXPERIMENT','THE CHOICE','THE BIG PICTURE','THE NEXT MOVE'];
 $('#steps').innerHTML=STEPS.map((s,i)=>`<article class="comic-chapter" id="chapter-${i+1}" data-i="${i}"><header class="chapter-title"><span>CHAPTER ${String(i+1).padStart(2,'0')} / ${names[i]}</span><h2>${s.t}</h2></header><div class="comic-scene"><img src="assets/story/${scenes[i][0]}" alt="${names[i].toLowerCase()} illustration from the notebook"><div class="speech"><span>FIELD NOTES</span>${scenes[i][1]}</div></div><div class="comic-grid"><div class="comic-copy"><p>${s.p}</p><strong>${s.s}</strong></div><div class="comic-evidence"><div class="evidence-label">THE EVIDENCE</div>${s.v()}${i===0?'<p class="note mu">Logarithmic scale · reference Wh per defined run.</p>':''}</div></div></article>`).join('');
 const activate=e=>{if(e.classList.contains('on'))return;e.classList.add('on');e.querySelectorAll('[data-c]').forEach(x=>count(x,+x.dataset.c,+x.dataset.d||(+x.dataset.c<10?1:0),1000));e.querySelectorAll('i[data-h]').forEach(x=>x.style.height=x.dataset.h+'%')};
 const ob=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){activate(e.target);const i=+e.target.dataset.i;$('#reading').textContent=`Chapter ${i+1} of ${STEPS.length}`;$('#reading-bar').style.width=(i+1)/STEPS.length*100+'%'}}),{threshold:.16});$$('.comic-chapter').forEach(e=>ob.observe(e));
 $('#read-story').onclick=e=>{e.preventDefault();$('#chapter-1').scrollIntoView({behavior:'smooth'})};
}

/* ---------- LIVE PRESENTATION ---------- */
const bars=[FR,byI.NOR,byI.USA,byI.CHN,DZ,byI.IND].filter(Boolean).sort((a,b)=>a.ci-b.ci);
const px=(id)=>`<div id="${id}" class="plot"></div>`;
const SL=[
 [[`<div class="kick">Global AI Carbon Observatory</div><h1>After you press Send</h1>`,'Welcome aboard. This is the story of one AI request, travelling from your screen to the power grid that feeds it.'],
  [`<p>${C.length} electricity grids · ${K.length} standard workloads · real TokWatt data</p>`,`Everything you will see comes from the TokWatt database: ${C.length} national and territorial grids and ${K.length} standard workloads.`],
  [`<p class="mu">Use → and ← or the buttons below. Press Esc to leave.</p>`,'You are in control. Press Next to move forward, or Back to return to the previous message.']],
 [[`<h2>One short chat answer needs</h2>`,'Start small. Imagine you ask a chatbot one short question.'],
  [`<div class="bigstat"><span data-c="${sh.c}" data-d="2">0</span> Wh</div>`,`The reference energy is ${sh.c} watt-hours. That is only about ${(sh.c/T.phone*100).toFixed(1)} percent of one smartphone charge.`],
  [`<div class="cards"><div><small class="mu">Lowest published</small><b>${sh.lo} Wh</b></div><div><small class="mu">Highest published</small><b>${sh.hi} Wh</b></div></div>`,`But studies disagree. They count different machines, so the same answer ranges from ${sh.lo} to ${sh.hi} watt-hours.`]],
 [[`<h2>Three steps turn energy into carbon</h2>`,'How do we get from energy to carbon? Three simple steps.'],
  [`<div class="eq"><span>Runs × Wh per run</span><em>÷ 1000</em><span>kWh</span></div>`,'First, multiply the number of runs by the energy per run, then divide by a thousand to get kilowatt-hours.'],
  [`<div class="eq"><span>kWh</span><em>×</em><span>grid g/kWh</span><em>=</em><span style="background:rgba(125,255,178,.2)">gCO₂e</span></div>`,'Second, multiply by the carbon intensity of the local grid. The result is grams of CO₂ equivalent.'],
  [`<p>Cooling water: facility kWh ÷ PUE ${T.pue} × WUE ${T.wue} L/kWh.</p>`,`Third, water. Divide by the efficiency factor, then multiply by the water factor of ${T.wue} litres per kilowatt-hour.`]],
 [[`<h2>The grid spread is ${num(spread,0)}×</h2>`,'Now the key variable: where the request runs.'],
  [px('s3'),`Each bar counts grids. Most sit between 100 and 700 grams per kilowatt-hour, but the tails are very long.`,()=>Plotly.react('s3',[{type:'histogram',x:C.map(c=>c.ci),nbinsx:28,marker:{color:PAL.vio,line:{color:'#03040f',width:1}}}],LAY({shapes:[{type:'line',x0:WORLD,x1:WORLD,y0:0,y1:1,yref:'paper',line:{color:PAL.sun,dash:'dash',width:2}}],annotations:[{x:WORLD,y:1,yref:'paper',text:'World '+num(WORLD),showarrow:false,font:{color:PAL.sun},yanchor:'bottom'}],xaxis:{title:'gCO₂e/kWh',gridcolor:'rgba(143,151,196,.2)'}}),CFG)],
  [`<div class="cards"><div>${flag(gMin)}<small class="mu">Cleanest</small><b>${gMin.name}</b>${num(gMin.ci)} g/kWh</div><div>${flag(gMax)}<small class="mu">Most intensive</small><b>${gMax.name}</b>${num(gMax.ci)} g/kWh</div></div>`,`The cleanest grid is ${gMin.name}. The most carbon-intensive is ${gMax.name}, about ${num(spread,0)} times higher.`]],
 [[`<h2>Same 1,000 chats, different country</h2>`,'Keep the request fixed and change only the country.'],
  [`<div class="cols" style="height:min(40vh,300px)">${bars.map(c=>`<div><span data-c="${sh.c*c.ci}">0</span> g<i data-h="${c.ci/bars.at(-1).ci*100}" style="background:${cs(c.ci/900)}"></i>${flag(c)}${c.name}</div>`).join('')}</div>`,`Same energy, ${bars.length} countries. ${bars[0].name} emits ${fmt(sh.c*bars[0].ci)}. ${bars.at(-1).name} emits ${fmt(sh.c*bars.at(-1).ci)}.`],
  [`<div class="cards"><div><small class="mu">Algeria vs France</small><b>${(DZ.ci/FR.ci).toFixed(1)}×</b></div></div>`,`Algeria's grid is ${(DZ.ci/FR.ci).toFixed(1)} times more carbon-intensive than France's, so the same chats carry that much more carbon.`]],
 [[`<h2>The request matters as much as the place</h2>`,'Now flip it. Keep the grid, change the request.'],
  [px('s5'),`Energy per run spans ${num(wRatio,0)} times across the 19 workloads, on a log scale.`,()=>Plotly.react('s5',[{type:'bar',orientation:'h',y:topK.map(a=>a.label),x:topK.map(a=>a.c),marker:{color:topK.map((a,j)=>cs(j/topK.length*.9))}}],LAY({margin:{l:170,r:16,t:6,b:40},xaxis:{type:'log',title:'Wh per run',gridcolor:'rgba(143,151,196,.2)'}}),CFG)],
  [`<div class="cards"><div><small class="mu">Video clip vs short chat</small><b>${num(vd.c/sh.c,0)}×</b></div></div>`,`One video clip needs ${vd.c} watt-hours. That is ${num(vd.c/sh.c,0)} times a short chat. Choosing the right tool is a climate decision too.`]],
 [[`<h2>Zoom out: data centres at scale</h2>`,'Now zoom out to the whole system.'],
  [px('s6'),`The International Energy Agency estimates ${outv(2024)} terawatt-hours in 2024, and projects ${outv(2030)} by 2030.`,()=>{const g=[...new Set(io.map(r=>r.source_id+' '+r.kind))];Plotly.react('s6',g.map((k,j)=>{const rr=io.filter(r=>r.source_id+' '+r.kind===k).sort((a,b)=>a.year-b.year);return{type:'scatter',mode:'lines+markers',name:k,x:rr.map(r=>r.year),y:rr.map(r=>r.value),line:{width:3,dash:k.includes('projection')?'dot':'solid',color:[PAL.sky,PAL.sun,PAL.coral,PAL.vio][j%4]},marker:{size:11}}}),LAY({yaxis:{title:'TWh',gridcolor:'rgba(143,151,196,.2)'},xaxis:{title:'Year',gridcolor:'rgba(143,151,196,.2)'}}),CFG)}],
  [`<div class="cards"><div><small class="mu">2024 → 2030</small><b>${(outv(2030)/outv(2024)).toFixed(1)}×</b></div></div>`,'That is more than double in six years. These figures include every data-centre use, not only AI.']],
 [[`<h2>Now it is your turn</h2>`,'That was the journey of one request. Now you can explore it yourself.'],
  [`<p>Spin the flag globe, run your own scenario, or read the data story.</p>`,'Spin the globe to explore any country, test your own scenario in the lab, or scroll through the data story.'],
  [`<div class="acts" style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn pri" data-go="globe">Flag globe</button><button class="btn" data-go="lab">Scenario lab</button><button class="btn" data-go="story">Data story</button></div>`,'Thank you for watching. The ideas to keep: define the unit, pick the grid, and read the range.']]];
const FLAT=SL.flatMap((s,si)=>s.map((it,bi)=>({si,bi})));
let fi=-1,auto=null,autoPlaying=false,typeT=null,dbg=null,drawnIt={};
function typeSay(t){const n=$('#nar'),p=$('#nt');clearInterval(typeT);let i=0;p.textContent='';n.classList.add('talk');typeT=setInterval(()=>{i+=2;p.textContent=t.slice(0,i);if(i>=t.length){clearInterval(typeT);n.classList.remove('talk');if(autoPlaying){clearTimeout(auto);auto=setTimeout(fwd,2400)}}},26)}
function fwd(){if(fi<FLAT.length-1)step(fi+1);else stopAuto()}
function step(f){f=Math.max(0,Math.min(FLAT.length-1,f));const{si,bi}=FLAT[f];clearTimeout(auto);auto=null;
  $$('.sl').forEach((s,k)=>{s.classList.toggle('on',k===si);s.inert=k!==si;if(k===si)s.querySelectorAll('.it').forEach((it,j)=>{it.classList.toggle('on',j<=bi);it.inert=j>bi})});
  const it=SL[si][bi],el=$$('.sl')[si].querySelectorAll('.it')[bi];
  if(it[2]&&!drawnIt[si+'-'+bi]){drawnIt[si+'-'+bi]=1;setTimeout(()=>{if($('#deck').classList.contains('open'))it[2]()},60)}
  el.querySelectorAll('[data-c]').forEach(e=>count(e,+e.dataset.c,+e.dataset.d||(+e.dataset.c<10?1:0),1500));setTimeout(()=>el.querySelectorAll('i[data-h]').forEach(e=>e.style.height=e.dataset.h+'%'),80);
  if(dbg)dbg.slide(si,bi);fi=f;
  const positions=['right','left','right','left','right','left','right','left'];
  $('#deck').dataset.side=positions[si];$('#deck').dataset.beat=String(bi%2);
  $('#deck-chapter').textContent=`SCENE ${si+1} / ${SL.length} · ${['The request','Energy','The equation','World grids','Controlled comparison','Workload choice','Global outlook','Your move'][si]}`;
  $('#pv').disabled=f===0;$('#nx').disabled=f===FLAT.length-1;
  $$('#dots i').forEach((d,k)=>{d.className=k<si?'done':k===si?'on':''});typeSay(it[1])}
function stopAuto(){clearTimeout(auto);auto=null;autoPlaying=false;const b=$('#ap');if(b){b.textContent='▶ Auto play';b.setAttribute('aria-pressed','false')}}
function closeDeck(){stopAuto();clearInterval(typeT);$('#deck').classList.remove('open');document.body.classList.remove('deck-open');if(document.fullscreenElement)document.exitFullscreen();if(dbg)dbg.stop()}
function initPresent(){
  $('#slides').innerHTML=SL.map(s=>`<div class="sl">${s.map(it=>`<div class="it">${it[0]}</div>`).join('')}</div>`).join('');
  $('#dots').innerHTML=SL.map((_,i)=>`<i data-i="${i}" title="Slide ${i+1}"></i>`).join('');
  $('#dots').onclick=e=>{const i=e.target.dataset.i;if(i!==undefined){fi=-2;step(FLAT.findIndex(x=>x.si==i&&x.bi===0))}};
  $('#start').onclick=async()=>{$('#deck').classList.add('open');document.body.classList.add('deck-open');if(!dbg){try{dbg=deckScene($('#dbg'))}catch(e){console.warn('3D presentation unavailable',e);dbg={start(){},stop(){},slide(si){$('#dbg').style.backgroundImage=`url(assets/story/art-${[0,1,1,2,2,1,3,0][si]}.webp)`;$('#dbg').classList.add('scene-fallback')}}}}dbg.start();fi=-1;drawnIt={};$$('.it').forEach(e=>e.classList.remove('on'));step(0)};
  $('#nx').onclick=()=>{stopAuto();fwd()};$('#pv').onclick=()=>{stopAuto();step(fi-1)};$('#dx').onclick=closeDeck;
  $('#ap').onclick=()=>{if(autoPlaying)return stopAuto();autoPlaying=true;$('#ap').textContent='❚❚ Pause auto';$('#ap').setAttribute('aria-pressed','true');if(!$('#nar').classList.contains('talk'))auto=setTimeout(fwd,1800)};
  $('#fs').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('#deck').requestFullscreen&&$('#deck').requestFullscreen();
  addEventListener('keydown',e=>{if(!$('#deck').classList.contains('open'))return;if(['ArrowRight',' ','PageDown'].includes(e.key)){e.preventDefault();stopAuto();fwd()}if(['ArrowLeft','PageUp'].includes(e.key)){stopAuto();step(fi-1)}if(e.key==='Escape')closeDeck();if(e.key==='f')$('#fs').click()});
}
show(location.hash.slice(1)||'home');
