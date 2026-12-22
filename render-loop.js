// Single-flight animation scheduler. A controls "change" event can be
// dispatched synchronously while draw() updates the camera; never enqueue
// another frame until the current callback has finished.
export function createFrameLoop({draw,continuous=()=>false,maxFps=60,requestFrame=requestAnimationFrame,cancelFrame=cancelAnimationFrame}){
 let enabled=false,dirty=false,pending=null,inFrame=false,lastDraw=null,drawCount=0;
 const interval=1000/maxFps;
 function schedule(){
  if(enabled&&!inFrame&&pending===null&&(dirty||continuous()))pending=requestFrame(tick)
 }
 function tick(time){
  pending=null;if(!enabled)return;
  if(lastDraw!==null&&time-lastDraw<interval-1){schedule();return}
  if(!dirty&&!continuous())return;
  inFrame=true;
  const delta=lastDraw===null?interval/1000:Math.min(.1,Math.max(0,(time-lastDraw)/1000));
  try{
   lastDraw=time;drawCount++;draw(time,delta);
   // Camera changes emitted from draw() are already painted by that draw.
   dirty=false;
  }finally{inFrame=false;schedule()}
 }
 return {
  request(){dirty=true;schedule()},
  enable(){enabled=true;lastDraw=null;dirty=true;schedule()},
  disable(){enabled=false;dirty=false;lastDraw=null;if(pending!==null)cancelFrame(pending);pending=null},
  get state(){return {enabled,pending:pending!==null,inFrame,drawCount}}
 };
}
