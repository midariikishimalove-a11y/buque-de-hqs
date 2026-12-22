'use strict';
const books=[
  {
    "title": "Vampira & Gambit · 01",
    "sub": "Capítulo 01",
    "coverTitle": "VAMPIRA & GAMBIT",
    "palette": [
      "#183b60",
      "#61adcd",
      "#f7c357"
    ],
    "x": -1.48,
    "y": 1.66,
    "z": -0.4,
    "angle": 19,
    "link": "https://drive.google.com/file/d/1rbWXEARx-hMCJmWRwm07yOvjDA3SA4FF/view?usp=drive_link",
    "image": "capas-vampira-gambit-01.jpeg"
  },
  {
    "title": "Vampira & Gambit · 02",
    "sub": "Capítulo 02",
    "coverTitle": "VAMPIRA & GAMBIT",
    "palette": [
      "#7e2227",
      "#ea9b4d",
      "#f7dfb4"
    ],
    "x": 1.42,
    "y": 1.92,
    "z": -0.29,
    "angle": -17,
    "link": "https://drive.google.com/file/d/1Sy9Bd9a3Ueyqgb8RlZHbHY6bn-owdlNT/view?usp=drive_link",
    "image": "capas-vampira-gambit-02.jpeg"
  },
  {
    "title": "Vampira & Gambit · 03",
    "sub": "Capítulo 03",
    "coverTitle": "VAMPIRA & GAMBIT",
    "palette": [
      "#174e43",
      "#7eb273",
      "#f5d472"
    ],
    "x": -0.84,
    "y": 1.38,
    "z": 0.2,
    "angle": 10,
    "link": "https://drive.google.com/file/d/1nDiJIZY2eBm-xEkJoYj066T3CpYZq5lG/view?usp=drive_link",
    "image": "capas-vampira-gambit-03.jpeg"
  },
  {
    "title": "Vampira & Gambit · 04",
    "sub": "Capítulo 04",
    "coverTitle": "VAMPIRA & GAMBIT",
    "palette": [
      "#19364d",
      "#74a0bd",
      "#ecce6c"
    ],
    "x": 0.86,
    "y": 1.4,
    "z": 0.29,
    "angle": -9,
    "link": "https://drive.google.com/file/d/1ACkYHcMUJ5UretWvTIpkjXb2poSy2_De/view?usp=drive_link",
    "image": "capas-vampira-gambit-04.jpeg"
  },
  {
    "title": "Vampira & Gambit · 05",
    "sub": "Capítulo 05",
    "coverTitle": "VAMPIRA & GAMBIT",
    "palette": [
      "#832d63",
      "#e0a86a",
      "#fbdf42"
    ],
    "x": 0.02,
    "y": 1.05,
    "z": 0.83,
    "angle": -2,
    "link": "https://drive.google.com/file/d/1AF56abTN5vzjLRbonjKMTi82vo9GlItk/view?usp=drive_link",
    "image": "capas-vampira-gambit-05.jpeg"
  }
];
const C=document.getElementById('scene'),ctx=C.getContext('2d'),tip=document.getElementById('tip');
const dlg=document.getElementById('dialog'),body=document.getElementById('dialogBody'),title=document.getElementById('dialogTitle');
function openBook(i){if(books[i]?.link)window.open(books[i].link,'_blank','noopener,noreferrer')}
function list(){title.textContent='Escolha uma HQ';body.replaceChildren();let l=document.createElement('div');l.className='list';books.forEach((b,i)=>{let a=document.createElement('a'),im=document.createElement('img'),txt=document.createElement('div'),name=document.createElement('span'),sub=document.createElement('small');a.href=b.link;a.target='_blank';a.rel='noopener noreferrer';a.className='issue-link';im.src=b.image;im.alt='Capa da edição '+String(i+1).padStart(2,'0');name.textContent=b.title;sub.textContent='Abrir no Google Drive';txt.append(name,sub);a.append(im,txt);l.append(a)});body.append(l);if(!dlg.open)dlg.showModal()}
document.getElementById('choose').onclick=list;
document.getElementById('close').onclick=()=>dlg.close();dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
const N=24,MW=165,MH=195,RATIO=600/710;
const frames=Array.from({length:N},(_,i)=>({i,image:null,mask:null,loading:false}));
let W=1,H=1,rect={x:0,y:0,w:1,h:1},current=0,shown=-1,turning=false,drag=null,zoom=1,raf=0,last=0,enabled=true,angle=0;
function num(i){return String(i).padStart(2,'0')}
function normalize(i){return (i%N+N)%N}
function load(i){i=normalize(i);const f=frames[i];if(f.loading)return;f.loading=true;const im=new Image();im.onload=()=>{f.image=im;if(enabled&&(i===current||shown<0))draw()};im.onerror=()=>{f.loading=false};im.src='rotacao-'+num(i)+'.webp?v=3';fetch('rotacao-'+num(i)+'.bin?v=3').then(r=>{if(!r.ok)throw new Error('mask');return r.arrayBuffer()}).then(b=>{if(b.byteLength===MW*MH)f.mask=new Uint8Array(b)}).catch(()=>{})}
let story={chapter:-1,amount:0},storyRAF=0,bookHit=null;
const plates=Array.from({length:5},()=>({base:null,cover:null,requested:false}));
const layout=[[-1.19,1.99,-18],[1.20,2.07,18],[-.88,1.55,-12],[.02,1.13,0],[.88,1.53,12]];
const ease01=n=>{const x=Math.min(1,Math.max(0,n));return x*x*(3-2*x)};
const span=(n,a,b)=>ease01((n-a)/(b-a));
const lerp=(a,b,t)=>a+(b-a)*t;
function scheduleStory(){
 if(storyRAF||!enabled)return;
 storyRAF=requestAnimationFrame(()=>{storyRAF=0;draw()})
}
function plate(i){
 if(i<0||i>=plates.length)return;
 const record=plates[i];if(record.requested)return;record.requested=true;
 for(const [key,url] of [['base','retiradas-'+num(i+1)+'.webp'],['cover',books[i].image]]){
  const img=new Image();img.onload=()=>{record[key]=img;if(story.chapter===i)scheduleStory()};img.src=url
 }
}
function paintShowcase(){
 const i=story.chapter,a=story.amount;
 if(i<0||a<=0)return false;
 load(0);plate(i);const record=plates[i],front=frames[0].image;
 if(!front||!record.cover){return false}
 const lift=span(a,0,.40),settle=span(a,.25,1),retreat=span(a,.25,.94),fade=1-span(a,.70,1);
 const baseH=Math.min(H*.96,W*.96/RATIO),baseW=baseH*RATIO;
 const bx=(W-baseW)/2,by=(H-baseH)/2-3;
 const rw=baseW*(1-.32*retreat),rh=baseH*(1-.32*retreat),rx=(W-rw)/2-W*.075*retreat,ry=(H-rh)/2-3+H*.64*retreat;
 ctx.clearRect(0,0,W,H);
 if(fade>0){
  const remove=record.base?span(a,.025,.18):0;
  ctx.globalAlpha=fade;
  if(remove<1)ctx.drawImage(front,rx,ry,rw,rh);
  if(remove>0){ctx.globalAlpha=fade*remove;ctx.drawImage(record.base,rx,ry,rw,rh)}
  ctx.globalAlpha=1
 }
 // Project the original independent magazine into the rendered front view.
 const [x,y,tilt]=layout[i],viewportScale=baseH/8.45;
 const x0=bx+baseW/2+x*viewportScale,y0=by+baseH/2-(y-.10)*viewportScale;
 const initialH=2.8*viewportScale,ratio=record.cover.naturalWidth/record.cover.naturalHeight;
 const finalH=Math.min(H*.85,W*.87/ratio);
 const h=lerp(initialH,finalH,settle),w=h*ratio;
 const cx=lerp(x0,W/2,settle),cy=lerp(y0-viewportScale*.68*lift,H/2-2,settle);
 const rotation=lerp(tilt*Math.PI/180,-.012,settle),edge=Math.max(2,h*.015);
 const opacity=span(a,.025,.14);
 ctx.save();ctx.globalAlpha=opacity;ctx.translate(cx,cy);ctx.rotate(rotation);
 ctx.fillStyle='#100e0d75';ctx.fillRect(-w/2+edge*2,-h/2+edge*2,w+edge,h+edge);
 ctx.fillStyle='#e5ddc9';ctx.fillRect(-w/2,-h/2+edge,w+edge,h+edge);
 ctx.fillStyle='#b3a58d';ctx.fillRect(w/2,-h/2+edge,edge,h);
 ctx.fillStyle='#42382b';ctx.fillRect(-w/2,-h/2,w,h+edge);
 ctx.drawImage(record.cover,-w/2,-h/2,w,h);ctx.restore();
 bookHit={i,cx,cy,w,h,rotation};
 return true
}
let firstPaint=false;
function draw(){if(!enabled)return;bookHit=null;if(paintShowcase())return;const f=frames[current];load(current);if(f.image)shown=current;if(shown<0)return;const im=frames[shown].image,margin=0.96;let h=Math.min(H*margin,W*margin/RATIO)*zoom,w=h*RATIO;rect={x:(W-w)/2,y:(H-h)/2-3,w,h};ctx.clearRect(0,0,W,H);ctx.drawImage(im,rect.x,rect.y,rect.w,rect.h);if(!firstPaint){firstPaint=true;window.dispatchEvent(new Event('bouquet-front-ready'))}for(let i=1;i<=2;i++){load(current+i);load(current-i)}}
function resize(){let r=C.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,matchMedia('(pointer: coarse)').matches?1:1.25);W=r.width;H=r.height;C.width=Math.round(W*d);C.height=Math.round(H*d);ctx.setTransform(d,0,0,d,0,0);draw()}
function pick(x,y){if(bookHit){const {i,cx,cy,w,h,rotation}=bookHit,dx=x-cx,dy=y-cy,c=Math.cos(rotation),s=Math.sin(rotation);return Math.abs(dx*c+dy*s)<=w/2&&Math.abs(-dx*s+dy*c)<=h/2?i:-1}if(story.amount>0)return -1;if(shown<0||x<rect.x||y<rect.y||x>=rect.x+rect.w||y>=rect.y+rect.h)return -1;let f=frames[shown];if(!f.mask)return -1;let px=Math.floor((x-rect.x)/rect.w*MW),py=Math.floor((y-rect.y)/rect.h*MH);return f.mask[py*MW+px]-1}
function xy(e){let r=C.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]}
function setAngle(a){angle=a;let n=normalize(Math.round(angle));if(n!==current){current=n;draw()}}
function spin(t){raf=0;if(!turning||!enabled)return;if(last)setAngle(angle+(t-last)*.005);last=t;raf=requestAnimationFrame(spin)}
function stop(){turning=false;last=0;document.getElementById('turn').lastChild.textContent=' Girar';if(raf)cancelAnimationFrame(raf);raf=0}
function reset(){stop();angle=0;current=0;zoom=1;story={chapter:-1,amount:0};draw()}
C.addEventListener('pointerdown',e=>{stop();let[x,y]=xy(e);drag={x,y,a:angle,moved:false};C.setPointerCapture(e.pointerId);tip.classList.add('hide')});
C.addEventListener('pointermove',e=>{let[x,y]=xy(e);if(drag){if(Math.hypot(x-drag.x,y-drag.y)>5)drag.moved=true;if(drag.moved&&story.amount===0&&Math.abs(x-drag.x)>Math.abs(y-drag.y))setAngle(drag.a-(x-drag.x)/17)}else C.style.cursor=pick(x,y)>=0?'pointer':'grab'});
C.addEventListener('pointerup',e=>{if(drag&&!drag.moved&&Math.hypot(xy(e)[0]-drag.x,xy(e)[1]-drag.y)<6){let i=pick(...xy(e));if(i>=0)openBook(i)}drag=null;C.releasePointerCapture(e.pointerId)});
C.addEventListener('pointercancel',()=>drag=null);
C.addEventListener('wheel',e=>{if(document.documentElement.classList.contains('scroll-enabled')&&!e.ctrlKey&&!e.metaKey)return;e.preventDefault();zoom=Math.max(.9,Math.min(1.5,zoom-e.deltaY*.001));draw()},{passive:false});
C.addEventListener('keydown',e=>{if(e.key==='Enter'){if(story.chapter>=0&&story.amount>.22)openBook(story.chapter);else list()}if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();stop();setAngle(angle+(e.key==='ArrowRight'?1:-1))}});
function lightButtons(){document.getElementById('reset').onclick=reset;document.getElementById('turn').onclick=()=>{if(turning)stop();else{turning=true;last=0;document.getElementById('turn').lastChild.textContent=' Parar';raf=requestAnimationFrame(spin)}}}
lightButtons();
new ResizeObserver(resize).observe(C);load(0);resize();
// In the first view the stored rendered model works immediately; remaining
// views load on demand and then prefetch gradually.
let queue=[1,23,2,22,3,21,4,20,5,19,6,18,7,17,8,16,9,15,10,14,11,13,12];
let timer=null;
function prefetch(){
 if(timer!==null)return;
 timer=setInterval(()=>{if(!enabled||!queue.length){clearInterval(timer);timer=null;return}load(queue.shift())},260)
}
(window.bouquetRevealReady||Promise.resolve()).then(()=>{prefetch();plate(0)});
window.bouquetData={books,openBook,list,showcase(state){if(!enabled)return false;if(turning)stop();const was=story.amount>0;story=state;if(state.amount>0||was){current=0;angle=0;zoom=1}if(state.chapter>=0){plate(state.chapter);plate(state.chapter+1)}scheduleStory();return true},rotateTo(heading,scale=1){if(!enabled)return false;if(turning)stop();const next=normalize(Math.round(heading*N/(2*Math.PI))),oldZoom=zoom;angle=heading*N/(2*Math.PI);if(next!==current||Math.abs(scale-oldZoom)>.015){current=next;zoom=scale;draw()}return true},disableFallback(){enabled=false;stop();clearInterval(timer);timer=null},enableFallback(heading=0){enabled=true;stop();drag=null;zoom=1;story=window.bouquetScrollState||{chapter:-1,amount:0};angle=heading*N/(2*Math.PI);current=normalize(Math.round(angle));C.style.visibility='visible';C.removeAttribute('aria-hidden');C.tabIndex=0;lightButtons();resize();prefetch()},getFallbackState(){return {current,shown,ready:frames.filter(f=>f.image&&f.mask).length}},pick};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&enabled)stop()});
document.getElementById('choose').addEventListener('click',()=>{if(enabled)stop()});
