import {
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type MutableRefObject,
} from "react";
import {
  ArrowUpRight,
  FileBadge,
  IdCard,
  ScrollText,
} from "lucide-react";
import { useLanguage } from "@/lib/language";
import { getProjectImageMetadata } from "@/lib/projectImages";
import { professionalCredentialsCopy } from "./studio";
import { tenants, type Visit } from "./route";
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
  const { language, isArabic: ar } = useLanguage();
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(visit);
  useLayoutEffect(() => {
    const el = ref.current!;
    const { focus, top } = first.current;
    el.scrollTop = top || 0;
    live.current = { top: el.scrollTop };
    if (focus)
      el.querySelector<HTMLElement>('[data-card="' + focus + '"]')?.focus({
        preventScroll: true,
      });
  }, [live]);

  return (
    <div
      ref={ref}
      className="vpage directory tb-page"
      dir={ar ? "rtl" : "ltr"}
      onScroll={(e) => (live.current = { top: e.currentTarget.scrollTop })}
    >
      <header className="work-title">
        <h1>
          {ar ? "الأعمال" : "Work"}
          <small aria-live="polite">{tenants.length.toLocaleString(ar ? "ar-EG" : "en")}</small>
        </h1>
      </header>
      <div className="posters">
        {tenants.map(({ entry }, i) => {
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

const credentialIcons = [FileBadge, IdCard, ScrollText];

export function Credentials() {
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
