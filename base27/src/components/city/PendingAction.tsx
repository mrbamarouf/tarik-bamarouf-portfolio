import { useEffect, useState, type RefObject } from "react";

// Optional escape route. Never mark a canvas ready on the basis of time.
export function PendingAction({ root, label, choose }: {
  root?: RefObject<HTMLElement | null>;
  label: string;
  choose: () => void;
}) {
  const [visible, show] = useState(false);
  useEffect(() => {
    const host = root?.current;
    const done = () => host?.querySelector("canvas[data-fitted]");
    if (done()) return;
    const timer = window.setTimeout(() => { if (!done()) show(true); }, 2500);
    const observer = new MutationObserver(() => {
      if (done()) {
        clearTimeout(timer);
        show(false);
        observer.disconnect();
      }
    });
    if (host) observer.observe(host, { subtree: true, attributes: true, attributeFilter: ["data-fitted"] });
    return () => { clearTimeout(timer); observer.disconnect(); };
  }, [root]);
  if (!visible) return null;
  return <button type="button" data-quick-entry="" onClick={e => {
    e.stopPropagation();
    if (!root?.current?.querySelector("canvas[data-fitted]")) choose();
  }} style={root ? {
    position: "absolute", top: "calc(50% + 46px)", pointerEvents: "auto", minHeight: 44,
    padding: "9px 18px", border: "1px solid #f0c68a78", borderRadius: 28, background: "#152020f2",
    color: "#fff2db", fontSize: 14, whiteSpace: "nowrap", lineHeight: 1.4
  } : undefined}>{label}</button>;
}
