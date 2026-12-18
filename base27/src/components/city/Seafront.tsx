import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { targetBounds, rayHitsTarget } from './districtTargets';
import type { CameraPose } from './framing';
import { ArrowUp, ArrowUpLeft, ArrowUpRight, CornerDownLeft, MousePointerClick } from 'lucide-react';
import { facadeHit, trip, selectTrip, fromRoad, toRoad, morePort, moreStage, venues, operators, fork, pier, quay, stadium, hall, seats, towers, type Trip } from './Blocks';

type Scene='invite'|'pier'|'port'|'gate'|'hall'|'stands'|'back'|'walk';
function scene(s:number):Scene{
 if(s<41)return 'invite';
 if(s>=239 && s<=260)return 'pier';
 if(s<239||s>towers+4)return 'walk';
 if(trip==='port'){
  if(s>=277 && s<290+morePort)return 'port';
  return 'back';
 }
 if(s>=287+morePort && s<=320+morePort)return 'gate';
 if(trip==='arena'){
  if(s>=hall-6.5 && s<hall+8+moreStage)return 'hall';
  if(s>=seats-5 && s<=seats+10)return 'stands';
 }
 return 'back';
}
export function Seafront({ar,active,enter}:{ar:boolean;active:boolean;enter:(slug:string)=>void}){
 const root=useRef<HTMLDivElement>(null);
 const [current,set]=useState<Scene>('walk'), [show,choose]=useState(false);
 const [moving,travel]=useState(false),cancel=useRef<()=>void>(()=>{});
 const currentRef=useRef<Scene>('walk');
 function go(at:number,duration:number,route?:Trip){
   const walk=root.current?.closest<HTMLElement>('.walk');
   if(!walk)return;
   cancel.current();choose(false);
   const stride=Number(walk.dataset.stride)||64,from=walk.scrollTop;
   const start=toRoad(from/stride);
   if(route)selectTrip(route);
   const goal=fromRoad(at)*stride;
   if(matchMedia('(prefers-reduced-motion: reduce)').matches||Math.abs(goal-from)<2){walk.scrollTop=goal;return}
   const events=['pointerdown','wheel','keydown','touchstart'];
   let id=0,clock=0,last=performance.now();
   const stop=()=>{
     cancelAnimationFrame(id);
     for(const name of events)window.removeEventListener(name,stop,true);
     cancel.current=()=>{};travel(false);
   };
   cancel.current=stop;travel(true);
   for(const name of events)window.addEventListener(name,stop,{capture:true,passive:true});
   function tick(now:number){
    clock+=Math.min(145,Math.max(0,now-last));last=now;
    const t=Math.min(1,clock/duration);
    if(t>=1){walk!.scrollTop=goal;stop();return}
    const ease=.5-.5*Math.cos(t*Math.PI);
    walk!.scrollTop=fromRoad(start+(at-start)*ease)*stride;
    id=requestAnimationFrame(tick);
   }
   id=requestAnimationFrame(tick);
 }
 function leave(){
   const s=Number(root.current?.parentElement?.dataset.distance)||fork;
   const stop=trip==='port'?pier:trip==='arena'?stadium:fork;
   go(stop,Math.min(3900,Math.max(1120,Math.abs(s-stop)*63)));
 }
 function take(route:Trip){
   if(route==='port')go(quay,3820,route);
   else if(route==='arena')go(stadium,3100,'towers');
   else go(towers,4160,route);
 }
 useLayoutEffect(()=>{
   const viewport=root.current?.parentElement;
   const walk=viewport?.closest<HTMLElement>('.walk');
   if(!viewport||!walk)return;
   let last:Scene|undefined;
   const sync=()=>{
    const s=Number(viewport.dataset.distance??0),value=scene(s);
    if(last!==value){
      last=currentRef.current=value;set(value);choose(false);
    }
   };
   const observer=new MutationObserver(sync);
   observer.observe(viewport,{attributes:true,attributeFilter:['data-distance']});sync();
   let x=0,y=0,valid=false;
   function start(e:TouchEvent){
     valid=active&&e.touches.length===1;
     if(!valid)return;
     x=e.touches[0].clientX;y=e.touches[0].clientY;
     if(x<24||x>window.innerWidth-24)valid=false;
   }
   function end(e:TouchEvent){
     if(!valid||!e.changedTouches.length)return;
     valid=false;
     const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
     if(Math.abs(dx)<58||Math.abs(dx)<Math.abs(dy)*1.75)return;
     const view=currentRef.current;
     if(view==='pier'||view==='gate'||view==='walk'||view==='invite')return;
     if(trip==='arena'?dx<0:trip==='port'?dx>0:true)leave();
   }
   const abort=()=>{valid=false};
   walk.addEventListener('touchstart',start,{passive:true});
   walk.addEventListener('touchend',end,{passive:true});
   walk.addEventListener('touchcancel',abort,{passive:true});
   return ()=>{observer.disconnect();cancel.current();
    walk.removeEventListener('touchstart',start);walk.removeEventListener('touchend',end);walk.removeEventListener('touchcancel',abort)};
 },[active]);
 // Keep the touch surface attached to the painted object. No React
 // state updates per frame and no drawing buffer reads.
 useLayoutEffect(()=>{
   const el=root.current,viewport=el?.parentElement;
   if(!el||!viewport||moving||show||!active||!['pier','gate','port','hall','back','walk'].includes(current))return;
   const targets=Array.from(el.querySelectorAll<HTMLElement>('.physical-door'));
   let w=viewport.clientWidth,h=viewport.clientHeight;
   const place=()=>{
    const s=Number(viewport.dataset.distance);
    if(!Number.isFinite(s))return;
    for(const button of targets){
     if(!button.hasAttribute('data-stadium')&&!['pier','gate','port','hall'].includes(current))continue;
     const camera=viewport.dataset.camera?JSON.parse(viewport.dataset.camera) as CameraPose:undefined;
     const kind=button.hasAttribute('data-marker')?'marker':current;
     const rect=button.hasAttribute('data-stadium')
       ? (viewport.dataset.stadium ? viewport.dataset.stadium.split(',').map(Number) : undefined)
       : camera?targetBounds(camera,kind,w,h):facadeHit(s,w,h,current,button.hasAttribute('data-marker'));
     if(!rect){button.style.cssText='display:none';continue}
     const [x,y,width,height]=rect;
     button.style.cssText='left:'+x+'px;top:'+y+'px;width:'+width+'px;height:'+height+'px;transform:none';
    }
   };
   const watch=new MutationObserver(place);
   watch.observe(viewport,{attributes:true,attributeFilter:['data-distance']});
   const resize=new ResizeObserver(()=>{w=viewport.clientWidth;h=viewport.clientHeight;place()});
   resize.observe(viewport);place();
   return ()=>{watch.disconnect();resize.disconnect();for(const t of targets)t.style.cssText=''};
 },[current,active,moving,show]);
 const port=current==='port'||current==='pier',gate=current==='gate',inside=current==='hall',stands=current==='stands';
 const group=port?operators:venues, item=group[0];
 const project=inside||current==='port',approach=current==='pier'||gate;
 const caption=gate?(ar?'دخول الستيج':'Enter the arena'):current==='pier'?(ar?'إدارات الميناء':'Port offices'):group.length===1?(ar?item.ar:item.en):(ar?'الإدارات':'Offices');
 const action=()=>{
   if(gate){
     const s=Number(root.current?.parentElement?.dataset.distance)||0;
     if(s<stadium-3||s>stadium+8)return take('arena');
     return go(hall,2440,'arena');
   }
   if(current==='pier')return take('port');
   if(!project)return;
   if(group.length>1)choose(true);else enter(item.slug);
 };
 function physical(event:MouseEvent<HTMLButtonElement>,kind:string,callback:()=>void){
   const viewport=root.current?.parentElement;
   if(!viewport?.dataset.camera||event.detail===0){callback();return}
   const rect=viewport.getBoundingClientRect(), p=JSON.parse(viewport.dataset.camera) as CameraPose;
   if(rayHitsTarget(p,kind,event.clientX-rect.left,event.clientY-rect.top,rect.width,rect.height)){
     callback();
   }
 }
 const back=current!=='walk'&&current!=='invite'&&!approach;
 const single=project&&group.length===1;
 return <div ref={root} className="district-access" data-scene={current} dir={ar?'rtl':'ltr'} hidden={!active||moving}>
   {current==='invite'&&<div className="walk-invite"><MousePointerClick size={18}/>{ar?'اضغط على أي واجهة لاستكشاف المشروع':'Tap any storefront to explore the project'}</div>}
   {current==='pier'&&<nav className="quay-fork" dir="ltr" aria-label={ar?'اختر وجهتك':'Choose a destination'}>
     <button data-route="port" onClick={()=>take('port')}><ArrowUpLeft/><bdi>{ar?'الميناء':'Port'}</bdi></button>
     <button data-route="towers" onClick={()=>take('towers')}><ArrowUp/><bdi>{ar?'الأبراج':'Towers'}</bdi></button>
     <button data-route="arena" onClick={()=>take('arena')}><bdi>{ar?'الستيج':'Arena'}</bdi><ArrowUpRight/></button>
   </nav>}
   {!show&&!inside&&!stands&&current!=='port'&&<button data-stadium="" className="physical-door stadium-target" aria-label={ar?'التوجه إلى بوابة الملعب':'Approach stadium gate'} tabIndex={-1} onClick={e=>physical(e,'stadium',()=>take('arena'))}/>}
   {current==='pier'&&<button data-marker="" className="physical-door" aria-label={ar?'لوحة الميناء':'Port sign'} tabIndex={-1} onClick={e=>physical(e,'marker',action)}/>}
   {(project||approach)&&!show&&<button key={current} className="physical-door"  data-door={single?item.slug:undefined} aria-label={caption} tabIndex={-1} data-physical={current} onClick={e=>physical(e,current,action)}/>}
   {(back||gate)&&!show&&<div className="place-controls">
     <div className="local-actions">
      <button className="go-fork" onClick={leave}><CornerDownLeft size={15}/>{trip==='port'?(ar?'رجوع للممشى':'Back to promenade'):trip==='arena'?(ar?'رجوع للبوابة':'Back to gate'):(ar?'رجوع للميناء':'Back to port')}</button>
      {inside&&<button className="to-seats" onClick={()=>go(seats,3260)}>{ar?'المدرجات':'Stands'}<ArrowUpRight size={15}/></button>}
     </div>
     {(project||approach)&&<button className="district-entry" data-door={single?item.slug:undefined} data-action={project?'project':gate?'enter':'office'} onClick={action}>
        {project&&<strong>{port?(ar?'الميناء':'Port'):!single?(ar?'الفعاليات':'Events'):(ar?'مكتب ٠١':'Office 01')}</strong>}
        <bdi>{caption}</bdi><ArrowUpRight size={17}/>
     </button>}
     {stands&&<button className="to-hall" onClick={()=>go(hall,3020)}>{ar?'شركات الفعاليات':'Event companies'}<ArrowUpRight size={16}/></button>}
   </div>}
   {project&&show&&<div className="offices" role="group" aria-label={caption}>
      {group.map(o=><button key={o.slug} data-door={o.slug} onClick={()=>{choose(false);enter(o.slug)}}><bdi>{ar?o.ar:o.en}</bdi> ↗</button>)}
      <button onClick={()=>choose(false)}>{ar?'رجوع':'Back'}</button>
   </div>}
 </div>
}
