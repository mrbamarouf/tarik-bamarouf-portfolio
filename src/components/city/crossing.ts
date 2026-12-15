import { motifs, expand } from "./motifs";
import { bySlug, mark } from "./route";
let origin: DOMRect | undefined;
export function crossing(el: HTMLElement, from: string, to: string) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const id = to || from,
    sip = id === "sip";
  const door =
    el.querySelector('[data-door="' + id + '"] ' + (sip ? ".tin" : ".plaque img")) ||
    el.querySelector('[data-card="' + id + '"]');
  const target = el.querySelector(sip ? ".can-target" : ".brand img");
  const start = to ? origin : target?.getBoundingClientRect() || origin;
  const end = (to ? target : door)?.getBoundingClientRect();
  origin = undefined;
  if (!start || !end || !start.width || !end.width) return;
  const img = document.createElement("img");
  img.className = "flying";
  img.alt = "";
  img.src = sip ? "/walk/can.webp" : mark(id);
  const dock = to ? target : door;
  const room = el.querySelector<HTMLElement>(".showroom");
  const destination = sip && to ? room : (dock as HTMLElement);
  const [shape, twist, duration] = motifs[bySlug(id)!.motif as keyof typeof motifs];
  const subject = room || el.querySelector<HTMLElement>(".viewport,.directory");
  const easing = "cubic-bezier(.22,.65,.25,1)";
  if (subject && !sip)
    subject.animate([{ clipPath: shape }, { clipPath: expand(shape) }], { duration, easing });
  if (sip && to && room) {
    const scene = room.querySelector<HTMLElement>(".interior")!;
    scene.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 230,
      delay: duration - 180,
      fill: "backwards",
    });
    room.animate([{ opacity: 0.02 }, { opacity: 1 }], {
      duration: 370,
      delay: duration - 310,
      fill: "backwards",
    });
  }

  if (destination && !(sip && to)) destination.style.opacity = "0";
  const frame = (r: DOMRect, angle: number) => ({
    left: r.left + "px",
    top: r.top + "px",
    width: r.width + "px",
    height: r.height + "px",
    transform: "rotate(" + angle + "deg)",
  });
  document.body.append(img);
  if (sip) {
    for (let i = 0; i < 15; i++) {
      const bubble = document.createElement("i");
      bubble.className = "spritz";
      document.body.append(bubble);
      const dx = Math.sin(i * 2.4) * end.width * 0.54;
      const dy = Math.cos(i * 2.4) * end.height * 0.55;
      bubble.animate(
        [
          {
            left: start.left + start.width * 0.5 + "px",
            top: start.top + start.height * 0.5 + "px",
            opacity: 0,
          },
          { opacity: 0.86, offset: 0.65 },
          {
            left: end.left + end.width * 0.5 + dx + "px",
            top: end.top + end.height * 0.5 + dy + "px",
            opacity: 0,
          },
        ],
        { duration: duration + i * 10, easing: "ease-out" },
      ).onfinish = () => bubble.remove();
    }
  }
  const flight = img.animate(
    [frame(start, to ? 0 : -9), { transform: twist, offset: 0.54 }, frame(end, to ? -9 : 0)],
    {
      duration,
      easing: "cubic-bezier(.22,.65,.25,1)",
      fill: "forwards",
    },
  );
  const cleanup = () => {
    img.remove();
    if (destination) destination.style.opacity = "";
  };
  flight.onfinish = flight.oncancel = cleanup;
}
export function remember(el: Element | null) {
  origin = el?.getBoundingClientRect();
}
