import { useLayoutEffect, useRef, useState, type MutableRefObject } from "react";
import { ArrowUpRight } from "lucide-react";
import { useLanguage } from "@/lib/language";
import { districts, tenants, interior, mark, type Visit } from "./route";
import { localized } from "./collection";

export const sections = [
  ["/", "المدينة", "City"],
  ["/work", "الأعمال", "Work"],
  ["/about", "عني", "About"],
  ["/about#services", "خدماتي", "Services"],
  ["/about#process", "كيف أعمل", "How I work"],
  ["/about#credentials", "الاعتمادات", "Credentials"],
  ["/contact", "تواصل", "Contact"],
] as const;
export function Directory({
  visit,
  live,
  enter,
}: {
  visit: Visit;
  live: MutableRefObject<Visit>;
  enter: (slug: string) => void;
}) {
  const { language, isArabic: ar } = useLanguage(),
    ref = useRef<HTMLDivElement>(null),
    first = useRef(visit);
  const [filter, select] = useState(visit.filter || "all");
  const featured = [
    "circle-section",
    "tarta-de-amor",
    "opal-stones",
    "giraffe-travel-tourism",
    "first-advance",
    "sip",
  ];
  const cards =
    filter === "all"
      ? [...tenants].sort(
          (a, b) =>
            (featured.indexOf(a.entry.slug) + 1 || 99) - (featured.indexOf(b.entry.slug) + 1 || 99),
        )
      : tenants.filter((t) => t.zone === filter);
  useLayoutEffect(() => {
    const el = ref.current!;
    const { focus, top } = first.current;
    el.scrollTop = top || 0;
    live.current = { filter, top: el.scrollTop };
    if (focus)
      el.querySelector<HTMLElement>('[data-card="' + focus + '"]')?.focus({ preventScroll: true });
    first.current = {};
  }, [filter, live]);
  return (
    <div
      ref={ref}
      className="vpage directory"
      dir={ar ? "rtl" : "ltr"}
      onScroll={(e) => (live.current = { filter, top: e.currentTarget.scrollTop })}
    >
      <div className="work-title">
        <h1>
          {ar ? "الأعمال" : "Work"}{" "}
          <small>{cards.length.toLocaleString(ar ? "ar-EG" : "en")}</small>
        </h1>
        <span />
        <div>
          {[{ key: "all", ar: "الكل", en: "All" } as const, ...districts].map((d) => (
            <button key={d.key} aria-pressed={filter === d.key} onClick={() => select(d.key)}>
              {d[language]}
            </button>
          ))}
        </div>
      </div>
      <div className="posters">
        {cards.map(({ entry: e }, i) => {
          const poster = [0, 1, 2, 3, 5, 17].includes(e.order);
          return (
            <button
              key={e.slug}
              data-card={e.slug}
              aria-label={localized(e, language).name}
              onClick={() => enter(e.slug)}
            >
              <img
                loading={i < 6 ? "eager" : "lazy"}
                className="cover"
                src={poster ? "/walk/cover" + e.order + ".webp" : interior(e, false)}
                alt=""
                onError={(ev) => {
                  ev.currentTarget.hidden = true;
                  ev.currentTarget.nextElementSibling?.removeAttribute("hidden");
                }}
              />
              <span className={e.panel} hidden={poster}>
                <img src={mark(e.slug)} alt={e.name} />
              </span>
              <ArrowUpRight />
            </button>
          );
        })}
      </div>
    </div>
  );
}
export function Process() {
  const { isArabic: ar } = useLanguage(),
    ref = useRef<HTMLDivElement>(null);
  const [active, highlight] = useState(0);
  const steps = ar
    ? ["الفكرة", "التخطيط", "التصميم", "الإطلاق"]
    : ["Idea", "Planning", "Design", "Launch"];
  function update() {
    const el = ref.current!;
    const p = el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight);
    el.style.setProperty("--flow", p * 100 + "%");
    highlight(Math.round(p * 3));
  }
  useLayoutEffect(() => {
    const o = new ResizeObserver(update);
    o.observe(ref.current!);
    return () => o.disconnect();
  }, []);
  return (
    <div tabIndex={0} ref={ref} className="vpage method" dir={ar ? "rtl" : "ltr"} onScroll={update}>
      <div>
        <h1>{ar ? "كيف أعمل" : "How I work"}</h1>
        <div className="sequence">
          {steps.map((label, i) => (
            <button
              key={i}
              aria-pressed={i === active}
              onClick={() => {
                const el = ref.current!;
                el.scrollTo({
                  top: ((el.scrollHeight - el.clientHeight) * i) / 3,
                  behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                    ? "instant"
                    : "smooth",
                });
              }}
            >
              <img src={"/walk/step" + (3 - i) + ".webp"} alt="" />
              <i />
              {label}
            </button>
          ))}
        </div>
        <img className="drawing" src="/walk/plan.webp" alt="" />
      </div>
    </div>
  );
}
export function Pages({
  page,
}: {
  page: string;
  go: (u: string) => void;
  enter: (s: string) => void;
}) {
  return <div className="vpage">{page}</div>;
}
