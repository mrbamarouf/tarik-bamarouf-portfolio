import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Copy, Check, X } from "lucide-react";
import { formatLocalizedNumber, siteCopy, useLanguage } from "@/lib/language";
import {
  CONTACT_EMAIL,
  emailHref,
  getWhatsappHref,
  WHATSAPP_DISPLAY,
  INSTAGRAM_URL,
  TIKTOK_URL,
} from "@/lib/contact";
import { entrances, localized, galleryOf, imagesOf, type Entry } from "./collection";
import { professionalCredentialsCopy, serviceVisuals } from "./studio";
import portrait from "@/assets/about.webp";
import wall from "@/assets/final-cta-wall.webp";
import hero from "@/assets/cinematic-hero.webp";

export function StudioPanel({
  name,
  entry,
  close,
  enter,
  nav,
  select,
}: {
  name: string;
  entry?: Entry;
  close: () => void;
  enter: (id: string) => void;
  nav: ReactNode;
  select: (index: number) => void;
}) {
  const { language, isArabic: ar } = useLanguage();
  const t = siteCopy[language],
    { about: a, contact: c, project: p } = t;
  const dialog = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const docs = professionalCredentialsCopy[language];
  const study = entry && localized(entry, language);
  const screens = study ? imagesOf(study) : [];
  const next =
    study &&
    (entrances.find((e) => e.slug === study.nextSlug) ??
      entrances[(entrances.findIndex((e) => e === entry) + 1) % entrances.length]);
  const title = study
    ? study.name
    : name === "credentials"
      ? docs.title
      : t.nav[name as keyof typeof t.nav] || t.nav.about;
  const picture =
    study?.image ?? (name === "contact" ? wall : name === "process" ? hero : portrait);
  const sections = (items: readonly { t: string; d: string }[], visuals = false) =>
    items.map(({ t, d }, i) => (
      <section key={t}>
        {visuals && <img alt="" loading="lazy" src={serviceVisuals[i].image} />}
        <h3>{t}</h3>
        <p>{d}</p>
      </section>
    ));
  return (
    <dialog
      dir={ar ? "rtl" : "ltr"}
      className="city-panel"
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
          <span dir="ltr">TARIK BAMAROUF / 2027</span>
          <button onClick={close} aria-label={t.nav.close}>
            <X />
          </button>
        </header>
        <div className="city-scroll">
          {name !== "work" && (
            <aside>
              <img src={picture} alt={study?.name ?? (picture === portrait ? a.portraitAlt : "")} />
            </aside>
          )}
          <article>
            <h2 dir="auto">{title}</h2>
            {study && next ? (
              <>
                <p>{study.intro}</p>
                <dl>
                  {[
                    [p.client, study.details.client],
                    [p.industry, study.details.industry],
                    [p.service, study.details.services],
                    [p.year, study.details.year],
                    [p.type, study.details.platform],
                  ].map(([key, v]) => (
                    <div key={key}>
                      <dt>{key}</dt>
                      <dd dir="auto">{v}</dd>
                    </div>
                  ))}
                </dl>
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
                {study.overview &&
                  sections(
                    (["challenge", "approach", "outcome"] as const).map((k) => ({
                      t: p[k],
                      d: study.overview![k],
                    })),
                  )}
                {study.reflection && (
                  <section>
                    <h3>{p.reflection}</h3>
                    <p>{study.reflection}</p>
                  </section>
                )}
                <h3>{p.gallery}</h3>
                {galleryOf(study).map((s, i) => (
                  <section key={i}>
                    <button
                      onClick={() =>
                        select(screens.findIndex((screen) => screen.image === s.image))
                      }
                    >
                      {s.title}
                      <ArrowUpRight />
                    </button>
                    <p>{s.caption}</p>
                  </section>
                ))}
                <button onClick={() => enter(next.slug)}>
                  {p.next} · <bdi>{localized(next, language).name}</bdi>
                  <ArrowUpRight />
                </button>
              </>
            ) : name === "work" ? (
              <>
                <p>
                  {t.home.clientsLine.replace(
                    "{projectCount}",
                    formatLocalizedNumber(entrances.length, language),
                  )}
                </p>
                <div className="city-list">
                  {entrances.map((item, i) => (
                    <button key={item.slug} data-entry={item.slug} onClick={() => enter(item.slug)}>
                      <small>{String(i + 1).padStart(2, "0")}</small>
                      <bdi>{localized(item, language).name}</bdi>
                      <ArrowUpRight />
                    </button>
                  ))}
                </div>
              </>
            ) : name === "credentials" ? (
              docs.items.map((doc) => (
                <section key={doc.title}>
                  <h3>{doc.title}</h3>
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
              ))
            ) : name === "services" ? (
              <>
                <h3>{t.home.aboutTitle}</h3>
                <p>{t.home.aboutBody}</p>
                {sections(t.services, true)}
              </>
            ) : name === "process" ? (
              <>
                <h3>{Object.values(t.home.approachHeadline).join(" ")}</h3>
                <p>{t.home.approachBody}</p>
                {sections(t.home.approachStages)}
                <h3>{t.home.processLabel}</h3>
                {sections(t.steps)}
              </>
            ) : name === "contact" ? (
              <>
                <h3>
                  {c.titleA}
                  {c.titleB}
                </h3>
                <p>{c.body}</p>
                <section>
                  <a dir="ltr" href={emailHref}>
                    {CONTACT_EMAIL}
                    <ArrowUpRight />
                  </a>
                  <p>{c.whatsappBody}</p>
                  <a href={getWhatsappHref(language)} target="_blank" rel="noreferrer">
                    {c.whatsapp} <bdi>{WHATSAPP_DISPLAY}</bdi>
                    <ArrowUpRight />
                  </a>
                </section>
                <section>
                  <h3>{t.home.ctaTitle}</h3>
                  <p>{t.home.ctaBody}</p>
                  <a href="https://bamaroufstudio.com/" target="_blank" rel="noreferrer">
                    {t.nav.studio} <ArrowUpRight />
                  </a>
                  <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
                    Instagram <ArrowUpRight />
                  </a>
                  <a href={TIKTOK_URL} target="_blank" rel="noreferrer">
                    TikTok <ArrowUpRight />
                  </a>
                </section>
                <p>{t.footer.location}</p>
                <small>{t.footer.rights}</small>
              </>
            ) : (
              <>
                <h3>
                  {a.titleA}
                  {a.titleB}
                </h3>
                <p>{a.titleC}</p>
                {sections([
                  { t: a.biography, d: a.biographyBody },
                  { t: a.philosophy, d: a.philosophyBody },
                  { t: a.disciplines, d: a.disciplineItems.join(" · ") },
                  { t: a.recognition, d: a.recognitionBody },
                ])}
              </>
            )}
          </article>
        </div>
        {!entry && <nav>{nav}</nav>}
      </div>
    </dialog>
  );
}
