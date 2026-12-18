import { expand, motifs } from "./motifs";
import { bySlug, mark } from "./route";

let origin: DOMRect | undefined;
let stop: (() => void) | undefined;

let departing: HTMLElement | undefined;
let stopScene: (() => void) | undefined;

// Keep only the already decoded background for the short exit transition.
// The incoming layout effect consumes it in the same commit.
export function rememberRoom(room: HTMLElement) {
  remember(room.querySelector(".can-target, .brand img"));
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const interior = room.querySelector<HTMLElement>(".interior");
  if (!interior?.querySelector("img")?.naturalWidth) return;
  const scene = document.createElement("div");
  scene.className = "departing-set " + (bySlug(room.dataset.world || "")?.motif ?? "");
  scene.style.cssText = room.style.cssText;
  scene.setAttribute("aria-hidden", "true");
  const original = interior.querySelector<HTMLElement>(".room-photo");
  scene.append(interior.cloneNode(true));
  const photo = scene.querySelector<HTMLElement>(".room-photo");
  if (original && photo) {
    photo.style.animation = "none";
    photo.style.transform = getComputedStyle(original).transform;
  }
  departing = scene;
  queueMicrotask(() => {
    if (departing === scene) departing = undefined;
  });
}

export function remember(el: Element | null) {
  origin = el?.getBoundingClientRect();
}

export function crossing(el: HTMLElement, from: string, to: string) {
  stop?.();
  const start = origin;
  origin = undefined;
  stopScene?.();
  const scene = departing;
  departing = undefined;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const id = to || from;
  const sip = id === "sip";
  const tenant = bySlug(id);
  if (!tenant) return;
  const profile = motifs[tenant.motif as keyof typeof motifs];
  if (!profile) return;
  const [aperture, twist, timing] = profile;
  const easing = "cubic-bezier(.22,.65,.25,1)";
  const room = el.querySelector<HTMLElement>(".showroom");
  if (to && room && start?.width) {
    const reveal = room
      .querySelector<HTMLElement>(".interior")!
      .animate([{ clipPath: aperture }, { clipPath: expand(aperture) }], {
        duration: timing * 0.72,
        easing,
      });
    const screens = room
      .querySelector<HTMLElement>(".screen-area")!
      .animate([{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }], {
        duration: timing * 0.88,
        easing: "ease-in-out",
      });
    stopScene = () => {
      screens.onfinish = null;
      reveal.cancel();
      screens.cancel();
      stopScene = undefined;
    };
    screens.onfinish = () => {
      stopScene = undefined;
    };
  } else if (!to && scene && (el.dataset.page === "/" || el.dataset.page === "/work")) {
    el.append(scene);
    const exit = scene.animate(
      [
        { clipPath: expand(aperture), opacity: 0.88 },
        { clipPath: aperture, opacity: 0 },
      ],
      { duration: Math.min(340, timing * 0.35), easing },
    );
    const cleanup = () => {
      exit.onfinish = null;
      exit.cancel();
      scene.remove();
      stopScene = undefined;
    };
    exit.onfinish = cleanup;
    stopScene = cleanup;
  }

  // The live street already displays the sign.
  if ((!to && el.dataset.page === "/") || !start?.width || !start.height) return;
  const destination = to
    ? el.querySelector<HTMLElement>(sip ? ".can-target" : ".brand img")
    : el.querySelector<HTMLElement>(`[data-card="${id}"]`);
  const end = destination?.getBoundingClientRect();
  if (!destination || !end?.width || !end.height) return;

  const duration = sip && to ? 880 : Math.min(to ? 430 : 320, timing * 0.54);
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
