import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Copy, Check, Mail, X } from "lucide-react";
import { siteCopy, useLanguage } from "@/lib/language";
import {
  CONTACT_EMAIL,
  emailHref,
  getWhatsappHref,
  WHATSAPP_DISPLAY,
  INSTAGRAM_URL,
  TIKTOK_URL,
} from "@/lib/contact";
import { entrances, localized, type Entry } from "./collection";
import { professionalCredentialsCopy } from "./studio";
import studio from "@/assets/bamarouf-studio-logo-full.png";
import instagram from "@/assets/city-marks/instagram.svg";
import tiktok from "@/assets/city-marks/tiktok.svg";
import whatsapp from "@/assets/city-marks/whatsapp.svg";
import { Identity } from "./Identity";
import { palette } from "./palette";
import { WorldIndex } from "./WorldIndex";
import { DigitalStudio } from "./DigitalStudio";
import "./studio.css";

const rooms = ["work", "about", "services", "process", "credentials", "contact"];
const visual = (n: number) => "/district/p" + n + ".webp";

export function StudioPanel({
  name,
  entry,
  close,
  home,
  at,
  enter,
  nav,
  night,
}: {
  name: string;
  entry?: Entry;
  close: () => void;
  home: () => void;
  at: number;
  enter: (id: string) => void;
  nav: ReactNode;
  night: boolean;
}) {
  const { language, isArabic: ar, setLanguage } = useLanguage();
  const t = siteCopy[language],
    { about: a, project: p } = t;
  const dialog = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const docs = professionalCredentialsCopy[language];
  const study = entry && localized(entry, language);
  const theme = entry && palette(entry);

  const next =
    study &&
    (entrances.find((e) => e.slug === study.nextSlug) ??
      entrances[(entrances.findIndex((e) => e === entry) + 1) % entrances.length]);
  const title = study
    ? study.name
    : name === "credentials"
      ? docs.title
      : t.nav[name as keyof typeof t.nav] || t.nav.about;
  const number = Math.max(0, rooms.indexOf(name));
  const picture = entry
    ? "/district/i" + entry.order + (night ? "-night" : "") + ".webp"
    : visual(number);
  const sections = (items: readonly { t: string; d: string }[]) =>
    items.map(({ t, d }) => (
      <section key={t}>
        <h3>{t}</h3>
        <p>{d}</p>
      </section>
    ));
  const services = ar
    ? [
        "أصمم موقعًا ينطلق من هوية العلامة، ويربط قصتها ومنتجاتها بما يبحث عنه زوارها.",
        "أرتب المحتوى وأرسم خطوات التصفح، ثم أصمم الواجهة من أول عنوان حتى نموذج التواصل.",
        "أحدد لكل شاشة ما يظهر أولًا، وأختبر القراءة والتنقل باللمس على الجوال والآيباد وبالفأرة على الكمبيوتر.",
        "أحوّل التصميم إلى واجهة سريعة، وأضبط الحركة وتحميل الصور وأراجع التفاعل مع لوحة المفاتيح.",
      ]
    : [
        "I design a site around the character of your brand, connecting its story and products with what visitors come to find.",
        "I map the path from a visitor’s first question to their next step, then design the interface down to the last form field.",
        "I shape the reading order for each screen and check touch, pointer and keyboard interactions across devices.",
        "I build the interface, tune motion and image loading, and test the details that make the site feel responsive.",
      ];
  const process = ar
    ? [
        "أبدأ بحوار معك حول جمهور المشروع واحتياجاته، ونحدد معًا ما نريد أن يحققه الموقع.",
        "نختار الفكرة التي ينبغي أن يتذكرها الزائر، ونرتب النصوص والصور حولها.",
        "أرسم مسارات التصفح وأختبرها في نموذج أولي، من أول زيارة حتى الطلب أو التواصل.",
        "أضبط الخطوط والألوان والمساحات والحركة بما يناسب هوية المشروع على كل شاشة.",
        "أبرمج الواجهات وأراجع سرعة التحميل والروابط وسهولة الاستخدام قبل الإطلاق.",
      ]
    : [
        "We start with your audience, what they need and the purpose of the site. Together we agree on the brief.",
        "We choose the idea a visitor should remember and arrange the writing and imagery around it.",
        "I map the routes through the site and test a prototype from the first visit through to an order or enquiry.",
        "I refine type, colour, spacing and motion to express the brand on every screen.",
        "I build the interface, then check loading, links and usability across devices before launch.",
      ];
  return (
    <dialog
      dir={ar ? "rtl" : "ltr"}
      className="city-panel"
      data-page={name}
      data-world={entry?.slug}
      data-bright={theme?.bright}
      style={theme?.style}
      aria-label={title}
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div className="city-sheet">
        <header>
          <button className="signed-home" onClick={home} aria-label={ar ? "البداية" : "Home"}>
            <Identity />
          </button>
          {!entry && <nav aria-label={ar ? "الأقسام" : "Sections"}>{nav}</nav>}
          <button
            className="change-language"
            lang={ar ? "en" : "ar"}
            onClick={() => setLanguage(ar ? "en" : "ar")}
          >
            {ar ? "EN" : "عربي"}
          </button>
          <button className="sheet-close" onClick={close} aria-label={t.nav.close}>
            <X />
          </button>
        </header>
        <div className="city-scroll" tabIndex={0}>
          {["about", "contact", "info"].includes(name) && (
            <aside>
              <img src={picture} alt="" />
              {name === "about" && (
                <button className="signed-home" onClick={home} aria-label={ar ? "البداية" : "Home"}>
                  <Identity />
                </button>
              )}
            </aside>
          )}
          <article>
            {name === "work" ? (
              <div className="index-title">
                <h2>{title}</h2>
                <span>
                  {entrances.length}
                  {ar ? " مشروعًا" : " projects"}
                </span>
              </div>
            ) : (
              <h2 dir="auto">{title}</h2>
            )}
            {study && next ? (
              <>
                <p className="abstract">
                  {study.intro.match(/^.*?[.!؟](?=\s|$)/)?.[0] ?? study.intro}
                </p>
                <section className="scope">
                  <h3>{ar ? "الأعمال المنفذة" : "Scope of work"}</h3>
                  <p>
                    {entry?.slug === "khalid-bamarouf"
                      ? ar
                        ? "تصميم موقع ثنائي اللغة وتنظيم عرض خدمات هندسة الأنظمة والأتمتة."
                        : "Bilingual website design and presentation of systems engineering and automation services."
                      : entry?.slug === "noor-bamarouf"
                        ? ar
                          ? "تصميم وتطوير معرض أعمال متجاوب بالعربية والإنجليزية لعرض مشاريع الهوية والتغليف والمطبوعات."
                          : "Bilingual portfolio design, responsive layouts and front-end development for identity, packaging and print projects."
                        : study.details.services}
                  </p>
                </section>
                <nav className="project-tools" aria-label={ar ? "روابط المشروع" : "Project links"}>
                  {study.url && study.url !== "#" && (
                    <a target="_blank" rel="noreferrer" href={study.url}>
                      {p.visitWebsite}
                      <ArrowUpRight />
                    </a>
                  )}
                  <button
                    onClick={async () => {
                      const url = location.origin + location.pathname;
                      try {
                        await navigator.clipboard.writeText(url);
                        setCopied(true);
                      } catch {
                        window.prompt(ar ? "رابط المشروع" : "Project URL", url);
                      }
                    }}
                  >
                    {copied ? <Check /> : <Copy />}
                    {ar ? "نسخ رابط المشروع" : "Copy project link"}
                  </button>
                  <button
                    onClick={() => enter(next.slug)}
                    aria-label={p.next + " " + localized(next, language).name}
                  >
                    {p.next}
                    <ArrowUpRight />
                  </button>
                </nav>
              </>
            ) : name === "work" ? (
              <WorldIndex enter={enter} night={night} at={at} />
            ) : name === "credentials" ? (
              <div className="archive">
                <button className="folio" onClick={home} aria-label={ar ? "البداية" : "Home"}>
                  <span dir="ltr">PORTFOLIO / 2027</span>
                  <Identity />
                  <small>{docs.title}</small>
                </button>
                <div className="documents">
                  {docs.items.map((doc, index) => (
                    <section className="certificate" key={doc.title}>
                      <h3>
                        <span dir="ltr">0{index + 1}</span> {doc.title}
                      </h3>
                      <dl>
                        {[
                          [doc.numberLabel, doc.number],
                          [docs.activityLabel, doc.activity],
                          [docs.issueLabel, doc.issue],
                          [docs.expiryLabel, doc.expiry],
                        ].map(
                          ([key, v]) =>
                            v && (
                              <div key={key}>
                                <dt>{key}</dt>
                                <dd dir="auto">{v}</dd>
                              </div>
                            ),
                        )}
                      </dl>
                      {doc.actions.map((action) => (
                        <a
                          href={action.href}
                          aria-label={action.ariaLabel}
                          key={action.href}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {action.label}
                          <ArrowUpRight />
                        </a>
                      ))}
                    </section>
                  ))}
                </div>
              </div>
            ) : name === "services" || name === "process" ? (
              <DigitalStudio
                kind={name}
                enter={enter}
                descriptions={name === "services" ? services : process}
              />
            ) : name === "contact" ? (
              <>
                <p>
                  {ar
                    ? "حدثني عن مشروعك، وما تود أن يراه زوار موقعك."
                    : "Tell me about your project and what you want visitors to discover."}
                </p>
                <div className="correspondence">
                  <a href={emailHref}>
                    <Mail />
                    <span>
                      {ar ? "البريد الإلكتروني" : "Email"}
                      <bdi>{CONTACT_EMAIL}</bdi>
                    </span>
                  </a>
                  <a href={getWhatsappHref(language)} target="_blank" rel="noreferrer">
                    <img src={whatsapp} alt="" />
                    <span>
                      {ar ? "واتساب" : "WhatsApp"}
                      <bdi dir="ltr">{WHATSAPP_DISPLAY}</bdi>
                    </span>
                  </a>
                </div>
                <div className="channels">
                  <a href="https://bamaroufstudio.com/" target="_blank" rel="noreferrer">
                    <img src={studio} alt="BAMAROUF STUDIO" />
                  </a>
                  <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
                    <img src={instagram} alt="" /> Instagram{" "}
                  </a>
                  <a href={TIKTOK_URL} target="_blank" rel="noreferrer">
                    <img src={tiktok} alt="" /> TikTok
                  </a>
                </div>
                <footer>
                  <span>{t.footer.location}</span>
                  <span>{t.footer.rights}</span>
                </footer>
              </>
            ) : (
              <>
                <p>
                  {ar
                    ? "أنا طارق بامعروف، مصمم ومطور مواقع مستقل. أجمع بين تصميم تجربة المستخدم وتطوير الواجهات، من رسم الفكرة إلى إطلاق الموقع."
                    : "I’m Tarik Bamarouf, an independent web designer and developer. I take projects from early sketches to launch, designing the experience and building the interface."}
                </p>
                {sections([
                  {
                    t: ar ? "فلسفتي في التصميم" : "Design philosophy",
                    d: ar
                      ? "أبدأ بالسؤال الذي جاء الزائر ليجد إجابته. ثم أرتب النصوص والصور وأختار إيقاع الحركة حتى تتضح له الخطوة التالية."
                      : "I start with the question that brought someone to the site. The order of the copy, the choice of images and the timing of a transition should make the next step clear.",
                  },
                  { t: a.disciplines, d: a.disciplineItems.join(" · ") },
                  {
                    t: ar ? "ما أهتم به" : "What I look for",
                    d: ar
                      ? "أراجع التفاصيل التي تمنح كل موقع طابعه، من طريقة قراءة العناوين بالعربية والإنجليزية إلى سهولة التنقل بيد واحدة."
                      : "I look for the details that give a site its character, from the rhythm of Arabic and English headlines to the way a page feels when you navigate it with one hand.",
                  },
                  { t: ar ? "التعاون" : "Availability", d: a.recognitionBody },
                ])}
              </>
            )}
          </article>
          {!entry && (
            <nav className="mobile-sections" aria-label={ar ? "الأقسام" : "Sections"}>
              {nav}
            </nav>
          )}
        </div>
      </div>
    </dialog>
  );
}
