import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { targetBounds, rayHitsTarget } from './districtTargets';
import type { CameraPose } from './framing';
import { ArrowUp, ArrowUpLeft, ArrowUpRight, CornerDownLeft, MousePointerClick } from 'lucide-react';
import { trip, selectTrip, fromRoad, toRoad, morePort, venues, operators, fork, pier, quay, projectCount, stadiumProjectAt, isStadiumShowcase } from './Blocks';

type Scene='invite'|'pier'|'port'|'port-return'|'stands'|'walk';
function scene(s:number):Scene {
  if(s>=0&&s<41)return 'invite';
  if(s>=239&&s<=260)return 'pier';
  if(trip==='port'&&s>260&&s<304+morePort)return s>=277&&s<290+morePort?'port':'port-return';
  if(isStadiumShowcase(s))return 'stands';
  return 'walk';
}
export function Seafront({ar,active,enter}:{ar:boolean;active:boolean;enter:(slug:string)=>void}) {
  const root=useRef<HTMLDivElement>(null);
  const [current,set]=useState<Scene>('walk'),[show,choose]=useState(false);
  const [selected,setSelected]=useState(venues[0]);
  const [moving,travel]=useState(false),cancel=useRef<()=>void>(()=>{});
  const currentRef=useRef<Scene>('walk');
  function go(at:number,duration:number,port=false){
    const walk=root.current?.closest<HTMLElement>('.walk');
    if(!walk)return;
    cancel.current();choose(false);
    const stride=Number(walk.dataset.stride)||64,from=walk.scrollTop;
    const start=toRoad(from/stride);
    if(port)selectTrip('port');
    const goal=fromRoad(at)*stride;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches||Math.abs(goal-from)<2){walk.scrollTop=goal;return;}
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
      if(t>=1){walk!.scrollTop=goal;stop();return;}
      walk!.scrollTop=fromRoad(start+(at-start)*(.5-.5*Math.cos(t*Math.PI)))*stride;
      id=requestAnimationFrame(tick);
    }
    id=requestAnimationFrame(tick);
  }
  function leave(){
    const s=Number(root.current?.parentElement?.dataset.distance)||fork;
    go(pier,Math.min(3900,Math.max(1120,Math.abs(s-pier)*63)));
  }
  function continueWalk(){
    selectTrip('arena');
    go(268,1050);
  }
  useLayoutEffect(()=>{
    const viewport=root.current?.parentElement,walk=viewport?.closest<HTMLElement>('.walk');
    if(!viewport||!walk)return;
    let last:Scene|undefined;
    let shown=venues[0];
    const sync=()=>{
      const s=Number(viewport.dataset.distance??0),value=scene(s);
      if(last!==value){last=currentRef.current=value;set(value);choose(false);}
      if(value==='stands'){
        const next=stadiumProjectAt(s);
        if(next!==shown){shown=next;setSelected(next);}
      }
    };
    const observer=new MutationObserver(sync);
    observer.observe(viewport,{attributes:true,attributeFilter:['data-distance']});sync();
    let x=0,y=0,valid=false;
    const start=(e:TouchEvent)=>{valid=active&&e.touches.length===1;x=e.touches[0]?.clientX??0;y=e.touches[0]?.clientY??0;if(x<24||x>window.innerWidth-24)valid=false;};
    const end=(e:TouchEvent)=>{
      if(!valid||!e.changedTouches.length)return;
      valid=false;
      if(trip!=='port'||!['port','port-return'].includes(currentRef.current))return;
      const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
      if(dx>58&&Math.abs(dx)>Math.abs(dy)*1.75)leave();
    };
    const abort=()=>{valid=false;};
    walk.addEventListener('touchstart',start,{passive:true});walk.addEventListener('touchend',end,{passive:true});walk.addEventListener('touchcancel',abort,{passive:true});
    return ()=>{observer.disconnect();cancel.current();walk.removeEventListener('touchstart',start);walk.removeEventListener('touchend',end);walk.removeEventListener('touchcancel',abort);};
  },[active]);
  // Keep click/touch targets attached to the actual painted surfaces.
  useLayoutEffect(()=>{
    const el=root.current,viewport=el?.parentElement;
    if(!el||!viewport||moving||show||!active)return;
    const targets=Array.from(el.querySelectorAll<HTMLElement>('.physical-door'));
    const place=()=>{
      const camera=viewport.dataset.camera?JSON.parse(viewport.dataset.camera) as CameraPose:undefined;
      for(const button of targets){
        const kind=button.dataset.physical;
        const rect=kind&&camera?targetBounds(camera,kind,viewport.clientWidth,viewport.clientHeight):undefined;
        button.style.cssText=rect?`left:${rect[0]}px;top:${rect[1]}px;width:${rect[2]}px;height:${rect[3]}px;transform:none`:'display:none';
      }
    };
    const watch=new MutationObserver(place);watch.observe(viewport,{attributes:true,attributeFilter:['data-camera']});
    const resize=new ResizeObserver(place);resize.observe(viewport);place();
    return ()=>{watch.disconnect();resize.disconnect();for(const target of targets)target.style.cssText='';};
  },[current,selected,active,moving,show]);
  function physical(e:MouseEvent<HTMLButtonElement>,kind:string,callback:()=>void){
    const viewport=root.current?.parentElement;
    if(!viewport?.dataset.camera||e.detail===0){callback();return;}
    const rect=viewport.getBoundingClientRect(),p=JSON.parse(viewport.dataset.camera) as CameraPose;
    if(rayHitsTarget(p,kind,e.clientX-rect.left,e.clientY-rect.top,rect.width,rect.height))callback();
  }
  const portCaption=operators.length===1?(ar?operators[0].ar:operators[0].en):(ar?'الإدارات':'Offices');
  const portProject=()=>operators.length===1?enter(operators[0].slug):choose(true);
  const screenName=ar?selected.ar:selected.en;
  return <div ref={root} className="district-access" data-scene={current} dir={ar?'rtl':'ltr'} hidden={!active||moving}>
    {current==='invite'&&<div className="walk-invite"><MousePointerClick size={18}/>{ar?'اضغط على أي واجهة لاستكشاف المشروع':'Tap any storefront to explore the project'}</div>}
    {current==='pier'&&<>
      <nav className="quay-fork" aria-label={ar?'الميناء أو متابعة الجولة':'Enter the port or continue'} dir="ltr">
        <button data-route="port" onClick={()=>go(quay,3820,true)}><ArrowUpLeft/><span><bdi>{ar?'الميناء':'Port'}</bdi><small dir={ar?'rtl':'ltr'}>{projectCount(operators.length,ar)}</small></span></button>
        <button data-route="continue" onClick={continueWalk}><ArrowUp/><bdi>{ar?'متابعة الجولة':'Continue'}</bdi></button>
      </nav>
      <button data-marker="" data-physical="marker" className="physical-door" aria-label={ar?'لوحة الميناء':'Port sign'} tabIndex={-1} onClick={e=>physical(e,'marker',()=>go(quay,3820,true))}/>
      <button data-physical="pier" className="physical-door" aria-label={ar?'دخول الميناء':'Enter port'} tabIndex={-1} onClick={e=>physical(e,'pier',()=>go(quay,3820,true))}/>
    </>}
    {current==='port'&&!show&&<button className="physical-door" data-physical="port" data-door={operators.length===1?operators[0].slug:undefined} aria-label={portCaption} tabIndex={-1} onClick={e=>physical(e,'port',portProject)}/>}
    {(current==='port'||current==='port-return')&&!show&&<div className="place-controls">
      <div className="local-actions"><button className="go-fork" onClick={leave}><CornerDownLeft size={15}/>{ar?'رجوع للممشى':'Back to promenade'}</button></div>
      {current==='port'&&<button className="district-entry" data-door={operators.length===1?operators[0].slug:undefined} data-action="project" onClick={portProject}><strong>{projectCount(operators.length,ar)}</strong><bdi>{portCaption}</bdi><ArrowUpRight size={17}/></button>}
    </div>}
    {current==='port'&&show&&<div className="offices" role="group" aria-label={portCaption}>
      {operators.map(o=><button key={o.slug} data-door={o.slug} onClick={()=>{choose(false);enter(o.slug);}}><bdi>{ar?o.ar:o.en}</bdi> ↗</button>)}
      <button onClick={()=>choose(false)}>{ar?'رجوع':'Back'}</button>
    </div>}
    {current==='stands'&&<>
      <button className="physical-door stadium-screen" data-physical="screen" data-door={selected.slug} aria-label={ar?`افتح مشروع ${screenName}`:`Open ${screenName} project`} onClick={e=>physical(e,'screen',()=>enter(selected.slug))}/>
      <div className="stadium-caption" aria-live="polite"><bdi>{screenName}</bdi><span>{projectCount(venues.length,ar)}</span></div>
    </>}
  </div>;
}
