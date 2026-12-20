import * as T from "three";
import survey from "./sectorManifest.json";
import { streamHorizon } from "./startupAssets";

const envelopes = new Map(survey.shops.map((s) => [s.slug, s]));
export function envelope(slug: string) {
  const entry = envelopes.get(slug);
  if (!entry) throw Error("Run survey-sectors for " + slug);
  return entry;
}

// One controller per lifetime. A speculative request cannot keep another
// sector pending, even when their network transfers interleave.
export function resourceScope(wake: () => void) {
  const pending = new Map<string, number>(),
    failed = new Set<string>();
  const manager = new T.LoadingManager();
  const start = manager.itemStart,
    end = manager.itemEnd;
  manager.itemStart = (url) => {
    pending.set(url, (pending.get(url) ?? 0) + 1);
    failed.delete(url);
    start(url);
  };
  manager.itemEnd = (url) => {
    const n = (pending.get(url) ?? 1) - 1;
    if (n) pending.set(url, n);
    else pending.delete(url);
    end(url);
    wake();
  };
  manager.onError = (url) => {
    failed.add(url);
    wake();
  };
  return {
    manager,
    get ready() {
      return pending.size === 0;
    },
    get error() {
      return failed.values().next().value;
    },
    pending,
    failed,
  };
}

type Task = { begin: number; end: number; run: () => void; slices?:Iterator<unknown>; available?:()=>boolean };
export function streamQueue() {
  let cost = 4;
  const jobs: Task[] = [];
  function add(begin: number, end: number, run: () => void) {
    jobs.push({ begin, end, run });
  }
  function addSlices(begin:number,end:number,slices:Iterator<unknown>,available?:()=>boolean){
    jobs.push({begin,end,slices,available,run:()=>{}});
  }
  function rank(s:number,speed:number,required:boolean,network:boolean){
    let next:Task|undefined,best=Infinity;
    const lead=streamHorizon()+cost*.001;
    for(const job of jobs){
      if(job.available&&!job.available())continue;
      const diff=T.MathUtils.clamp(s,job.begin,job.end)-s;
      const ahead=diff*speed>0, distance=Math.abs(diff);
      const limit=required?0:(network?60:46)+(ahead?Math.min(185,Math.abs(speed)*lead):0);
      const score=distance/(ahead?2:1);
      if(distance<=limit && score<best){best=score;next=job}
    }
    return next;
  }
  function run(s:number,speed:number,first:boolean,network:boolean){
    const deadline=performance.now()+1.5;
    // Network jobs only initiate asynchronous reads. Never drain a backlog
    // of geometry work in the caller's input frame.
    for(let n=0;n<(network?3:1);n++){
      const job=rank(s,speed,first,network);
      if(!job)return;
      if(!network && (s<job.begin||s>job.end))return job;
      prepare(job);
      if(performance.now()>=deadline)break;
    }
    return rank(s,speed,first,network);
  }
  function prepare(job: Task) {
    const at = jobs.indexOf(job);
    if (at < 0) return;
    const start = performance.now();
    if(job.slices){
      const deadline=start+1.5;
      do{
        if(job.slices.next().done){jobs.splice(at,1);break}
      }while(performance.now()<deadline);
    }else{
      jobs.splice(at,1);
      job.run();
    }
    cost = 0.75 * cost + 0.25 * (performance.now() - start);
  }
  return {
    add,addSlices,
    rank,
    required:(s:number)=>jobs.some(job=>s>=job.begin&&s<=job.end),
    run,
    prepare,
    clear() {
      jobs.length = 0;
    },
  };
}

// A traversal-only view. Object3D.add() would reparent live meshes and
// invalidate frozen world matrices. Three's third argument supplies lights,
// fog, environment and the actual shadow setup.
export function programSet(root: T.Object3D, visibleOnly: boolean) {
  const group = new T.Group();
  function include(node: T.Object3D) {
    if (!(node as T.Mesh).material) return;
    if (node.children.length) {
      const leaf = Object.create(node);
      leaf.children = [];
      group.children.push(leaf);
    } else group.children.push(node);
  }
  if (visibleOnly) root.traverseVisible(include);
  else root.traverse(include);
  return group;
}

// Resolve the safe end of an unfinished step without changing the user's
// destination. Remote work cannot affect this interval. A reversal is a new
// query from the last GPU-complete pose, never from speculative input.
export function reachable(from:number,to:number,begin:number,end:number) {
  if(to<begin || to>end)return to;
  if(from<begin)return Math.max(from,begin-.015);
  if(from>end)return Math.min(from,end+.015);
  return from;
}
