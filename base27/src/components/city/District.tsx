import { currentFrame, sameView } from "./rendererPolicy";
import {houseCamera} from "./houseRoute";
import { waitForNetwork } from "./networkRecovery";
import { loadScene } from "./sceneLoader";
import { coldStall, reduced, retireRenderer } from "./rendererPolicy";
import { framePacing } from "./framePacing";
import { workerGraphics, publishPose, setData } from "./graphicsSupport";
import { CityDirectory } from "./CityDirectory";
import { directoryStop, frameDirectory, placeScreen, resumeStreet } from "./kioskPose";
import { StorefrontHint, useStorefrontPointer } from "./Storefront";
import { useLayoutEffect, useRef, useState, type MutableRefObject } from "react";
import { camera, clamp, smooth, START, END, tenants, mark, type Visit } from "./route";
import type { Language } from "@/lib/language";
import type { createWalk, WalkFrame, WalkReply, WalkSite } from "./engine3";
import { SignatureEnd } from "./Reel";
import { CityWeather } from "./CityWeather";
import { lightningAt, weatherNow } from "./seasonalWeather";
import { thunder, cancelThunder } from "./WeatherAudio";
import { warmStartupAssets, cancelStartupAssets } from "./startupAssets";

export const stride = 64;
type Props = {
  throughGate?:boolean;
  language: Language;
  visit: Visit;
  live: MutableRefObject<Visit>;
  active: boolean;
  tracing: boolean;
  night: boolean;
  enter: (slug: string) => void;
  dismiss: () => void;
};

