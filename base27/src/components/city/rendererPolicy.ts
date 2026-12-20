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
