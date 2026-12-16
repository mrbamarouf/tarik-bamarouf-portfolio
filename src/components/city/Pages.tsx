import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MutableRefObject,
} from "react";
import {
  ArrowRight,
  ArrowUpRight,
  FileBadge,
  IdCard,
  MessageCircle,
  ScrollText,
} from "lucide-react";
import { useLanguage } from "@/lib/language";
import {
  getWhatsappHref,
  WHATSAPP_NUMBER,
  CONTACT_EMAIL,
  emailHref,
  TIKTOK_URL,
  INSTAGRAM_URL,
} from "@/lib/contact";
import { getProjectImageMetadata } from "@/lib/projectImages";
import { InstagramIcon, TikTokIcon } from "@/components/icons/SocialIcons";
import studioLogo from "@/assets/city-marks/bamarouf-studio.webp";
import { professionalCredentialsCopy } from "./studio";
import { Identity } from "./Identity";
import { districts, tenants, type Visit } from "./route";
import { localized } from "./collection";

const filters = [{ key: "all", ar: "الكل", en: "All" } as const, ...districts];

export function Directory({
  visit,
  live,
  enter,
}: {
  visit: Visit;
  live: MutableRefObject<Visit>;
  enter: (slug: string) => void;
}) {
  const { language, isArabic: ar } = useLanguage();
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(visit);
  const [filter, select] = useState(visit.filter || "all");
  const cards = filter === "all" ? tenants : tenants.filter((t) => t.zone === filter);
  useLayoutEffect(() => {
    const el = ref.current!;
    const { focus, top } = first.current;
    el.scrollTop = top || 0;
    live.current = { filter, top: el.scrollTop };
    if (focus)
      el.querySelector<HTMLElement>('[data-card="' + focus + '"]')?.focus({
        preventScroll: true,
      });
  }, [filter, live]);

  return (
    <div
      ref={ref}
      className="vpage directory tb-page"
      dir={ar ? "rtl" : "ltr"}
      onScroll={(e) => (live.current = { filter, top: e.currentTarget.scrollTop })}
    >
      <header className="work-title">
        <h1>
          {ar ? "الأعمال" : "Work"}
          <small aria-live="polite">{cards.length.toLocaleString(ar ? "ar-EG" : "en")}</small>
        </h1>
        <div role="group" aria-label={ar ? "عرض الأعمال حسب المنطقة" : "Filter work by district"}>
          {filters.map((d) => (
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
      </header>
      <div className="posters">
        {cards.map(({ entry }, i) => {
          const study = localized(entry, language);
          const image = getProjectImageMetadata(study.image);
          const tone = entry.slug === "tarta-de-amor" ? 0x431d1b : entry.primary;
          const style = {
            "--tb-brand": "#" + tone.toString(16).padStart(6, "0"),
          } as CSSProperties;
          return (
            <button
              key={entry.slug}
              data-card={entry.slug}
              style={style}
              aria-label={study.name}
              onClick={() => enter(entry.slug)}
            >
              <span className="tb-print">
                <img
                  src={study.image}
                  srcSet={image?.srcSet}
                  sizes="(max-width: 760px) 94vw, (max-width: 1870px) 46vw, 864px"
                  width={image?.width}
                  height={image?.height}
                  loading={i < 2 ? "eager" : "lazy"}
                  decoding="async"
                  alt=""
                />
              </span>
              <span className="tb-caption">
                <bdi>{study.name}</bdi>
                <small>{study.details.industry}</small>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Process() {
  const { isArabic: ar } = useLanguage();
  const ref = useRef<HTMLDivElement>(null);
  const [active, highlight] = useState(0);
  const steps = ar
    ? ["الفكرة", "التخطيط", "التصميم", "الإطلاق"]
    : ["Idea", "Planning", "Design", "Launch"];
  function update() {
    const el = ref.current!;
    const p = Math.min(
      1,
      Math.max(0, el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)),
    );
    el.style.setProperty("--flow", (p * 100).toFixed(2) + "%");
    highlight(Math.round(p * 3));
  }
  useLayoutEffect(() => {
    const el = ref.current!;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    observer.observe(el.firstElementChild!);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      tabIndex={0}
      ref={ref}
      className="vpage method tb-page"
      dir={ar ? "rtl" : "ltr"}
      onScroll={update}
    >
      <div className="tb-blueprint">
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
                    ? "auto"
                    : "smooth",
                });
              }}
            >
              <img
                src={"/walk/v3/" + ["idea", "planning", "design", "launch"][i] + ".webp"}
                alt=""
                decoding="async"
              />
              <i aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <img className="drawing" src="/walk/plan.webp" alt="" decoding="async" />
      </div>
    </div>
  );
}

const services = [
  {
    id: "site",
    ar: [
      "تصميم وتطوير المواقع",
      "أرتب محتوى موقعك وأصمم صفحاته وأبرمجها لتناسب كل شاشة، من الجوال إلى الكمبيوتر.",
    ],
    en: [
      "Web design & development",
      "I plan the content, design the pages and build a site that works across phones, tablets and desktops.",
    ],
  },
  {
    id: "shop",
    ar: [
      "المتاجر الإلكترونية",
      "أصمم رحلة الشراء من تصفح المنتجات ومقارنة الخيارات إلى إتمام الطلب.",
    ],
    en: [
      "E-commerce",
      "I design the shopping experience from browsing products and comparing options to placing an order.",
    ],
  },
  {
    id: "identity",
    ar: [
      "الهوية البصرية",
      "أصمم الشعار وأختار الألوان والخطوط، وأوضح كيف تستخدمها على الشاشات والمطبوعات.",
    ],
    en: [
      "Visual identity",
      "I design your logo, choose colours and type, and show how to use them in print and on screen.",
    ],
  },
  {
    id: "strategy",
    ar: [
      "استراتيجية العلامة",
      "أحدد معك من تخاطب، وما يميز علامتك، وكيف تتحدث مع جمهورك في كل قناة.",
    ],
    en: [
      "Brand strategy",
      "Together we define your audience, what sets your brand apart and how it speaks across channels.",
    ],
  },
] as const;

function Services() {
  const { language, isArabic: ar } = useLanguage();
  const [selected, select] = useState(0);
  const number = (i: number) =>
    (i + 1).toLocaleString(ar ? "ar-EG" : "en", { minimumIntegerDigits: 2 });

  return (
    <div
      className="vpage story design-desk tb-page"
      dir={ar ? "rtl" : "ltr"}
      data-service={services[selected].id}
    >
      <div className="tb-services">
        <div className="tb-service-index">
          <h1 id="tb-services-title">{ar ? "خدماتي" : "Services"}</h1>
          <div className="tb-service-list" role="group" aria-labelledby="tb-services-title">
            {services.map((service, i) => (
              <button
                key={service.id}
                aria-pressed={i === selected}
                aria-controls={"service-" + service.id}
                onClick={() => select(i)}
              >
                <span className="tb-folio" aria-hidden="true">
                  {number(i)}
                </span>
                {service[language][0]}
                <ArrowRight aria-hidden="true" strokeWidth={1.35} />
              </button>
            ))}
          </div>
        </div>
        <div className="tb-service-exhibits" aria-live="polite">
          {services.map((service, i) => {
            const [name, description] = service[language];
            const message = ar
              ? "السلام عليكم طارق، أرغب في طلب خدمة " + name + "."
              : "Hi Tarik, I’m interested in your " + name.toLowerCase() + " service.";
            return (
              <article
                key={service.id}
                id={"service-" + service.id}
                aria-label={name}
                data-active={selected === i}
              >
                <img
                  src={"/walk/v3/" + service.id + ".webp"}
                  width="760"
                  height="502"
                  loading="eager"
                  decoding="async"
                  alt=""
                />
                <h2>
                  <span className="tb-folio" aria-hidden="true">
                    {number(i)}
                  </span>
                  {name}
                </h2>
                <p>{description}</p>
                <a
                  href={"https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message)}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={
                    ar
                      ? "اطلب خدمة " + name + " عبر واتساب"
                      : "Enquire about " + name + " on WhatsApp"
                  }
                >
                  <MessageCircle size={18} aria-hidden="true" />
                  {ar ? "اطلب الخدمة عبر واتساب" : "Enquire on WhatsApp"}
                </a>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const credentialIcons = [FileBadge, IdCard, ScrollText];

function Credentials() {
  const { language, isArabic: ar } = useLanguage();
  const docs = professionalCredentialsCopy[language];
  return (
    <div className="vpage story license tb-page" dir={ar ? "rtl" : "ltr"}>
      <header className="tb-title">
        <h1>{docs.title}</h1>
      </header>
      <div className="tb-credentials">
        {docs.items.map((d, i) => {
          const Icon = credentialIcons[i] ?? FileBadge;
          return (
            <article key={d.actions[0].href}>
              <div className="tb-document-name">
                <Icon strokeWidth={1.25} aria-hidden="true" />
                <h2>{d.title}</h2>
                <dl>
                  <dt>{d.numberLabel}</dt>
                  <dd>
                    <bdi dir="ltr">{d.number}</bdi>
                  </dd>
                </dl>
              </div>
              <dl className="tb-document-facts">
                <div>
                  <dt>{docs.activityLabel}</dt>
                  <dd>{d.activity}</dd>
                </div>
                {d.issue && (
                  <div>
                    <dt>{docs.issueLabel}</dt>
                    <dd>{d.issue}</dd>
                  </div>
                )}
                <div>
                  <dt>{docs.expiryLabel}</dt>
                  <dd>{d.expiry}</dd>
                </div>
              </dl>
              {d.actions.map((action) => (
                <a
                  key={action.href}
                  target="_blank"
                  rel="noreferrer"
                  href={action.href}
                  aria-label={action.ariaLabel}
                >
                  {action.label}
                  <ArrowUpRight size={18} aria-hidden="true" />
                </a>
              ))}
            </article>
          );
        })}
      </div>
    </div>
  );
}

export function Pages({
  page,
  go,
}: {
  page: string;
  go: (url: string) => void;
  enter: (s: string) => void;
}) {
  const { language, isArabic: ar } = useLanguage();
  const dir = ar ? "rtl" : "ltr";

  if (page.endsWith("services")) return <Services />;
  if (page.endsWith("credentials")) return <Credentials />;

  const contact = page === "/contact";
  return (
    <div className={"vpage story tb-page " + (contact ? "inquiry-bay" : "atelier")} dir={dir}>
      <div className="tb-scene">
        <img
          className="tb-panorama"
          alt=""
          src={contact ? "/walk/v3/contact.webp" : "/walk/v3/about.webp"}
        />
        {contact ? (
          <article>
            <h1>{ar ? "نبدأ مشروعك؟" : "Let’s work together"}</h1>
            <a className="chat" href={getWhatsappHref(language)} target="_blank" rel="noreferrer">
              <MessageCircle size={21} aria-hidden="true" />
              {ar ? "تواصل عبر واتساب" : "Chat on WhatsApp"}
            </a>
            <a className="mail" href={emailHref} dir="ltr">
              {CONTACT_EMAIL}
            </a>
            <footer dir="ltr">
              <a
                href="https://bamaroufstudio.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Bamarouf Studio"
              >
                <img src={studioLogo} alt="Bamarouf Studio" />
              </a>
              <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" aria-label="Instagram">
                <InstagramIcon width={27} height={27} />
              </a>
              <a href={TIKTOK_URL} target="_blank" rel="noreferrer" aria-label="TikTok">
                <TikTokIcon width={24} height={24} />
              </a>
            </footer>
          </article>
        ) : (
          <article>
            <h1>{ar ? "أنا طارق بامعروف" : "I’m Tarik Bamarouf"}</h1>
            <p>
              {ar
                ? "أصمّم وأطوّر مواقع ومتاجر إلكترونية من جدّة. أبدأ بسماع حكاية مشروعك، وأترجمها إلى تجربة تحمل طابع علامتك في كل تفصيلة."
                : "I design and build websites and online stores in Jeddah. I start with your story and carry the character of your brand through every detail."}
            </p>
            <Identity />
            <button onClick={() => go("/about#services")}>
              {ar ? "اكتشف خدماتي" : "Explore my services"}
            </button>
          </article>
        )}
      </div>
    </div>
  );
}
