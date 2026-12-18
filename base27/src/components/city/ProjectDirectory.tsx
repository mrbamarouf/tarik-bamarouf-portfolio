import { useState } from "react";
import { Search, X, ArrowUpRight } from "lucide-react";
import { useLanguage } from "@/lib/language";
import { entrances, localized } from "./collection";
import { Mark } from "./Mark";

export function ProjectDirectory({
  position,
  open,
  back,
}: {
  position: number | null;
  open: (order: number) => void;
  back: () => void;
}) {
  const { language, isArabic: ar } = useLanguage();
  const [query, search] = useState("");
  const results = entrances.filter((e) =>
    [e.name, e.slug, localized(e, "ar").name, localized(e, language).category, e.disciplines]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const label = ar ? "ابحث باسم المشروع أو المجال" : "Search by name or discipline";
  return (
    <div className="quick-list" dir={ar ? "rtl" : "ltr"}>
      <div>
        <h2>{ar ? "فهرس المشاريع" : "Project index"}</h2>
        <button onClick={back} aria-label={ar ? "العودة للمعرض" : "Back to gallery"}>
          <X />
        </button>
      </div>
      <label>
        <Search size={18} />
        <input
          type="search"
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder={label}
          aria-label={label}
        />
        <output dir="ltr">
          {results.length} / {entrances.length}
        </output>
      </label>
      <nav>
        {results.map((item) => {
          const study = localized(item, language);
          return (
            <button
              key={item.slug}
              data-entry={item.slug}
              aria-current={item.order === position ? "true" : undefined}
              onClick={() => open(item.order)}
            >
              <span>{String(item.order + 1).padStart(2, "0")}</span>
              <i data-panel={item.panel}>
                <Mark entry={item} />
              </i>
              <strong>
                <bdi>{study.name}</bdi>
                <small>{study.category}</small>
              </strong>
              <ArrowUpRight size={16} />
            </button>
          );
        })}
      </nav>
      {!results.length && (
        <p role="status">
          {ar ? "لا توجد نتائج مطابقة. جرّب اسمًا آخر." : "No matches. Try another name."}
        </p>
      )}
    </div>
  );
}
