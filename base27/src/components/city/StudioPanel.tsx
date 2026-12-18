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
import { Mark } from "./Mark";
import { Identity } from "./Identity";
import { galleryCaption } from "./captions";
import { palette } from "./palette";
import { WorldIndex } from "./WorldIndex";
import { DigitalStudio } from "./DigitalStudio";
import { Environment } from "./Environment";
import "./studio.css";
import "./finish.css";

export function StudioPanel({
  lighting,
  currentImage,
  directory,
  contact,
  name,
  entry,
  close,
  home,
  at,
  enter,
  nav,
  night,
}: {
  lighting: ReactNode;
  currentImage?: string;
  directory: boolean;
  contact: () => void;
  name: string;
  entry?: Entry;
  close: () => void;
  home: () => void;
  at: number;
  enter: (id: string, slide?: number) => void;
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
  const [failed, setFailed] = useState(false);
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
  const sections = (items: readonly { t: string; d: string }[]) =>
    items.map(({ t, d }) => (
      <section key={t}>
        <h3>{t}</h3>
        <p>{d}</p>
      </section>
    ));
  const services = ar
    ? [
        "تستلم تصميمًا لصفحات موقعك يعكس هوية علامتك. في معرض المجوهرات، تبرز تفاصيل كل قطعة وطريقة صنعها.",
        "تستلم نموذجًا تفاعليًا يوضّح خطوات الطلب، من اختيار النكهة إلى مراجعة التفاصيل قبل الإرسال.",
        "أصمّم نسخًا للجوال والتابلت والكمبيوتر، وأختبر تصفّح القائمة باللمس وبالماوس.",
        "أبرمج الواجهة وأختبر استجابتها، من تحميل صور المنتجات إلى تحديث الكمية عند الطلب.",
      ]
    : [
        "You get page designs built around your brand. In a jewellery gallery, I give each piece room to show its materials and craftsmanship.",
        "You get a prototype of the ordering process, from selecting a flavour to reviewing the details before sending.",
        "I design layouts for phones, tablets and desktops and check how visitors browse the menu by touch, mouse and keyboard.",
        "I build and test the interface, from loading product images to updating the quantity in an order.",
      ];
  const process = ar
    ? [
        "نحدّد من سيزور الموقع وما يحتاج إليه. تحصل على ملخص لأهداف الموقع وجمهوره.",
        "نختار الفكرة التي سيتذكرها الزائر، وأسلّمك خريطة للصفحات ومحتوى كل صفحة.",
        "أرسم مسارات التصفح وأختبرها في نموذج أولي، من أول زيارة حتى الطلب أو التواصل.",
        "أصمّم الواجهات بمقاسات مختلفة. تراجع الألوان والخطوط والحركة قبل البرمجة.",
        "تستلم موقعًا جاهزًا للنشر بعد برمجة الواجهات واختبار الروابط والأداء على الأجهزة المختلفة.",
      ]
    : [
        "We identify who will use the site and why. You get a brief outlining its audience and goals.",
        "We agree on the key message. I map out the pages and the content each one needs.",
        "I map the routes through the site and test a prototype from the first visit through to an order or enquiry.",
        "You review screen designs, type, colour and motion across sizes before development.",
        "I build the interface and test loading, links and usability across devices. You receive a site ready to launch.",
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
      <Environment page={name} night={night} room={entry?.order} />
      <div className="city-sheet">
        <header>
          <button className="signed-home" onClick={home} aria-label={ar ? "البداية" : "Home"}>
            <Identity />
          </button>
          {!entry && <nav aria-label={ar ? "الأقسام" : "Sections"}>{nav}</nav>}
          {name !== "contact" && (
            <button
              className="reach"
              data-section="contact"
              aria-label={ar ? "ابدأ مشروعك" : "Start a project"}
              onClick={contact}
            >
              <Mail />
            </button>
          )}
          <button
            className="change-language"
            lang={ar ? "en" : "ar"}
            onClick={() => setLanguage(ar ? "en" : "ar")}
          >
            {ar ? "EN" : "عربي"}
          </button>
          {lighting}
          <button className="sheet-close" onClick={close} aria-label={t.nav.close}>
            <X />
          </button>
        </header>
        <div className="city-scroll" tabIndex={0}>
          {["about", "contact", "info"].includes(name) && (
            <aside>
              {name === "info" && currentImage && (
                <div className="case-device">
                  <img
                    key={currentImage}
                    src={currentImage}
                    alt={study?.name}
                    onError={() => setFailed(true)}
                    hidden={failed}
                  />
                  {failed && (
                    <button onClick={() => setFailed(false)}>
                      {ar ? "إعادة المحاولة" : "Retry image"}
                    </button>
                  )}
                </div>
              )}
              {name === "about" && (
                <button className="signed-home" onClick={home} aria-label={ar ? "البداية" : "Home"}>
                  <Identity />
                </button>
              )}
            </aside>
          )}
          <article dir={ar ? "rtl" : "ltr"}>
            {entry && (
              <div className="study-mark" data-panel={entry.panel}>
                <Mark entry={entry} />
              </div>
            )}
            {name !== "work" && <h2 dir="auto">{title}</h2>}
            {study && next ? (
              <>
                <h3 className="overview">{ar ? "نظرة عامة" : "Overview"}</h3>
                <p className="abstract">{galleryCaption(study, language)}</p>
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
                  <a href={getWhatsappHref(language, study.name)} rel="noreferrer" target="_blank">
                    {ar ? "ناقش مشروعك معي" : "Discuss your project"} <ArrowUpRight />
                  </a>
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
              <WorldIndex key={String(directory)} enter={enter} at={at} directory={directory} />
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
                    ? "أنا طارق بامعروف. حدّثني عن مشروعك وجمهوره، وما تريد أن يفعله الزائر على موقعك."
                    : "I’m Tarik Bamarouf. Tell me who your site is for and what you want visitors to do there."}
                </p>
                <div className="correspondence">
                  <a href={emailHref}>
                    <Mail />
                    <span>
                      {ar ? "البريد الإلكتروني" : "Email"}
                      <bdi>{CONTACT_EMAIL}</bdi>
                    </span>
                  </a>
                  <a
                    href={getWhatsappHref(
                      language,
                      at ? localized(entrances[at - 1], language).name : undefined,
                    )}
                    target="_blank"
                    rel="noreferrer"
                  >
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
                  {
                    t: a.disciplines,
                    d: ar
                      ? "تصميم المواقع · تجربة المستخدم وتصميم الواجهات · التصميم المتجاوب · تطوير الواجهات"
                      : a.disciplineItems.join(" · "),
                  },
                  {
                    t: ar ? "ما أهتم به" : "What I look for",
                    d: ar
                      ? "أراجع التفاصيل التي تمنح كل موقع طابعه، من طريقة قراءة العناوين بالعربية والإنجليزية إلى سهولة التنقل بيد واحدة."
                      : "I look for the details that give a site its character, from the rhythm of Arabic and English headlines to the way a page feels when you navigate it with one hand.",
                  },
                  {
                    t: ar ? "العمل معي" : "Working together",
                    d: ar
                      ? "راسلني بفكرة الموقع والموعد الذي تستهدفه لنناقش نطاق العمل."
                      : "Send me your idea and target launch date so we can discuss the scope.",
                  },
                ])}
                <a
                  className="inquiry"
                  href={getWhatsappHref(language)}
                  target="_blank"
                  rel="noreferrer"
                >
                  {ar ? "ابدأ مشروعك" : "Start a project"} <ArrowUpRight />
                </a>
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
