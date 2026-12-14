import { palette } from "./palette";
import { entrances, localized } from "./collection";
import { Mark } from "./Mark";
import { useLanguage } from "@/lib/language";

const bands = import.meta.glob<string>("../../assets/bands/*.webp", {
  eager: true,
  import: "default",
});

export function WorldIndex({ enter, night }: { enter: (id: string) => void; night: boolean }) {
  const { language } = useLanguage();
  return (
    <div className="city-list">
      {entrances.map((entry, i) => {
        const image = bands["../../assets/bands/" + entry.slug + ".webp"];
        return (
          <button
            key={entry.slug}
            data-entry={entry.slug}
            onClick={() => enter(entry.slug)}
            aria-label={localized(entry, language).name}
            data-sign-tone={entry.panel}
            style={palette(entry).style}
          >
            <img
              className="material"
              src={image ?? `/district/i${entry.order}${night ? "-night" : ""}.webp`}
              loading={i < 3 ? "eager" : "lazy"}
              alt=""
            />
            {!image && <span className="soft-light" />}
            <small dir="ltr">{String(i + 1).padStart(2, "0")}</small>
            <Mark entry={entry} />
          </button>
        );
      })}
    </div>
  );
}
