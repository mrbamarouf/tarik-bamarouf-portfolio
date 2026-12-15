import {
  getWhatsappHref,
  WHATSAPP_NUMBER,
  CONTACT_EMAIL,
  emailHref,
  TIKTOK_URL,
  INSTAGRAM_URL,
} from "@/lib/contact";
import { professionalCredentialsCopy } from "./studio";
import { MessageCircle, ArrowRight } from "lucide-react";
import { bySlug } from "./route";
import { useLayoutEffect, useRef, useState, type MutableRefObject } from "react";
import { ArrowUpRight } from "lucide-react";
import { useLanguage } from "@/lib/language";
import { districts, tenants, interior, mark, type Visit } from "./route";
import { localized } from "./collection";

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
            <button
              key={d.key}
              aria-pressed={filter === d.key}
              onClick={() => {
                first.current = {};
                select(d.key);
              }}
            >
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
const services = [
  ["تصميم وتطوير المواقع", "Web design & development", "opal-stones"],
  ["المتاجر الإلكترونية", "E-commerce", "tarta-de-amor"],
  ["الهوية البصرية", "Visual identity", "circle-section"],
  ["استراتيجية العلامة", "Brand strategy", "sip"],
] as const;
export function Pages({
  page,
  go,
  enter,
}: {
  page: string;
  go: (url: string) => void;
  enter: (s: string) => void;
}) {
  const { language, isArabic: ar } = useLanguage();
  const docs = professionalCredentialsCopy[language];
  const [selected, choose] = useState(-1);
  const layout =
    page === "/contact"
      ? "inquiry-bay"
      : page.endsWith("services")
        ? "design-desk"
        : page.endsWith("credentials")
          ? "license"
          : "atelier";
  const studio = "https://bamaroufstudio.com";
  const ask = (name: string) =>
    "https://wa.me/" +
    WHATSAPP_NUMBER +
    "?text=" +
    encodeURIComponent(
      ar
        ? "السلام عليكم طارق، أرغب في طلب خدمة " + name + "."
        : "Hi Tarik, I’m interested in your " + name.toLowerCase() + " service.",
    );
  return (
    <div className={"vpage story " + layout}>
      <div className="artwork" aria-hidden />
      <article dir={ar ? "rtl" : "ltr"}>
        {layout === "atelier" ? (
          <>
            <h1>{ar ? "أنا طارق بامعروف" : "I’m Tarik Bamarouf"}</h1>
            <p>
              {ar
                ? "أصمّم وأطوّر مواقع ومتاجر إلكترونية في جدة."
                : "I design and build websites and online stores in Jeddah."}
            </p>
            <button onClick={() => go("/about#services")}>
              {ar ? "اكتشف خدماتي" : "Explore my services"} <ArrowRight />
            </button>
          </>
        ) : layout === "design-desk" ? (
          <>
            <h1>{ar ? "خدماتي" : "Services"}</h1>
            {services.map(([a, b, slug], i) => (
              <div key={slug}>
                <button
                  className="service-row"
                  aria-expanded={selected === i}
                  onClick={() => choose(selected === i ? -1 : i)}
                >
                  {ar ? a : b}
                  <ArrowUpRight />
                </button>
                {i === selected && (
                  <div className="service-example">
                    <button onClick={() => enter(slug)}>
                      <bdi>{localized(bySlug(slug)!.entry, language).name}</bdi>
                      <ArrowUpRight />
                    </button>
                    <a href={ask(ar ? a : b)} target="_blank" rel="noreferrer">
                      {ar ? "اطلب الخدمة" : "Get in touch"}
                    </a>
                  </div>
                )}
              </div>
            ))}
          </>
        ) : layout === "license" ? (
          <>
            <h1>{docs.title}</h1>
            {docs.items.map((d) => (
              <section key={d.actions[0].href}>
                <h2>{d.title}</h2>
                <p>{d.activity}</p>
                <bdi>{d.number}</bdi>
                <p>
                  {d.issue && docs.issueLabel + " " + d.issue} · {docs.expiryLabel} {d.expiry}
                </p>
                {d.actions.map((a) => (
                  <a key={a.href} target="_blank" rel="noreferrer" href={a.href}>
                    {a.label}
                    <ArrowUpRight />
                  </a>
                ))}
              </section>
            ))}
          </>
        ) : (
          <>
            <h1>{ar ? "نبدأ مشروعك؟" : "Shall we start your project?"}</h1>
            <a className="chat" href={getWhatsappHref(language)} target="_blank" rel="noreferrer">
              <MessageCircle />
              {ar ? "تواصل عبر واتساب" : "Chat on WhatsApp"}
            </a>
            <a className="mail" href={emailHref}>
              {CONTACT_EMAIL}
            </a>
            <footer dir="ltr">
              <a href={studio} target="_blank" rel="noreferrer">
                Bamarouf Studio
              </a>
              <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
                Instagram
              </a>
              <a href={TIKTOK_URL} target="_blank" rel="noreferrer">
                TikTok
              </a>
            </footer>
          </>
        )}
      </article>
    </div>
  );
}
