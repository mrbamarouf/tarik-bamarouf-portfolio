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

type Task = { begin: number; end: number; run: () => void };
export function streamQueue() {
  let cost = 4;
  const jobs: Task[] = [];
  function add(begin: number, end: number, run: () => void) {
    jobs.push({ begin, end, run });
  }
  function run(s: number, speed: number, first: boolean, network: boolean) {
    let next: Task | undefined,
      best = Infinity;
    const lead = streamHorizon() + cost * 0.001;
    for (let i = jobs.length - 1; i >= 0; i--) {
      const job = jobs[i],
        d = T.MathUtils.clamp(s, job.begin, job.end) - s;
      const ahead = d * speed > 0;
      const distance = Math.abs(d);
      const margin = (network ? 40 : 22) + (ahead ? Math.min(185, Math.abs(speed) * lead) : 0);
      if (distance === 0 || (!first && network && distance <= margin)) {
        jobs.splice(i, 1);
        const start = performance.now();
        job.run();
        cost = 0.75 * cost + 0.25 * (performance.now() - start);
      } else if (!first && !network && distance <= margin) {
        const score = distance / (ahead ? 2 : 1);
        if (score < best) {
          next = job;
          best = score;
        }
      }
    }
    return next;
  }
  function prepare(job: Task) {
    const at = jobs.indexOf(job);
    if (at < 0) return;
    jobs.splice(at, 1);
    const start = performance.now();
    job.run();
    cost = 0.75 * cost + 0.25 * (performance.now() - start);
  }
  return {
    add,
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
