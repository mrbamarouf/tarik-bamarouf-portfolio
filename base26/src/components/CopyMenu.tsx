import { useState, useRef } from "react";
import { Ellipsis } from "lucide-react";
import { publicLink } from "../../../shared/link.js";
export function CopyMenu({ ar }: { ar: boolean }) {
  const [copied, show] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  async function copy() {
    const target = publicLink();
    try {
      await navigator.clipboard.writeText(target);
      show(true);
    } catch {
      const el = input.current;
      if (!el) return;
      el.hidden = false;
      el.value = target;
      el.focus();
      el.select();
      el.setSelectionRange(0, target.length);
    }
  }
  return (
    <details
      className="tb-share"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false;
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.currentTarget.open = false;
        }
      }}
      onToggle={(e) => {
        if (!e.currentTarget.open) {
          show(false);
          if (input.current) input.current.hidden = true;
        }
      }}
    >
      <summary aria-label={ar ? "مشاركة" : "Share"}>
        <Ellipsis size={18} />
      </summary>
      <section>
        <button type="button" onClick={copy} aria-live="polite">
          {copied ? (ar ? "تم نسخ الرابط" : "Link copied") : ar ? "نسخ الرابط" : "Copy link"}
        </button>
        <input hidden ref={input} readOnly aria-label={ar ? "الرابط" : "Link"} dir="ltr" />
      </section>
    </details>
  );
}
