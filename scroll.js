import {scrollState} from './scroll-state.js?v=3';
const data=window.bouquetData,root=document.documentElement;
const runway=document.getElementById('scrollRunway'),shell=runway.querySelector('.shell');
const feature=document.getElementById('featured'),cover=document.getElementById('featuredCover'),title=document.getElementById('featuredTitle'),bar=document.getElementById('scrollProgress');
const instructions=document.getElementById('instructions'),tip=document.getElementById('tip');
const homeIntro=document.getElementById('homeIntro'),issueIntro=document.getElementById('issueIntro'),number=document.getElementById('issueNumber'),description=document.getElementById('issueDescription'),credits=document.getElementById('issueCredits');
const buttons=[...document.querySelectorAll('[data-chapter]')],reduced=matchMedia('(prefers-reduced-motion: reduce)');
const bookCount=data.books.length;
const details=[
 'Na capa, Vampira e Gambit unem forças entre explosões de energia dourada.',
 'Na capa, uma luta em torno de uma mesa de bilhar.',
 'Na capa, Vampira ganha destaque numa composição verde, dourada e roxa.',
 'Na capa, um instante romântico entre os dois, iluminado pelas cartas de Gambit.',
 'Na capa, a dupla enfrenta uma figura ameaçadora num tabuleiro de xadrez.'
];
let trigger=null,usingGSAP=false,distance=1,start=0,last=-1,chapter=-2,queued=0,resizeQueued=0,showing=false;
function present(progress,force=false){
 if(document.hidden||document.getElementById('dialog').open)return;
 const state=scrollState(progress,bookCount,reduced.matches);
 if(!force&&Math.abs(state.progress-last)<.000015)return;
 last=state.progress;window.bouquetScrollState=state;
 if(!data.showcaseReal?.(state))data.showcase?.(state);
 bar.style.transform='scaleX('+state.progress+')';
 // Keep details out of the way until a magazine begins to emerge.
 const show=state.chapter>=0&&state.amount>.22;
 if(show!==showing){
  showing=show;root.classList.toggle('story-detail',show);
  homeIntro.hidden=show;issueIntro.hidden=!show;
  document.getElementById('reset').lastChild.textContent=show?' Ver buquê':' Vista frontal';
  tip.textContent=show?'Role para ver a próxima HQ':'Role para retirar as HQs';
  tip.classList.remove('hide')
 }
 if(state.chapter!==chapter){
  chapter=state.chapter;
  buttons.forEach((button,i)=>{if(i===chapter)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current')});
  if(chapter>=0){
   const book=data.books[chapter],id=String(chapter+1).padStart(2,'0');
   feature.href=book.link;title.textContent='Ler capítulo '+id;cover.src=book.image;number.textContent=id;
   description.textContent=details[chapter];
   credits.textContent='Créditos na capa: Phillips · Gómez · Curiel'+(chapter===4?' · Protobunker':'');
   feature.setAttribute('aria-label','Ler '+book.title+' no Google Drive')
  }
 }
}
function measure(){
 const vh=window.innerHeight;
 distance=Math.round(Math.max(560,Math.min(950,vh*.95))*bookCount);
 const height=shell.offsetHeight;
 runway.style.height=(height+distance)+'px';
 shell.style.setProperty('--pin-top',Math.min(0,vh-height)+'px');
 start=runway.getBoundingClientRect().top+window.scrollY;
}
function progressNow(){return (window.scrollY-start)/distance}
function onScroll(){
 if(usingGSAP||queued)return;
 queued=requestAnimationFrame(()=>{queued=0;present(progressNow())})
}
function sync(force=false){present(trigger?.progress??progressNow(),force)}
function onResize(){
 if(resizeQueued)return;
 resizeQueued=requestAnimationFrame(()=>{resizeQueued=0;measure();if(trigger)trigger.refresh();sync()})
}
root.classList.add('scroll-enabled');instructions.textContent='Arraste para cima ou para baixo para retirar as HQs. Toque para ler.';tip.textContent='Role para retirar as HQs';measure();
if(window.gsap&&window.ScrollTrigger){
 gsap.registerPlugin(ScrollTrigger);gsap.config({autoSleep:30});ScrollTrigger.config({ignoreMobileResize:true});
 trigger=ScrollTrigger.create({trigger:runway,start:'top top',end:()=>'+='+distance,onUpdate:self=>present(self.progress),onRefresh:self=>present(self.progress)});
 usingGSAP=true
}
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('resize',onResize,{passive:true});
new ResizeObserver(onResize).observe(shell);
reduced.addEventListener?.('change',()=>sync(true));
document.getElementById('reset').addEventListener('click',()=>{window.scrollTo({top:start,behavior:'instant'});present(0,true)});
buttons.forEach((button,i)=>button.addEventListener('click',()=>{
 const goal=(i+1)/bookCount;
 window.scrollTo({top:start+distance*goal,behavior:reduced.matches||Math.abs(goal-progressNow())>.25?'instant':'smooth'});
 if(usingGSAP)trigger.update();
}));
document.getElementById('dialog').addEventListener('close',()=>sync(true));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync(true)});
// A vertical mouse drag on the model scrubs the same timeline. Touch uses
// native vertical scrolling; horizontal drags remain the original orbit.
const stage=document.querySelector('.stage');
let mouseDrag=null;
stage.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0)mouseDrag={id:e.pointerId,x:e.clientX,y:e.clientY,base:window.scrollY,vertical:false}},true);
stage.addEventListener('pointermove',e=>{
 if(!mouseDrag||mouseDrag.id!==e.pointerId)return;
 const dx=e.clientX-mouseDrag.x,dy=e.clientY-mouseDrag.y;
 if(!mouseDrag.vertical&&Math.abs(dy)>8&&Math.abs(dy)>Math.abs(dx)*1.25)mouseDrag.vertical=true;
 if(!mouseDrag.vertical)return;
 e.preventDefault();e.stopImmediatePropagation();
 window.scrollTo({top:mouseDrag.base-dy*1.5,behavior:'instant'})
},{capture:true,passive:false});
for(const event of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(event,()=>mouseDrag=null,true);
sync(true);
