let motion: MediaQueryList | undefined;
export const reduced = () => (motion ??= matchMedia("(prefers-reduced-motion: reduce)")).matches;

// Worker exceptions cross the message boundary as strings. A failed GPU
// fence is not a reason to run the identical first draw on the UI thread.
export function coldStall(error: unknown) {
  const message = error instanceof Error ? error.message : String(error).replace(/^Error: /, "");
  return [
    "House preparation timed out", "Plaza first frame stalled", "House GPU did not complete the first frame",
    "City preparation timed out", "Worker initialization timed out", "Worker frame acknowledgement timed out",
    "First GPU frame did not complete"
  ].includes(message);
}

export function retireRenderer(worker?: Worker) {
  if (!worker) return;
  worker.dispatchEvent(new Event("cancel-streams"));
  worker.terminate();
}

// Lost contexts start a new GPU timeline, even when the worker survives.
export function sameView(a:{w:number;h:number;dpr:number;night:boolean},
  w:number,h:number,night:boolean,dpr:number) {
  return a.w===w && a.h===h && a.night===night && a.dpr===dpr;
}
export function currentFrame(reply:{generation?:number;serial?:number},generation:number,serial?:number){
  return serial!=null && reply.generation===generation && reply.serial===serial;
}
