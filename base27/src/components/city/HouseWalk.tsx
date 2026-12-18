import { useLayoutEffect, useRef, useState, type MutableRefObject } from "react";
import { ArrowLeft, ArrowRight, ArrowUp, ChevronDown, ChevronUp, CornerDownLeft } from "lucide-react";
import { useLanguage } from "@/lib/language";
import { houseRooms, HOUSE_END, ROOM_STOPS, nearestRoom, roomLabels, smooth, clamp, type HouseRoom, type Destination } from "./houseRoute";
import type { HouseFrame, HouseReply, HouseTarget, createHouse } from "./houseEngine";
import { weatherNow, lightningAt } from "./seasonalWeather";
import { thunder, cancelThunder } from "./WeatherAudio";
import { tenants } from "./route";
import { CityWeather } from "./CityWeather";
import { HouseContent } from "./HouseContent";
import "./house.css";

const stride=32;
const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const destinationLabels={"classic-sign":["معرض الأعمال","Portfolio 26"],"classic-building":["دخول معرض الأعمال","Enter Portfolio 26"],"house-sign":["دار طارق","TARIK’S HOUSE"],"city-sign":["المدينة","THE CITY"],"house-building":["دخول دار طارق","Enter Tarik’s House"],"city-building":["دخول المدينة","Enter the city"]};
const destinations=Object.keys(destinationLabels) as (keyof typeof destinationLabels)[];
const brands=tenants.filter(t=>t.zone==="al-balad").map(({entry,zone})=>({slug:entry.slug,zone,panel:entry.panel}));
type Props={night:boolean;opening:boolean;active:boolean;room?:HouseRoom;initialRoom?:HouseRoom;cityJourney:boolean;cityReady:boolean;startCity:()=>void;finishCity:()=>void;cancelCity:()=>void;startClassic:()=>void;finishClassic:()=>void;classicJourney:boolean;goRoom:(room:HouseRoom)=>void;arrival:()=>void;dismiss:()=>void;live:MutableRefObject<number>;plazaRequest:number};
export function HouseWalk(props:Props){
  const {isArabic:ar}=useLanguage();
  const {room,initialRoom,cityJourney,cityReady,startCity,finishCity,cancelCity,goRoom,arrival,opening,night,active,dismiss,live,classicJourney,startClassic,finishClassic}=props;
  const journey=cityJourney||classicJourney;
  const road=useRef<HTMLDivElement>(null),viewport=useRef<HTMLDivElement>(null),canvasRef=useRef<HTMLCanvasElement>(null);
  const [attempt,retry]=useState(0),[fallback,setFallback]=useState(false),[loaded,setLoaded]=useState(false),[position,setPosition]=useState(initialRoom?ROOM_STOPS[initialRoom]:live.current),[open,setOpen]=useState<HouseRoom|undefined>();
  const state=useRef(props);state.current=props;
  const anim=useRef(0),invalidate=useRef(()=>{}),pendingRoom=useRef<HouseRoom|undefined>(initialRoom);
  const pointer=useRef({x:0,y:0,top:0,moved:false});
  const travelMode=useRef<Destination>("house");
  const initial=useRef(initialRoom?ROOM_STOPS[initialRoom]:live.current);
  const destination=useRef(0);
  const lastPlazaRequest=useRef(props.plazaRequest);
  function seek(s:number,done?:()=>void){
    cancelAnimationFrame(anim.current);setOpen(undefined);destination.current=s;
    const scroll=road.current;if(!scroll){done?.();return;}
    const from=scroll.scrollTop/stride,distance=Math.abs(s-from),time=reduced()?0:Math.min(5500,Math.max(650,distance*66));
    const begin=performance.now();
    function tick(now:number){const f=time?clamp((now-begin)/time):1;scroll!.scrollTop=(from+(s-from)*smooth(f))*stride;invalidate.current();if(f<1)anim.current=requestAnimationFrame(tick);else done?.();}
    anim.current=requestAnimationFrame(tick);
  }
  const openRoom=(r:HouseRoom)=>{pendingRoom.current=undefined;setOpen(r);};
  function houseEntry(){pendingRoom.current=undefined;seek(48);dismiss();}
  function backToPlaza(){setOpen(undefined);if(journey){cancelCity();return;}pendingRoom.current=undefined;seek(0,arrival);}
  function pick(t:HouseTarget){
    if(t==="house-sign"||t==="house-building")houseEntry();
    else if(t==="city-sign"||t==="city-building")startCity();
    else if(t==="classic-sign"||t==="classic-building")startClassic();
    else if(room===t)openRoom(t);else goRoom(t);
  }
  useLayoutEffect(()=>{if(lastPlazaRequest.current!==props.plazaRequest){lastPlazaRequest.current=props.plazaRequest;backToPlaza();}},[props.plazaRequest]);
  useLayoutEffect(()=>{if(room&&loaded){if(Math.abs(position-ROOM_STOPS[room])<.5){openRoom(room);return;}pendingRoom.current=room;seek(ROOM_STOPS[room]);}},[room,loaded]);
  useLayoutEffect(()=>{
    if(journey&&loaded){pendingRoom.current=undefined;travelMode.current=cityJourney?"city":"classic";road.current!.scrollTop=0;seek(20);}
    else if(!journey&&destination.current===20&&loaded)seek(0,()=>{travelMode.current="house";invalidate.current();});
  },[journey,loaded]);
  useLayoutEffect(()=>{if(classicJourney&&position>=19.94)finishClassic();},[classicJourney,position,finishClassic]);
  useLayoutEffect(()=>{if(cityJourney&&cityReady&&position>=19.94)finishCity();},[cityJourney,cityReady,position,finishCity]);
  useLayoutEffect(()=>{if(loaded&&pendingRoom.current&&Math.abs(position-ROOM_STOPS[pendingRoom.current])<.5)openRoom(pendingRoom.current);},[position,loaded]);
  useLayoutEffect(()=>{
    if(fallback)return;
    const stage=viewport.current!,canvas=canvasRef.current!,scroll=road.current!;
    let worker:Worker|undefined,engine:ReturnType<typeof createHouse>|undefined,boot:typeof createHouse|undefined;
    let raf=0,disposed=false,failing=false,pending=false,dirty=false,ready=false,lastReply=performance.now(),lastTick=lastReply,activeMs=0;
    let w=0,h=0,flash=0,lastWeather=0,boomed=false,weather=weatherNow(state.current.night),previousNight=state.current.night,lastPaint=-100;
    const timers:ReturnType<typeof setTimeout>[]=[];
    const hit=new Map(Array.from(stage.querySelectorAll<HTMLButtonElement>('[data-house-target]')).map(b=>[b.dataset.houseTarget!,b]));
    const fail=(e:unknown)=>{if(failing||disposed)return;failing=true;console.warn("House renderer recovery",e);worker?.terminate();worker=undefined;initial.current=scroll.scrollTop/stride;setLoaded(false);if(attempt===0)retry(1);else {setFallback(true);if(state.current.room)setOpen(state.current.room);}};
    function present(reply:HouseReply){
      if(!reply.ready||!reply.pose||disposed)return;
      if(!ready){ready=true;canvas.dataset.fitted="true";stage.dataset.renderer="webgl";stage.dataset.thread=worker?"worker":"main";setLoaded(true);performance.measure("house:ready",{start:started});
        // Repaint after the compositing boundary; a stationary first scene
        // must remain visible in Safari even before the first visitor gesture.
        queue();timers.push(setTimeout(queue,150),setTimeout(queue,450));}
      const pose=reply.pose;stage.dataset.camera=JSON.stringify(pose);stage.dataset.sheltered=String(reply.sheltered);stage.dataset.weatherState=JSON.stringify(reply.weather);stage.dataset.weather=reply.weather?.kind;stage.dataset.distance=pose.s.toFixed(4);stage.dataset.stats=JSON.stringify(reply.stats);stage.dataset.lightning=String(flash);
      if(reply.time)stage.dataset.prepareMs=String(Math.round(reply.time));
      if(Math.abs(pose.s-lastPaint)>.045){lastPaint=pose.s;setPosition(pose.s);if(travelMode.current==="house")live.current=pose.s;}
      for(const [key,b] of hit){const rect=reply.targets?.[key as HouseTarget];b.hidden=!rect;if(rect){const [x,y,width,height]=rect;b.style.cssText=`left:${x}px;top:${y}px;width:${width}px;height:${height}px`;}}
    }
    function draw(){raf=0;if(disposed||failing||document.hidden||!state.current.active||!w||!h)return;
      const n=state.current.night;if(n!==previousNight||Date.now()-lastWeather>5000){weather=weatherNow(n);previousNight=n;lastWeather=Date.now();}
      const travel:Destination=travelMode.current;
      const frame:HouseFrame={s:clamp(scroll.scrollTop/stride,0,travel!=="house"?20:HOUSE_END),destination:travel,w,h,dpr:devicePixelRatio,night:n,weather,lightning:flash,reduced:reduced()};
      if(worker){if(pending){dirty=true;return;}pending=true;lastReply=performance.now();try{worker.postMessage(frame);}catch(error){fail(error);}}
      else if(boot){if(state.current.opening&&attempt>0)return;try{engine??=boot(canvas,brands,queue);present(engine.render(frame));}catch(error){fail(error);}}
    }
    function queue(){if(!disposed&&!failing&&!raf)raf=requestAnimationFrame(draw);}
    const started=performance.now();invalidate.current=queue;
    const resize=new ResizeObserver(()=>{w=stage.clientWidth;h=stage.clientHeight;queue();});resize.observe(stage);w=stage.clientWidth;h=stage.clientHeight;
    scroll.scrollTop=initial.current*stride;scroll.addEventListener("scroll",queue,{passive:true});
    const lost=(ev:Event)=>{ev.preventDefault();fail("WebGL context lost");};canvas.addEventListener("webglcontextlost",lost);
    const visibility=()=>{lastReply=lastTick=performance.now();if(!document.hidden)queue();};document.addEventListener("visibilitychange",visibility);
    const weatherTimer=window.setInterval(()=>{
      if(document.hidden||!state.current.active)return;
      const now=performance.now();activeMs+=Math.min(now-lastTick,250);lastTick=now;
      if(!failing&&((worker&&pending&&now-lastReply>5500)||(!ready&&activeMs>16000))){fail("House preparation timed out");return;}
      if(Date.now()-lastWeather>5000||previousNight!==state.current.night){queue();}
      const pulse=reduced()||stage.dataset.sheltered==="true"||!ready||(state.current.cityJourney||state.current.classicJourney)?0:lightningAt(Date.now(),weather.storm);
      if(pulse>.005&&!boomed){boomed=true;thunder(Date.now());}else if(!pulse)boomed=false;
      if(pulse!==flash){flash=pulse;queue();}
    },125);
    if(attempt===0&&typeof Worker!=="undefined"&&typeof createImageBitmap==="function"&&typeof canvas.transferControlToOffscreen==="function"){
      try{worker=new Worker(new URL("./house.worker.ts",import.meta.url),{type:"module"});worker.onerror=e=>{e.preventDefault();fail(e.message);};worker.onmessage=({data}:MessageEvent<HouseReply>)=>{if(disposed||failing)return;if(data.error){fail(data.error);return;}if(data.initialized||data.wake){queue();return;}pending=false;lastReply=performance.now();present(data);if(dirty){dirty=false;queue();}};const off=canvas.transferControlToOffscreen();worker.postMessage({canvas:off,brands},[off]);queue();}catch(error){fail(error);}
    }else import("./houseEngine").then(m=>{if(!disposed){boot=m.createHouse;queue();}}).catch(fail);
    return ()=>{disposed=true;timers.forEach(clearTimeout);cancelAnimationFrame(raf);cancelAnimationFrame(anim.current);clearInterval(weatherTimer);resize.disconnect();scroll.removeEventListener("scroll",queue);document.removeEventListener("visibilitychange",visibility);canvas.removeEventListener("webglcontextlost",lost);worker?.terminate();engine?.destroy();cancelThunder();};
  },[attempt,fallback]);
  useLayoutEffect(()=>{invalidate.current();},[night,opening,cityJourney,classicJourney,active]);
  const current=nearestRoom(position);
  const atPlaza=position<.85;
  const labels=(t:HouseTarget)=>t in destinationLabels?destinationLabels[t as keyof typeof destinationLabels][ar?0:1]:roomLabels[t as HouseRoom][ar?0:1];
  const rooms=ar?"غرف الدار":"House rooms";
  function step(direction:number){const stops=[0,48,...houseRooms.map(r=>ROOM_STOPS[r])];const s=direction>0?stops.find(s=>s>position+1):[...stops].reverse().find(s=>s<position-1);if(s!=null)seek(s);}
  if(fallback)return <div className="house-fallback accessible-city" dir={ar?"rtl":"ltr"}>
    <h1>{ar?"دار طارق":"Tarik’s House"}</h1><button onClick={()=>{initial.current=live.current;setFallback(false);retry(0);}}>{ar?"إعادة تشغيل الدار":"Retry the house"}</button>
    <button onClick={finishClassic}>{ar?"معرض الأعمال 26":"Portfolio 26"}</button>
    <button onClick={startCity}>{ar?"دخول المدينة":"Enter the city"}</button>
    {houseRooms.map(r=><button key={r} onClick={()=>setOpen(r)}>{roomLabels[r][ar?0:1]}</button>)}
    {open&&<HouseContent key={open} room={open} close={()=>setOpen(undefined)} next={setOpen}/>}
    {cityJourney&&cityReady&&<button onClick={finishCity}>{ar?"متابعة":"Continue"}</button>}
  </div>;
  return <div className="house-walk walk" data-house-walk="" data-stride={stride} ref={road} inert={!active} tabIndex={0} aria-label={ar?"جولة في دار طارق":"Walk through Tarik’s House"}
    onWheel={e=>{if((e.target as Element).closest(".house-reader"))return;if(journey){e.preventDefault();return;}dismiss();cancelAnimationFrame(anim.current);if(open)setOpen(undefined);}}
    onTouchEnd={e=>{if(!atPlaza||journey||!e.changedTouches.length)return;const t=e.changedTouches[0],a=pointer.current,dx=t.clientX-a.x,dy=t.clientY-a.y;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.4){if(dx<0)startClassic();else startCity();}}}
    onTouchStart={e=>{if(e.touches.length===1){const t=e.touches[0];pointer.current={x:t.clientX,y:t.clientY,top:road.current!.scrollTop,moved:false};}}}
    onTouchMove={e=>{if((e.target as Element).closest(".house-reader"))return;dismiss();cancelAnimationFrame(anim.current);}}
    onPointerDownCapture={e=>{pointer.current={x:e.clientX,y:e.clientY,top:road.current!.scrollTop,moved:!e.isPrimary};}}
    onPointerUpCapture={e=>{if(e.pointerType!=="touch"&&atPlaza&&!journey&&pointer.current.moved){const dx=e.clientX-pointer.current.x,dy=e.clientY-pointer.current.y;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.35){if(dx<0)startClassic();else startCity();}}}}
    onPointerMoveCapture={e=>{if(Math.hypot(e.clientX-pointer.current.x,e.clientY-pointer.current.y)>9)pointer.current.moved=true;}}
    onKeyDown={e=>{if(e.key==="Escape"&&open){e.preventDefault();setOpen(undefined);e.stopPropagation();}if(atPlaza&&!journey&&e.key==="ArrowLeft"){e.preventDefault();startClassic();return;}if(atPlaza&&!journey&&e.key==="ArrowRight"){e.preventDefault();startCity();return;}if(["ArrowDown","ArrowUp","PageDown","PageUp"].includes(e.key)&&e.target===road.current){e.preventDefault();step(e.key.endsWith("Down")?1:-1);}}}>
    <div className="viewport house-viewport" ref={viewport} data-house-phase={atPlaza?"arrival":journey?"destination-approach":position<38?"garden":"interior"}>
      <div className="street-arrival" role="status"><span className="arrival-caption">{ar?"جارٍ تجهيز الدار":"Preparing the arrival"}</span></div>
      <canvas key={attempt} ref={canvasRef} aria-hidden="true"/><CityWeather active={active}/>
      <div className="house-hit-regions" aria-hidden={opening||journey} inert={opening||journey||!!open}>
        {[...destinations,...houseRooms].map(t=><button className="house-target" data-house-target={t} key={t} hidden aria-label={labels(t)} onClick={e=>{if(e.detail&&(pointer.current.moved||Math.abs(road.current!.scrollTop-pointer.current.top)>5))return;pick(t);}}/>)}
      </div>
      {loaded&&!opening&&<>
        {atPlaza&&!journey?<div className="house-arrival-controls" dir="ltr">
          <button onClick={startClassic}><ArrowLeft/><span dir={ar?"rtl":"ltr"}>{ar?"معرض 26":"Portfolio 26"}</span></button>
          <button onClick={houseEntry}><ArrowUp/><span dir={ar?"rtl":"ltr"}>{ar?"دار طارق":"Tarik’s House"}</span></button>
          <button onClick={startCity}><span dir={ar?"rtl":"ltr"}>{ar?"المدينة":"The city"}</span><ArrowRight/></button>
        </div>:!journey?<div className="house-rail" dir={ar?"rtl":"ltr"}>
          <button className="house-back" onClick={backToPlaza}><CornerDownLeft/>{ar?"الساحة":"Arrival"}</button>
          <div className="house-room-navigation" aria-label={rooms}>
            <button aria-label={ar?"رجوع":"Walk back"} onClick={()=>step(-1)}><ChevronUp/></button>
            {current?<button className="house-read" onClick={()=>openRoom(current)}>{roomLabels[current][ar?0:1]}</button>:<span>{position<38?(ar?"دار طارق":"Tarik’s House"):(ar?"البهو":"The atrium")}</span>}
            <button aria-label={ar?"متابعة":"Walk forward"} disabled={position>=HOUSE_END-.5} onClick={()=>step(1)}><ChevronDown/></button>
          </div>
          <button onClick={()=>{seek(0,()=>{arrival();});}} aria-label={ar?"العودة للمدخل":"Return to entrance"}><ArrowUp/></button>
        </div>:<div className="house-transition" role="status">{cityJourney&&position>=19.94&&!cityReady?(ar?"جارٍ تجهيز المدينة":"Preparing the city"):""}<button onClick={cancelCity}>{ar?"رجوع":"Back"}</button></div>}
        {open&&!journey&&<HouseContent key={open} room={open} close={()=>setOpen(undefined)} next={r=>{setOpen(undefined);goRoom(r);}}/>}
      </>}
    </div>
    <div aria-hidden="true" style={{height:(journey?20:HOUSE_END)*stride}}/>
  </div>;
}
