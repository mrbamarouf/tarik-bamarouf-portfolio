// Separate deliberate ticks from the decaying tail of a precision scroll.
// Use the event's clock, independent of image decoding, camera or hover animation.
export function wheelGesture() {
  let last = -Infinity,
    fired = -Infinity,
    previous = 0,
    sum = 0,
    direction = 0,
    decaying = false,
    tail = false;
  return (
    event: Pick<WheelEvent, "deltaMode" | "deltaX" | "deltaY" | "ctrlKey" | "metaKey">,
    now: number,
  ) => {
    if (event.ctrlKey || event.metaKey) return 0;
    const unit = event.deltaMode;
    const raw = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    if (!raw) return 0;
    const delta = raw * (unit === 1 ? 16 : unit === 2 ? 800 : 1);
    const sign = Math.sign(delta),
      amount = Math.abs(delta),
      gap = now - last;
    const reverse = direction && sign !== direction;
    // Tiny sign changes at the end of a fling don't start a new gesture.
    if (reverse && amount < 3 && gap < 80 && tail) return 0;
    const tick = gap >= 74 && amount >= 14 && Math.abs(amount - previous) < 0.1;
    const restart =
      now - fired >= 94 &&
      amount >= 8 &&
      (amount > previous * 1.7 + 2 || (gap >= 68 && amount > previous * 1.12));
    // A late event can still be part of a fast fling. Extend the tail only
    // while deltas keep falling, never for equal ticks or a reversal.
    const falling = amount < previous * 0.98;
    const coasting = tail && falling && gap < (decaying || previous > 240 ? 300 : 170);
    if (reverse || tick || restart || (gap >= 108 && !coasting)) {
      tail = false;
      decaying = false;
      sum = 0;
    } else if (coasting && amount < previous * 0.92) {
      decaying = true;
    }
    direction = sign;
    previous = amount;
    last = now;
    if (tail) return 0;
    sum += amount;
    if (sum < 10) return 0;
    tail = true;
    fired = now;
    return sign;
  };
}
