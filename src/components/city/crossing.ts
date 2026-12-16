import { motifs } from "./motifs";
import { bySlug, mark } from "./route";

let origin: DOMRect | undefined;
let stop: (() => void) | undefined;

export function remember(el: Element | null) {
  origin = el?.getBoundingClientRect();
}

export function crossing(el: HTMLElement, from: string, to: string) {
  stop?.();
  const start = origin;
  origin = undefined;
  // The live street already displays the sign. Cancel an interrupted entry
  // and consume its origin before revealing the city, without a second mark.
  if (!to && el.dataset.page === "/") return;
  if (!start?.width || !start.height || matchMedia("(prefers-reduced-motion: reduce)").matches)
    return;

  const id = to || from;
  const sip = id === "sip";
  const tenant = bySlug(id);
  const destination = to
    ? el.querySelector<HTMLElement>(sip ? ".can-target" : ".brand img")
    : el.querySelector<HTMLElement>(`[data-card="${id}"]`);
  const end = destination?.getBoundingClientRect();
  if (!tenant || !destination || !end?.width || !end.height) return;

  const profile = motifs[tenant.motif as keyof typeof motifs];
  if (!profile) return;
  const [, twist, timing] = profile;
  const duration = sip && to ? 880 : Math.min(to ? 430 : 320, timing * 0.54);
  const easing = "cubic-bezier(.22,.65,.25,1)";
  const img = document.createElement("img");
  img.className = "flying";
  img.alt = "";
  img.src = sip ? "/walk/can.webp" : mark(id);
  // Size once. Translate the centre between the two measured rectangles and
  // scale uniformly so the mark's proportions survive different sign sizes.
  const box = to ? end : start;
  img.style.width = box.width + "px";
  img.style.height = box.height + "px";
  const x = start.left + start.width / 2;
  const y = start.top + start.height / 2;
  const dx = end.left + end.width / 2 - x;
  const dy = end.top + end.height / 2 - y;
  const scale = (r: DOMRect) => Math.min(r.width / box.width, r.height / box.height, 1.6);
  const frame = (t: number, turn = "") => {
    const tx = x + dx * t - box.width / 2;
    const ty = y + dy * t - box.height / 2;
    const size = scale(start) * (1 - t) + scale(end) * t;
    return { transform: `translate3d(${tx}px,${ty}px,0) scale(${size}) ${turn}` };
  };
  const room = el.querySelector<HTMLElement>(".showroom");
  const reveal = room?.animate([{ opacity: sip ? 0.18 : 0.7 }, { opacity: 1 }], {
    duration: sip ? 580 : 200,
    easing,
  });
  const hide = destination instanceof HTMLImageElement && !sip;
  const opacity = destination.style.opacity;
  if (hide) destination.style.opacity = "0";
  document.body.append(img);

  const bubbles: HTMLElement[] = [];
  if (sip && to) {
    for (let i = 0; i < 9; i++) {
      const bubble = document.createElement("i");
      bubble.className = "spritz";
      bubble.setAttribute("aria-hidden", "true");
      document.body.append(bubble);
      bubbles.push(bubble);
      const bx = x + dx + Math.sin(i * 2.4) * end.width * 0.44;
      const by = y + dy + Math.cos(i * 2.4) * end.height * 0.42;
      bubble.animate(
        [
          { transform: `translate3d(${x}px,${y}px,0)`, opacity: 0 },
          { opacity: 0.8, offset: 0.62 },
          { transform: `translate3d(${bx}px,${by}px,0)`, opacity: 0 },
        ],
        { duration: duration - i * 12, easing: "ease-out", fill: "forwards" },
      );
    }
  }

  const flight = img.animate(
    [
      { ...frame(0, sip && !to ? "rotate(-9deg)" : ""), opacity: 1 },
      { ...frame(0.62, twist), opacity: 1, offset: 0.62 },
      { ...frame(1, sip && to ? "rotate(-9deg)" : ""), opacity: hide ? 1 : 0 },
    ],
    { duration, easing },
  );
  const cleanup = () => {
    window.removeEventListener("resize", cleanup);
    flight.onfinish = flight.oncancel = null;
    flight.cancel();
    reveal?.cancel();
    img.remove();
    bubbles.forEach((bubble) => bubble.remove());
    if (hide) destination.style.opacity = opacity;
    stop = undefined;
  };
  window.addEventListener("resize", cleanup, { once: true });
  stop = cleanup;
  flight.onfinish = flight.oncancel = cleanup;
}
