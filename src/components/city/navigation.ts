// Treat the whole wheel stream, including momentum, as a single gesture.
// Read deltaMode before the values (Firefox may convert line units on access).
export function wheelGesture() {
  let last = -Infinity;
  let sum = 0;
  let consumed = false;
  return (
    event: Pick<WheelEvent, "deltaMode" | "deltaX" | "deltaY" | "ctrlKey" | "metaKey">,
    now: number,
    moving: boolean,
  ) => {
    if (event.ctrlKey || event.metaKey) return 0;
    const unit = event.deltaMode;
    const raw = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    if (!raw) return 0;
    if (now - last >= 185) {
      consumed = false;
      sum = 0;
    }
    last = now;
    if (moving) consumed = true;
    if (consumed) return 0;
    if (raw * sum < 0) sum = 0;
    sum += raw * (unit === 1 ? 16 : unit === 2 ? 800 : 1);
    if (Math.abs(sum) < 10) return 0;
    consumed = true;
    return Math.sign(sum);
  };
}

export function transitioning(element: Element | null) {
  return !!element?.getAnimations?.().some((a) => a.playState === "running" || a.pending);
}