export function District({
  throughGate=false,
  language,
  visit,
  live,
  active,
  tracing,
  night,
  dismiss,
  enter,
}: Props) {
  const road = useRef<HTMLDivElement>(null);
  const display=useRef<HTMLDivElement>(null);
  const [atDirectory, setAtDirectory] = useState(false);
  const approach = useRef(visit.distance == null && visit.top == null);
  const walkTo = useRef<(at: number) => void>(() => {});
  const halt = useRef<() => void>(() => {});
  const arrival=useRef<number|undefined>(undefined);
  function travel(site:typeof tenants[number]){
    const scroll=road.current;
    if(!scroll||!extent.current)return;
    dismiss();
    halt.current();
    const stop=site.at-8;
    restoreTrip(stop,site.zone==="port"?"port":"arena");
    arrival.current=stop;
    extent.current.style.height=fromRoad(END)*stride+"px";
    scroll.scrollTo({top:fromRoad(stop)*stride,behavior:"instant"});
    invalidate.current();
  }
  const extent = useRef<HTMLDivElement>(null);
  const { handlers, dragged } = useStorefrontPointer();
  const initial = useRef(visit),
    status = useRef({ night, active, tracing }),
    invalidate = useRef<() => void>(() => {});
  const portal=useRef<import('./houseRoute').HousePose | undefined>(undefined);
  const preview=useRef(throughGate);
  useLayoutEffect(()=>{
    let returning = throughGate && !preview.current;
    preview.current=throughGate;
    if (throughGate) {
      halt.current();
      approach.current = true;
      setAtDirectory(false);
    }
    if(!throughGate){portal.current=undefined;invalidate.current();return}
    const move=(e:Event)=>{
      // Keep the last real street view on screen until the courtyard has
      // rendered. Only then align the city with the new gate perspective.
      if (returning && road.current) {
        returning = false;
        restoreTrip(START);
        road.current.scrollTo({top:0,behavior:"instant"});
        initial.current={};
        live.current={};
      }
      portal.current=(e as CustomEvent).detail;
      if(portal.current?.s===20)invalidate.current();
    };
    window.addEventListener("plaza-view",move);
    window.dispatchEvent(new Event("plaza-sync"));
    return ()=>window.removeEventListener("plaza-view",move)
  },[throughGate]);
  const [attempt, setAttempt] = useState({id:0,main:false});
  const failures=useRef(0);
  const retrySector=useRef(()=>{});
  const [unavailable,notifyUnavailable]=useState(false);


  const [failed, setFailed] = useState(false);
  const ar = language === "ar";
  useLayoutEffect(() => {
    // Restore the last frame the visitor actually saw. An inert scroller can
    // still receive momentum from the gesture that preceded opening a shop.
    if (active && !status.current.active && road.current && live.current.top != null)
      road.current.scrollTo({ top: live.current.distance==null?live.current.top:fromRoad(live.current.distance)*stride, behavior: "instant" });
    if(status.current.night!==night)road.current?.querySelector("canvas")?.removeAttribute("data-aligned");
    status.current = { night, active, tracing };
    if (active) invalidate.current();
    else { halt.current();cancelThunder(); }
  }, [night, active, tracing, live]);
  useLayoutEffect(() => {
    if (failed) return;
    const scroll = road.current!;
    const stage = scroll.querySelector<HTMLElement>(".viewport")!;
    const canvas = stage.querySelector("canvas")!;
    const end = stage.querySelector<HTMLElement>(".walk-finale")!;
    const doors = stage.querySelector<HTMLElement>(".shop-doors")!;
    let started = performance.now();
    let guide = 0;
    let parked: boolean | undefined;
    const cancelWalk = () => {
      cancelAnimationFrame(guide);
      guide = 0;
    };
    halt.current = cancelWalk;
    walkTo.current = (at) => {
      cancelWalk();
      const from = scroll.scrollTop;
      const to = fromRoad(at) * stride;
      const duration = reduced() ? 0 : Math.max(750, (Math.abs(to - from) / stride) * 245);
      const begin = performance.now();
      function advance(now: number) {
        if (disposed || recovering || !status.current.active || preview.current) return;
        const t = duration ? clamp((now - begin) / duration) : 1;
        scroll.scrollTop = from + (to - from) * smooth(t);
        if (t < 1) guide = requestAnimationFrame(advance);
        else guide = 0;
      }
      guide = requestAnimationFrame(advance);
    };
    // Direct gestures take priority over a guided move. Opening the dialog
    // must also leave its underlying street address stationary.
    // A drag can begin on the neutral arrival surface. Accept its live
    // tail after the first verified pose without replaying a stale fling.
    let touchY: number | undefined;
    function startTouch(e: TouchEvent) {
      touchY = !canvas.dataset.fitted && e.touches.length === 1 ? e.touches[0].clientY : undefined;
    }
    function continueTouch(e: TouchEvent) {
      if (touchY === undefined || e.touches.length !== 1) return;
      const delta = touchY - e.touches[0].clientY;
      touchY = e.touches[0].clientY;
      if (!canvas.dataset.fitted || !delta || preview.current || !status.current.active) return;
      cancelWalk();
      scroll.scrollTop += delta;
    }
    const endTouch = () => { touchY = undefined; };
    scroll.addEventListener("touchstart", startTouch, {passive:true});
    scroll.addEventListener("touchmove", continueTouch, {passive:true});
    scroll.addEventListener("touchend", endTouch);
    scroll.addEventListener("touchcancel", endTouch);
    const interrupts = ["wheel", "touchstart", "pointerdown", "keydown"];
    for (const event of interrupts)
      scroll.addEventListener(event, cancelWalk, { capture: true, passive: true });
    const touch = matchMedia("(pointer: coarse)").matches;
    // Exclude project studies and galleries from the transferable scene description.
    const sites: WalkSite[] = tenants.filter(isStorefront).map(({ entry: { slug }, ...plot }) => ({
      ...plot,
      entry: { slug },
    }));
    const brands=tenants.map(({entry,zone})=>({slug:entry.slug,zone,panel:entry.panel}));
    const controls = new Map(Array.from(doors.querySelectorAll<HTMLButtonElement>("[data-door]")).map(
      (button) => {const control={
        button,
        plaque: button.querySelector<HTMLElement>(".plaque")!,
        tin: button.querySelector<HTMLElement>(".tin"),
        previous: undefined as NonNullable<WalkReply["doors"]>[number] | undefined,
      };return [button.dataset.door!,control] as const},
    ));
    let worker: Worker | undefined,
      pending: WalkFrame | undefined,
      queued = false,
      boot: typeof createWalk | undefined,
      engine: ReturnType<typeof createWalk> | undefined,
      id = 0,
      disposed = false,
      focus = initial.current.focus;
    let recovering=false, initialized=false, sectorWait=false, retryRequested=false, notified=false;
    const resumeSector=()=>{retryRequested=true;invalidate.current()};
    retrySector.current=resumeSector;
    notifyUnavailable(false);
    let phase: WalkReply["phase"];
    let pendingMs=0, activeTime=0, lastCheck=performance.now();
    let w = 0,
      h = 0;
    let weather=weatherNow(status.current.night),lastNight=status.current.night;
    let flash=0, thundered=false;
    let nextWeather=0;
    function refreshWeather() {
      if(preview.current)return;
      if(disposed || document.hidden || !status.current.active){cancelThunder();return;}
      const now=Date.now();
      if(now>=nextWeather || lastNight!==status.current.night){
        weather=weatherNow(status.current.night); lastNight=status.current.night;nextWeather=now+5000;
        queue();
      }
      const indoors=stage.dataset.sheltered==="true" || stage.hasAttribute("data-finale") || !canvas.dataset.fitted;
      if(indoors)cancelThunder();
      const pulse= reduced() || indoors ? 0 : lightningAt(now,weather.storm);
      if(pulse>.005 && !thundered){thundered=true;thunder(now);}
      else if(pulse===0)thundered=false;
      if(pulse!==flash){flash=pulse;queue();}
    }
    const weatherTimer=window.setInterval(refreshWeather,125);
    // Restart with a new canvas after a lost worker or WebGL context. The
    // last acknowledged position is the only address safe to restore.
    function fail(error: unknown) {
      if (disposed || recovering) return;
      recovering=true;
      console.warn("City renderer recovery", error);
      const fitted=hasPresented;
      if(fitted)initial.current={...initial.current,...live.current};
      retireRenderer(worker);
      worker=undefined;
      if (!fitted && coldStall(error)) { setFailed(true); return; }
      if (fitted && activeTime - firstVisible > 30000) failures.current = 0;
      if(++failures.current<=(fitted?3:2)){
        const main=attempt.main||!initialized||failures.current>1;
        setAttempt(previous=>({id:previous.id+1,main}));
      }else setFailed(true);
    }
    let serial=0, unpainted=0, waiting=false;
    let frontier:{goal:number;next:number}|undefined;
    let lastPaint:number|undefined;
    let nextRecovery=1600;
    let firstVisible = Infinity;
    let generation=0, suspended=false, hasPresented=false;
    function invalidateContext() {
      phase=undefined;
      suspended=true;
      pending=undefined;
      queued=waiting=sectorWait=false;frontier=lastPaint=undefined;
      unpainted=0;
      if(hasPresented) initial.current={...initial.current,...live.current};
      hasPresented=false;
      firstVisible=Infinity;
      pendingMs=0;
      // Keep the last visible address for recovery, but never expose the
      // replacement drawing buffer until its own fence has completed.
      delete canvas.dataset.fitted;
      canvas.removeAttribute("data-aligned");
      delete stage.dataset.renderer;
      delete stage.dataset.thread;
    }
    function resumeContext() {
      suspended=false;
      if(initial.current.distance!=null && !preview.current){
        restoreTrip(initial.current.distance,initial.current.districtPath);
        scroll.scrollTo({top:fromRoad(initial.current.distance)*stride,behavior:"instant"});
      }
      started=lastCheck=performance.now();
      activeTime=silentMs=0;
      queue();
    }
    function contextLost(event:Event){
      event.preventDefault();
      if(!engine)return;
      generation++;
      invalidateContext();
    }
    function contextRestored(){
      if(!engine)return;
      engine.restore();
      resumeContext();
    }
    // Distinguish a silent worker from a working but slow download. A
    // backgrounded browser is allowed to resume without burning its budget.
    let silentMs=0;
    function progress(){silentMs=0}
    const watchdog=window.setInterval(()=>{
      const now=performance.now(),step=Math.min(now-lastCheck,500);
      lastCheck=now;
      if(disposed||recovering||document.hidden||!status.current.active)return;
      if(suspended){
        pendingMs+=step;
        if(pendingMs>4500)fail(new Error("City context recovery timed out"));
        return;
      }
      activeTime+=step;silentMs+=step;
      // A delayed main-thread timer is not proof of a dead worker. Count
      // only visible polling intervals and reset on actual worker progress.
      pendingMs = worker && (!initialized || pending) ? pendingMs + step : 0;
      // Empty acknowledgements free a slot but cannot count as camera progress.
      if(waiting && hasPresented && navigator.onLine!==false){
        unpainted+=step;
        if(sectorWait && unpainted>nextRecovery){
          nextRecovery=unpainted+Math.min(12000,nextRecovery*2);
          resumeSector();
          if(unpainted>4800&&!notified){notified=true;notifyUnavailable(true)}
        }else if(!sectorWait && unpainted>12000){fail(new Error("Camera stopped presenting"));return;}
      }
      // A cold shader link or first shadow pass can synchronously occupy the
      // worker. Only an explicit pipeline milestone earns a longer budget.
      // A silent bootstrap still expires at 7.5s, and the 30s cap always wins.
      const budget=hasPresented ? (activeTime-firstVisible<15000 ? 10000 : 4500) : phase ? 15000 : 7500;
      if(worker && pendingMs>budget){
        fail(new Error(initialized?"Worker frame acknowledgement timed out":"Worker initialization timed out"));return;
      }
      if(!canvas.dataset.fitted&&(silentMs>(attempt.main?12500:15000)||activeTime>30000))
        fail(new Error("City preparation timed out"));
    },250);
    let lastFade=-1;
    let lastWeather: typeof weather | undefined;
    function acknowledge(data:WalkReply,frame:WalkFrame){
      if(disposed||suspended||frame!==pending||frame.generation!==generation)return;
      pendingMs=0;
      pending=undefined;
      const valid=!!data.ready && !!data.pose && data.pose.s===frame.p.s && !!data.doors;
      const advanced=valid && data.pose!.s!==lastPaint;
      pace.acknowledge(performance.now(),advanced);
      if(data.waitingForSector){
        sectorWait=waiting=true;
        if(data.frontier!=null && frame.intended!=null && !latestInput){
          frontier={goal:frame.intended,next:data.frontier};queue();
        }
        if(data.unavailable&&!notified){notified=true;notifyUnavailable(true)}
      }else if(valid)present(data,frame);
      if(queued){queued=false;if(latestInput)moved();else queue()}
    }
    function present({ ready, unavailable, doors: visible, timings, pose, framing, stats, weather: paintedWeather }: WalkReply, frame: WalkFrame) {
      // Acknowledge the actual painted frame, not where the user has scrolled
      // in the meantime. This keeps the touch regions attached to their shops.
      if (disposed || suspended || !ready || !visible || !pose || pose.s!==frame.p.s) return;
      if (!sameView(frame,w,h,status.current.night,devicePixelRatio) ||
          (!!frame.portal && !preview.current)) {
        queue();
        return;
      }
      progress();
      // A fitted city canvas can still be looking at a previous district.
      if(lastPaint!==pose.s){unpainted=0;nextRecovery=1600}
      lastPaint=pose.s;
      sectorWait=pose.s!==frame.intended;
      waiting=sectorWait||scroll.scrollTop!==submittedScroll;
      if(!waiting){unpainted=0;nextRecovery=1600}
      if(sectorWait)queue();
      if(notified!==!!unavailable){notified=!!unavailable;notifyUnavailable(notified)}
      const aligned = Boolean(frame.atGate && frame.portal && preview.current && portal.current?.s===20 &&
        (["x","z","yaw","pitch","eye","focal"] as const).every(key=>
          Math.abs(frame.portal![key]-portal.current![key])<.00001));
      if (canvas.hasAttribute("data-aligned") !== aligned)
        canvas.toggleAttribute("data-aligned", aligned);
      if (!canvas.dataset.fitted) {
        hasPresented=true;
        firstVisible=activeTime;
        stage.dataset.thread = worker ? "worker" : "main";
        stage.dataset.renderer = "webgl";
        canvas.dataset.fitted = "true";
        // Timing metadata is independent of presentation.
        // Diagnostics must never prevent presentation or release of the input slot.
        try {
          // Keep recent re-entry measurements without growing the timeline indefinitely.
          if (performance.getEntriesByName?.("city:ready").length >= 32) performance.clearMeasures("city:ready");
          performance.measure("city:ready", { start: started });
          for (const [name, { at, duration }] of Object.entries(timings ?? {})) {
            performance.clearMeasures("city:" + name);
            performance.measure("city:" + name, {
              start: Math.max(0, at - performance.timeOrigin),
              duration,
            });
          }
        } catch { /* User Timing may be disabled by the browser. */ }
      }
      if (!status.current.active) return;
      const painted = pose;
      if (import.meta.env.DEV) setData(stage,"framing",framing ? JSON.stringify(framing) : "");
      if(display.current && (!display.current.hidden || painted.s<=-19))
        placeScreen(display.current,painted,frame.w,frame.h);
      if(arrival.current!=null){
        const gap=Math.abs(painted.s-arrival.current);
        stage.toggleAttribute("data-directory-arrival",gap<1.5);
        if(gap<.1)arrival.current=undefined;
      }else if(stage.hasAttribute("data-directory-arrival") && Math.abs(painted.s-Number(stage.dataset.distance))>.001){
        stage.removeAttribute("data-directory-arrival");
      }
      publishPose(stage,painted,frame.w,frame.h);
      setData(stage,"sheltered",String(Boolean((painted as {inGallery?:boolean}).inGallery)));
      const visibleWeather=paintedWeather ?? frame.weather;
      if(lastWeather!==frame.weather || stage.dataset.weather!==visibleWeather.kind) {
        setData(stage,"weather",visibleWeather.kind);
        setData(stage,"weatherState",JSON.stringify(visibleWeather));
        lastWeather=frame.weather;
      }
      setData(stage,"lightning",String(frame.lightning));
      if(stats)stage.dataset.renderStats=JSON.stringify(stats);
      setData(stage,"distance",painted.s.toFixed(4));
      live.current = { districtPath:trip, distance:painted.s, yaw:painted.yaw, top:fromRoad(painted.s)*stride };
      // Reveal the approved closing content as the painted camera sees the
      // signature monument. No additional scroll or timed navigation lock.
      const fade = smooth((painted.s - (END - 6)) / 6);
      if (fade!==lastFade) {
      lastFade=fade;
      end.style.setProperty("--finale-progress", String(fade));
      end.style.setProperty("--finale-sign", String(smooth((painted.s-(END-4.8))/4.8)));
      end.style.opacity = fade ? String(fade) : "";
      end.style.visibility = fade ? "visible" : "";
      end.setAttribute("aria-hidden", String(fade < .6));
      end.inert = fade < .6;
      stage.toggleAttribute("data-finale", fade >= .6);
      doors.inert = fade >= .6;
      }
      setData(stage,"zone",painted.zone);
      for (const [index, { button }] of controls.entries()) {
        if (!button.hidden && !visible.some((door) => door.slug === index)) button.hidden = true;
      }
      for (const door of visible) {
        const { button, plaque, tin, previous } = controls.get(door.slug)!;
        if (previous?.box !== door.box) button.style.cssText = door.box;
        if (previous?.plaque !== door.plaque) plaque.style.cssText = door.plaque;
        if (tin && door.tin && previous?.tin !== door.tin) tin.style.cssText = door.tin;
        if (button.hidden) button.hidden = false;
        controls.get(door.slug)!.previous = door;
      }
      // Trigger once, only after the plaza handoff has painted its own frame.
      // Recovery, direct project links and a return from a shop keep their address.
      if (!preview.current && !frame.portal && approach.current) {
        approach.current = false;
        if (Math.abs(painted.s - START) < 0.02 && scroll.scrollTop < 1)
          walkTo.current(directoryStop);
      }
      const stopped =
        !preview.current && !frame.portal && Math.abs(painted.s - directoryStop) < 0.12;
      if (parked !== stopped) {
        parked = stopped;
        setAtDirectory(stopped);
      }
      const approaching =
        framing &&
        tenants.some((tenant) => isStorefront(tenant) && tenant.entry.slug === framing.slug);
      const cinematic = painted.s >= 227 && painted.s <= businessGateAt + 9;
      const storefrontVisible =
        approaching &&
        visible.some((door) => door.slug === framing?.slug);
      stage.toggleAttribute(
        "data-storefront-hint",
        stopped || Boolean(storefrontVisible && !fade && !cinematic && painted.s < END - 10),
      );
      if (focus) {
        stage
          .querySelector<HTMLButtonElement>('[data-door="' + focus + '"]')
          ?.focus({ preventScroll: true });
        focus = undefined;
      }
    }
    let lengthFor=trip;
    const pace=framePacing();
    let submittedScroll=NaN;
    let latestInput=false;
    function render(now = performance.now()) {
      id = 0;
      if (disposed || recovering || suspended || !status.current.active || document.hidden || !w || !h) return;
      if(pending){queued=true;return}
      queued=false;
      const moving=scroll.scrollTop!==submittedScroll||waiting;
      if(canvas.dataset.fitted && !pace.allow(now,moving)){queue();return;}
      submittedScroll=scroll.scrollTop;
      latestInput=false;
      const s = Math.min(END, Math.max(START, toRoad(submittedScroll / stride)));
      const target=frontier?.goal===s?frontier.next:s;
      frontier=undefined;
      const p = camera(target, w, h); survey(p,w,h);
      if (!preview.current) frameDirectory(p, w, h, START);
      // Entering or reversing out of the optional pier changes only
      // the remaining walk length. Avoid a React render per scroll.
      if(trip!==lengthFor){
        lengthFor=trip;
        if(extent.current)extent.current.style.height=fromRoad(END)*stride+"px";
      }
      if(lastNight!==status.current.night || Date.now()>=nextWeather){weather=weatherNow(status.current.night);lastNight=status.current.night;nextWeather=Date.now()+5000;}
      const frame: WalkFrame = {
        generation,intended:s,jump:arrival.current!=null,port:trip==="port",retry:retryRequested,atGate:preview.current&&portal.current?.s===20,
        portal:preview.current?houseCamera(20,w,h,"city"):undefined,
        p,
        w,
        h,
        night: status.current.night,
        dpr: devicePixelRatio,
        reduced: reduced(),
        weather,
        lightning: reduced() || (p as {inGallery?:boolean}).inGallery ? 0 : flash,
      };
      retryRequested=false;
      if(moving)waiting=true;
      if (worker) {
        // Bound the message queue to a single outstanding render. Read the
        // latest scroll offset once it returns instead of replaying old input.
        frame.serial=++serial;
        pending = frame;
        pendingMs=0;
        pace.dispatch(performance.now());
        try{worker.postMessage(frame)}catch(error){fail(error)}
      } else if (boot) {
        if (status.current.tracing) return;
        try {
          engine ??= boot(canvas, sites, touch, queue, brands, initial.current.distance ?? START,progress);
          initialized=true;
          pace.dispatch(performance.now());
          pending=frame;
          engine.submit(frame,reply=>acknowledge(reply,frame),fail);
        } catch (error) {
          fail(error);
          return;
        }
      }
      if (import.meta.env.DEV)
        (
          window as Window & {
            __walkAudit?: {
              sample: (s: number, z: string, inside: boolean) => void;
            };
          }
        ).__walkAudit?.sample(clamp(s / END), p.zone, !!document.querySelector(".showroom"));
    }
    function queue() {
      if (!disposed && !recovering && !id) id = requestAnimationFrame(render);
    }
    function size() {
      if(w && h && w===stage.clientWidth && h===stage.clientHeight)return;
      const address=w&&h?toRoad(scroll.scrollTop/stride):initial.current.distance??START;
      w = stage.clientWidth;
      h = stage.clientHeight;
      canvas.removeAttribute("data-aligned");
      if(!w||!h)return;
      fitRoad(w,h);
      lengthFor=trip;
      if(extent.current)extent.current.style.height=fromRoad(END)*stride+"px";
      scroll.scrollTop=fromRoad(address)*stride;
      queue();
    }
    invalidate.current = queue;
    restoreTrip(initial.current.distance ?? START, (initial.current as any).districtPath);
    const obs = new ResizeObserver(size);
    obs.observe(stage);
    size();
    // Scroll events are already display-synchronised. Avoid losing a
    // second refresh interval when the previous worker frame just finished.
    let observed=scroll.scrollTop;
    function moved(){
      const delta=scroll.scrollTop-observed;
      if(sectorWait && live.current.top!=null && delta*(observed-live.current.top)<0&&arrival.current==null){
        // Reverse from the last visible position, never the speculative jump.
        sectorWait=false;frontier=undefined;cancelWalk();scroll.scrollTop=live.current.top+delta;
      }
      observed=scroll.scrollTop;
      if(!initialized){queue();return}
      if(pending){latestInput=true;queued=true;return}
      if(id)cancelAnimationFrame(id);
      render(performance.now());
    }
    scroll.addEventListener("scroll", moved, { passive: true });
    function visibilityChanged(){
      lastCheck=performance.now();pendingMs=silentMs=unpainted=0;
      if(!document.hidden){
        engine?.resume();worker?.postMessage({resume:true});queue();
      }
    }
    window.addEventListener("online",resumeSector);
    window.addEventListener("online",visibilityChanged);
    document.addEventListener("visibilitychange", visibilityChanged);
    canvas.addEventListener("webglcontextlost", contextLost);
    canvas.addEventListener("webglcontextrestored", contextRestored);
    const eligible = (
      !attempt.main &&
      typeof Worker !== "undefined" &&
      typeof createImageBitmap === "function" &&
      typeof canvas.transferControlToOffscreen === "function"
    );
    async function connect(){
      const supported=eligible && await workerGraphics();
      const reconnect = waitForNetwork();
      if (reconnect) await reconnect;
      if(disposed)return;
      if(supported){
      try {
        const early = window as Window & { __walkWorker?: Worker; __completeOpening?: (w: Worker) => void };
        const prewarmed = !!early.__walkWorker;
        worker =
          early.__walkWorker ??
          new Worker(new URL("./walk.worker.ts", import.meta.url), { type: "module" });
        delete early.__walkWorker;
        worker.onerror = (event) => {
          event.preventDefault();
          fail(event.message || "Worker failed");
        };
        worker.onmessage = ({ data }: MessageEvent<WalkReply>) => {
          if (disposed || recovering || !worker) return;
          if (data.context==="lost") {
            if (data.generation!=null && data.generation>generation) {
              generation=data.generation;
              invalidateContext();
            }
            return;
          }
          if (data.context==="restored") {
            if (suspended && data.generation===generation) resumeContext();
            return;
          }
          if(suspended || data.generation!==generation)return;
          if (data.error) {fail(data.error);return;}
          if(data.phase){
            if(!hasPresented && !suspended && data.generation===generation && phase!==data.phase){
              phase=data.phase;
              pendingMs=0;
              progress();
            }
            return;
          }
          if(data.progress){pendingMs=0;progress();return;}
          if(data.initialized){initialized=true;pendingMs=0;queue();return;}
          if (data.wake) {
            queue();
            return;
          }
          if(!pending || !currentFrame(data,generation,pending.serial))return;
          acknowledge(data,pending);
        };
        const offscreen = canvas.transferControlToOffscreen();
        if (prewarmed && (initial.current.distance ?? START) === START)
          early.__completeOpening?.(worker);
        worker.postMessage({ canvas: offscreen, sites, touch, brands, initialDistance:initial.current.distance ?? START }, [offscreen]);
      } catch(error) {
        fail(error);
      }
    } else {
      const unused=(window as Window & {__walkWorker?:Worker});retireRenderer(unused.__walkWorker);delete unused.__walkWorker;
      if(initial.current.distance==null||initial.current.distance===START)warmStartupAssets(progress);
      loadScene("engine3", "createWalk", () => import("./engine3"))
        .then(({ createWalk }) => {
          if (disposed) return;
          boot = createWalk;
          queue();
        })
        .catch(fail);
    }
    }
    void connect().catch(fail);
    return () => {
      disposed = true;
      window.clearInterval(watchdog);
      obs.disconnect();
      cancelWalk();
      scroll.removeEventListener("touchstart", startTouch);
      scroll.removeEventListener("touchmove", continueTouch);
      scroll.removeEventListener("touchend", endTouch);
      scroll.removeEventListener("touchcancel", endTouch);
      for (const event of interrupts) scroll.removeEventListener(event, cancelWalk, true);
      scroll.removeEventListener("scroll", moved);
      window.clearInterval(weatherTimer);
      cancelThunder();
      canvas.removeEventListener("webglcontextlost", contextLost);
      canvas.removeEventListener("webglcontextrestored", contextRestored);
      window.removeEventListener("online",resumeSector);
      window.removeEventListener("online",visibilityChanged);
      document.removeEventListener("visibilitychange", visibilityChanged);
      cancelAnimationFrame(id);
      retireRenderer(worker);
      if(engine)engine.destroy();
      else if(attempt.main||!initialized)cancelStartupAssets();
    };
  }, [live, failed, attempt]);
  if (failed) return (
    <div className="walk scene-recovery" data-city-failed="" dir={ar?"rtl":"ltr"} inert={!active||throughGate}>
      <p role="alert" style={{textAlign:"center",marginTop:"22dvh"}}>{ar?"تعذّر تشغيل المدينة":"The city could not start"}</p>
      <button className="retry-city" onClick={()=>{
        failures.current=0;
        setAttempt(previous=>({id:previous.id+1,main:false}));
        setFailed(false);
      }}>{ar?"إعادة تشغيل المدينة":"Retry the city"}</button>
    </div>
  );
  return (
    <div
      className="walk"
      ref={road}
      inert={!active||throughGate}
      data-portal={throughGate}
      data-stride={stride}
      tabIndex={0}
      aria-label={ar ? "المدينة" : "City"}
      onWheel={dismiss}
      onTouchMove={dismiss}
      onKeyDown={(e) => {
        if (e.altKey || e.metaKey || e.ctrlKey) return;
        const delta: Record<string, number> = {
          ArrowUp: -95,
          ArrowDown: 95,
          PageDown: 510,
          PageUp: -510,
          Home: -1e6,
          End: 1e6,
        };
        if (e.key in delta) {
          e.preventDefault();
          dismiss();
          if (road.current?.querySelector("canvas[data-fitted]"))
            road.current.scrollBy({ top: delta[e.key] });
        }
      }}
      {...handlers}
    >
      <div className="viewport" data-end={END}>
        <div className="street-arrival" role="status">
          <span className="arrival-caption" dir={ar ? "rtl" : "ltr"}>
            {ar ? "جارٍ تجهيز المدينة" : "Preparing the city"}
          </span>
        </div>
        <canvas key={attempt.id} aria-hidden="true" />
        {unavailable && !throughGate && <button type="button" className="retry-sector"
          onClick={()=>retrySector.current()}>{ar?"إعادة تحميل المنطقة":"Retry this area"}</button>}
        <CityWeather active={active&&!throughGate} />
        <Seafront {...{ar,enter,active}} />
        <div className="shop-doors">
          {tenants.filter(isStorefront).map(({ entry, at }) => (
            <button
              key={entry.slug}
              hidden
              data-door={entry.slug}
              data-at={at}
              aria-label={entry.name}
              onClick={(e) => {
                if (e.currentTarget.hidden || dragged(e.detail, road.current!.scrollTop)) return;
                // A moving target may have passed under another sign between
                // pointer-down and click. Keyboard activation has detail zero.
                if (e.detail && document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-door]")!==e.currentTarget) return;
                enter(entry.slug);
              }}
            >
              <span className="plaque">
                <img src={mark(entry.slug)} loading="lazy" alt="" draggable={false} />
              </span>
              {entry.slug === "sip" && (
                <img className="tin" src="/walk/can.webp" alt="" loading="lazy" draggable={false} />
              )}
            </button>
          ))}
        </div>
        {active && (
          <CityDirectory
            ar={ar}
            display={display}
            travel={travel}
            stopped={atDirectory && !throughGate}
            step={(forward) => walkTo.current(forward ? resumeStreet : START)}
            dragged={(detail) => dragged(detail, road.current!.scrollTop)}
          />
        )}
        <StorefrontHint
          ar={ar}
          label={
            atDirectory
              ? ar
                ? "اضغط لفتح دليل المدينة"
                : "Tap to open the City Directory"
              : undefined
          }
        />
        <SignatureEnd ar={ar} />
      </div>
      <div ref={extent} aria-hidden />
    </div>
  );
}

import {Seafront} from "./Seafront";
import {isStorefront,survey,restoreTrip,fitRoad,trip,fromRoad,toRoad,businessGateAt} from "./Blocks";
