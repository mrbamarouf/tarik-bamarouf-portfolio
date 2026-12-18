// Router locations may be internal while direct History calls require public paths.
export function cityPath(path: string, basepath: string): string {
  const base = basepath.replace(/\/$/, "");
  const local = base && (path === base || path.startsWith(base + "/")) ? path.slice(base.length) : path;
  return local.replace(/\/$/, "") || "/";
}
