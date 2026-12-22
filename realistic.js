import * as THREE from 'three';
import {GLTFLoader} from './GLTFLoader.js';
import {OrbitControls} from './OrbitControls.js';
import {createFrameLoop} from './render-loop.js?v=4';
import {extraction} from './scroll-state.js?v=3';
async function start(){
// Let the short CSS reveal finish before creating the WebGL renderer.
await window.bouquetRevealReady;
const {books,openBook,list,disableFallback,enableFallback,getFallbackState}=window.bouquetData;
const stage=document.querySelector('.stage'),fallback=document.getElementById('scene'),tip=document.getElementById('tip');
const lowPower=matchMedia('(pointer: coarse)').matches||innerWidth<=850||(navigator.deviceMemory&&navigator.deviceMemory<=4)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4);
const antialias=!lowPower;
const options={antialias,alpha:true,powerPreference:'low-power',preserveDrawingBuffer:false};
const probe=document.createElement('canvas');const gl=probe.getContext('webgl2',options);if(!gl)return;
const renderer=new THREE.WebGLRenderer({canvas:probe,context:gl,...options});
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;renderer.shadowMap.enabled=false;
renderer.domElement.className='canvas';
renderer.domElement.setAttribute('aria-label','Buquê 3D realista. Arraste para girar e clique em uma revista.');
renderer.domElement.tabIndex=0;renderer.domElement.style.cssText='display:block;width:100%;height:100%;touch-action:none;position:absolute;inset:0;outline:none;opacity:0;pointer-events:none;';
stage.insertBefore(renderer.domElement,tip);
const scene=new THREE.Scene();
const camera=new THREE.OrthographicCamera(-3.5,3.5,4.1,-4.1,.1,100);
camera.position.set(0,.8,13); 
const controls=new OrbitControls(camera,renderer.domElement);
controls.target.set(0,.10,0);controls.enablePan=false;controls.enableZoom=true;controls.minZoom=.85;controls.maxZoom=1.7;controls.enableDamping=false;controls.rotateSpeed=.65;controls.minPolarAngle=.87;controls.maxPolarAngle=2.23;controls.autoRotateSpeed=1.5;controls.update();
// Ordinary wheel and vertical touch gestures scroll the pinned presentation.
// Ctrl+wheel (desktop) still zooms the model, and lateral dragging stays active.
renderer.domElement.addEventListener('wheel',e=>{
 if(document.documentElement.classList.contains('scroll-enabled')&&!e.ctrlKey&&!e.metaKey)e.stopImmediatePropagation()
},{capture:true,passive:true});
scene.add(new THREE.HemisphereLight(0xfff9ee,0xdfd2c3,2.35));
const key=new THREE.DirectionalLight(0xfff8ed,1.45);key.position.set(-5,8,7);key.castShadow=false;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-5;key.shadow.camera.right=5;key.shadow.camera.top=6;key.shadow.camera.bottom=-6;key.shadow.bias=-.00012;key.shadow.normalBias=.035;scene.add(key);
const fill=new THREE.DirectionalLight(0xf1f5ff,.7);fill.position.set(5,3,3);scene.add(fill);
const rim=new THREE.DirectionalLight(0xffe2ad,.85);rim.position.set(2,3,-6);scene.add(rim);
// Soft contact shadow on a transparent ground plane.
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
const sh=shadowCanvas.getContext('2d'),rad=sh.createRadialGradient(64,64,0,64,64,64);
rad.addColorStop(0,'rgba(60,37,20,.3)');rad.addColorStop(.35,'rgba(60,37,20,.17)');rad.addColorStop(1,'rgba(60,37,20,0)');sh.fillStyle=rad;sh.fillRect(0,0,128,128);
const shadow=new THREE.Mesh(new THREE.PlaneGeometry(3.8,3.3),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-3.42;scene.add(shadow);
let bookMeshes=[];
const group=new THREE.Group();scene.add(group);
const showcaseRoot=new THREE.Group();group.add(showcaseRoot);
let restRoot=null,bookInfo=[],activeChapter=-1,storyState={chapter:-1,amount:0};
const frontQuat=new THREE.Quaternion().setFromEuler(new THREE.Euler(.008,-.045,-.012));
function restoreBook(info){
 if(info.node.parent!==restRoot)restRoot.add(info.node);
 info.node.position.copy(info.position);info.node.quaternion.copy(info.quaternion);info.node.scale.copy(info.scale)
}
function applyStory(state){
 if(!restRoot||bookInfo.length!==5)return;
 const a=state.amount,i=a>0?state.chapter:-1;
 const was=activeChapter>=0;storyState=state;
 if(activeChapter!==i){
  if(activeChapter>=0)restoreBook(bookInfo[activeChapter]);
  activeChapter=i;
  if(i>=0)showcaseRoot.add(bookInfo[i].node)
 }
 if(i<0){restRoot.position.set(0,0,0);restRoot.scale.setScalar(1);restRoot.visible=true;shadow.visible=true;if(was){controls.reset();camera.zoom=1;camera.updateProjectionMatrix()}return}
 const {lift,settle,retreat}=extraction(a),info=bookInfo[i],book=info.node;
 // The magazine first rises above the paper rim, then faces the camera
 // while the rest of the bouquet withdraws beneath it.
 restRoot.scale.setScalar(1-.32*retreat);
 restRoot.position.set(-.72*retreat,-5.7*retreat,-1.0*retreat);
 restRoot.visible=retreat<.998;shadow.visible=retreat<.65;
 const lerp=THREE.MathUtils.lerp,fit=Math.min((camera.top-camera.bottom)*.84/2.8,(camera.right-camera.left)*.87/1.82);
 book.position.set(lerp(info.position.x,0,settle),lerp(info.position.y+.68*lift,.10,settle),info.position.z+.35*lift+2.5*settle);
 book.quaternion.copy(info.quaternion).slerp(frontQuat,settle);
 book.scale.copy(info.scale).multiplyScalar(lerp(1,fit,settle));
 if(controls.autoRotate)stopSpin();
 camera.position.set(0,.8,13);controls.target.set(0,.10,0);camera.zoom=1;camera.updateProjectionMatrix();controls.update()
}
let active=false,dragging=false,slowFrames=0,lastPaint=null,lastMotion=0,lastScroll=0,contextLost=false;
const mode=document.getElementById('quality'),turn=document.getElementById('turn'),reset=document.getElementById('reset');
function updateTurn(){turn.lastChild.textContent=controls.autoRotate?' Parar':' Girar'}
function stopSpin(){controls.autoRotate=false;updateTurn();slowFrames=0;lastPaint=null;}
function render(time,delta){
 if(!active)return;
 if(controls.autoRotate)controls.update(delta);
 const started=performance.now();
 renderer.render(scene,camera);
 const costly=performance.now()-started>65;
 const moving=controls.autoRotate||(dragging&&time-lastMotion<200)||(lastScroll>0&&time-lastScroll<180);
 if(moving&&(costly||(lastPaint!==null&&time-lastPaint>140)))slowFrames++;
 else slowFrames=Math.max(0,slowFrames-1);
 lastPaint=time;
 // Preserve the gift if the device cannot sustain real-time rendering.
 if(slowFrames>=6)queueMicrotask(()=>{if(active)useLite(true)});
}
const frames=createFrameLoop({draw:render,continuous:()=>active&&controls.autoRotate,maxFps:lowPower?30:60});
function resize(){
 const width=stage.clientWidth,height=stage.clientHeight;if(!width||!height)return;
 const aspect=width/height,half=Math.max(4.3,3.56/aspect);
 camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();
 // A bounded drawing buffer matters much more than CSS/device pixel density.
 const budget=lowPower?360000:850000;
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,lowPower?1:1.25,Math.sqrt(budget/(width*height))));
 renderer.setSize(width,height,false);if(storyState.amount>0)applyStory(storyState);frames.request()
}
controls.addEventListener('change',()=>frames.request());
controls.addEventListener('start',()=>{dragging=true;lastMotion=performance.now();stopSpin();tip.classList.add('hide');frames.request()});
controls.addEventListener('end',()=>{dragging=false;frames.request()});
function realButtons(){
 reset.onclick=()=>{stopSpin();applyStory({chapter:-1,amount:0});controls.reset();frames.request()};
 turn.onclick=()=>{controls.autoRotate=!controls.autoRotate;slowFrames=0;lastPaint=null;updateTurn();frames.request()}
}
function useLite(automatic=false){
 if(!active)return;
 const heading=controls.getAzimuthalAngle();
 active=false;stopSpin();frames.disable();controls.enabled=false;dragging=false;
 renderer.domElement.style.display='none';renderer.domElement.tabIndex=-1;renderer.domElement.setAttribute('aria-hidden','true');
 enableFallback(heading);mode.hidden=contextLost;mode.lastChild.textContent=' 3D livre';mode.setAttribute('aria-pressed','true');
 if(automatic)mode.title='Modo leve ativado para evitar travamentos';
}
function useReal(){
 if(contextLost)return;
 const angle=getFallbackState().current*2*Math.PI/24;
 disableFallback();controls.enabled=true;controls.autoRotate=false;
 let pos=camera.position.clone().sub(controls.target),sphere=new THREE.Spherical().setFromVector3(pos);sphere.theta=angle;
 camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sphere));controls.update();
 active=true;renderer.domElement.style.display='block';renderer.domElement.style.opacity='1';renderer.domElement.style.pointerEvents='auto';
 renderer.domElement.tabIndex=0;renderer.domElement.removeAttribute('aria-hidden');fallback.style.visibility='hidden';fallback.setAttribute('aria-hidden','true');fallback.tabIndex=-1;
 mode.hidden=false;mode.lastChild.textContent=' Modo leve';mode.setAttribute('aria-pressed','false');mode.title='Usar vistas pré-renderizadas para uma rotação mais leve';
 realButtons();resize();frames.enable();if(window.bouquetScrollState){applyStory(window.bouquetScrollState);frames.request()}
}
window.bouquetData.showcaseReal=state=>{
 if(!active)return false;
 if(document.hidden||document.getElementById('dialog').open)return true;
 const now=performance.now();
 if(now-lastScroll>200){lastPaint=null;slowFrames=0}
 lastScroll=now;applyStory(state);frames.request();return true
};
mode.onclick=()=>active?useLite():useReal();
document.addEventListener('visibilitychange',()=>{if(!active)return;if(document.hidden){stopSpin();frames.disable();dragging=false}else{frames.enable()}});
document.getElementById('choose').addEventListener('click',()=>{if(active){stopSpin();frames.request()}});
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;useLite(true);mode.hidden=true});
const raycaster=new THREE.Raycaster(),mouse=new THREE.Vector2();
function intersect(e){const r=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(mouse,camera);const hits=raycaster.intersectObjects(group.children,true);return hits.length?hits[0].object.userData.bookIndex??-1:-1}
let press=null,lastHover=0;
renderer.domElement.addEventListener('pointerdown',e=>{press={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false};lastMotion=performance.now()});
renderer.domElement.addEventListener('pointerup',e=>{
 if(press&&press.id===e.pointerId&&!press.moved&&Math.hypot(e.clientX-press.x,e.clientY-press.y)<6){
  let i=intersect(e);if(i>=0){stopSpin();openBook(i)}
 }
 press=null;dragging=false;frames.request()
});
renderer.domElement.addEventListener('pointermove',e=>{
 if(press){lastMotion=performance.now();if(Math.hypot(e.clientX-press.x,e.clientY-press.y)>6)press.moved=true;return}
 if(e.pointerType!=='mouse'||performance.now()-lastHover<100)return;
 lastHover=performance.now();let i=intersect(e);renderer.domElement.style.cursor=i>=0?'pointer':'grab'
});
renderer.domElement.addEventListener('pointercancel',()=>{press=null;dragging=false;stopSpin();frames.request()});
renderer.domElement.addEventListener('pointerleave',()=>{renderer.domElement.style.cursor='grab'});
renderer.domElement.addEventListener('keydown',e=>{if(e.key==='Enter'){stopSpin();if(activeChapter>=0)openBook(activeChapter);else list();return}if(e.key.startsWith('Arrow')){e.preventDefault();stopSpin();let p=camera.position.clone().sub(controls.target),s=new THREE.Spherical().setFromVector3(p);s.theta+=(e.key==='ArrowRight'?-.18:e.key==='ArrowLeft'?.18:0);s.phi=THREE.MathUtils.clamp(s.phi+(e.key==='ArrowDown'?.1:e.key==='ArrowUp'?-.1:0),.87,2.23);camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(s));controls.update();frames.request()}});
async function init(){
 try{
 const gltf=await new GLTFLoader().loadAsync('./buque-artesanal.glb?v=4');
 let found=new Set();
 gltf.scene.traverse(o=>{
  const chapter=/^chapter_(\d{2})$/.exec(o.name);
  const index=Number.isInteger(o.userData.bookIndex)?o.userData.bookIndex:chapter?Number(chapter[1])-1:null;
  if(index!==null&&index>=0&&index<books.length){
   if(chapter&&!bookInfo[index])bookInfo[index]={node:o,position:o.position.clone(),quaternion:o.quaternion.clone(),scale:o.scale.clone()};
   o.traverse(child=>{if(child.isMesh){child.userData.bookIndex=index;bookMeshes.push(child);found.add(index)}})
  }
  if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}
 });
 if(found.size!==5||bookInfo.filter(Boolean).length!==5)throw new Error('O modelo não tem cinco HQs identificáveis');
 restRoot=gltf.scene;group.add(restRoot);
 }catch(error){console.warn('GLB indisponível; as vistas renderizadas permanecem disponíveis.',error);renderer.dispose();renderer.domElement.remove();return}

 // Keep a single renderer active. A normal visit still starts with the actual 3D asset.
 controls.saveState();new ResizeObserver(()=>{if(active)resize()}).observe(stage);
 useReal();
}
await init().catch(err=>{console.warn('Modelo avançado indisponível, mantendo a prévia leve.',err);renderer.dispose();renderer.domElement.remove();enableFallback(0)});
}
start().catch(err=>console.warn('Renderização WebGL não disponível; mantendo o modo compatível.',err));
