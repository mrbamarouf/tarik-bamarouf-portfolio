import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, Maximize2, Minus, Plus, X } from "lucide-react";
import { useLanguage } from "@/lib/language";
import { getWhatsappHref } from "@/lib/contact";
import { Identity } from "./Identity";
import type { Screen } from "./collection";

type Point = { x: number; y: number };
const distance = ([a, b]: Point[]) => Math.hypot(a.x - b.x, a.y - b.y);
const initial = { x: 0, y: 0, scale: 1 };
export function Viewer({
  contact,
  home,
  screens,
  index,
  step,
  close,
}: {
  contact: string;
  home: () => void;
  screens: Screen[];
  index: number;
  step: (n: number) => void;
  close: () => void;
}) {
  const { isArabic: ar, language } = useLanguage();
  const modal = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);
  const [view, set] = useState(initial);
  const fingers = useRef(new Map<number, Point>());
  const origin = useRef<Point | null>(null);
  const title = screens[index].title;

  const limit = useCallback((value: typeof view) => {
    const { scale, x, y } = value,
      img = image.current,
      box = frame.current;
    if (!img || !box || scale <= 1) return initial;
    const maxX = Math.max(0, (scale * img.offsetWidth - box.clientWidth) / 2);
    const maxY = Math.max(0, (scale * img.offsetHeight - box.clientHeight) / 2);
    return { scale, x: Math.max(-maxX, Math.min(x, maxX)), y: Math.max(-maxY, Math.min(y, maxY)) };
  }, []);
  function zoom(by: number, anchor?: Point, shift?: Point) {
    set((v) => {
      const scale = Math.max(1, Math.min(8, v.scale * by));
      const rect = frame.current?.getBoundingClientRect();
      const x = anchor && rect ? anchor.x - rect.left - rect.width / 2 : 0;
      const y = anchor && rect ? anchor.y - rect.top - rect.height / 2 : 0;
      return limit({
        scale,
        x: x + (shift?.x ?? 0) + ((v.x - x) * scale) / v.scale,
        y: y + (shift?.y ?? 0) + ((v.y - y) * scale) / v.scale,
      });
    });
  }
  useEffect(() => {
    const d = modal.current!;
    d.showModal();
    const reset = () => {
      fingers.current.clear();
      origin.current = null;
      set(limit);
    };
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(reset) : null;
    ro?.observe(frame.current!);
    window.addEventListener("resize", reset);
    return () => {
      ro?.disconnect();
      d.close();
      window.removeEventListener("resize", reset);
    };
  }, [limit]);
  useEffect(() => {
    fail(false);
    set(initial);
    fingers.current.clear();
    origin.current = null;
  }, [index]);
  function down(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    const point = { x: e.clientX, y: e.clientY };
    fingers.current.set(e.pointerId, point);
    origin.current = fingers.current.size === 1 && view.scale === 1 ? point : null;
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const all = fingers.current;
    const old = all.get(e.pointerId);
    if (!old) return;
    const before = [...all.values()];
    all.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (all.size === 2) {
      const pair = [...all.values()];
      zoom(
        distance(pair) / Math.max(distance(before), 1),
        {
          x: (before[0].x + before[1].x) / 2,
          y: (before[0].y + before[1].y) / 2,
        },
        {
          x: (e.clientX - old.x) / 2,
          y: (e.clientY - old.y) / 2,
        },
      );
    } else if (all.size === 1 && view.scale > 1) {
      set((v) => limit({ ...v, x: v.x + e.clientX - old.x, y: v.y + e.clientY - old.y }));
    }
  }
  function release(e: PointerEvent<HTMLDivElement>) {
    fingers.current.delete(e.pointerId);
    const a = origin.current;
    if (
      a &&
      e.type === "pointerup" &&
      Math.abs(e.clientX - a.x) > Math.max(38, Math.abs(e.clientY - a.y))
    )
      step(e.clientX < a.x ? 1 : -1);
    origin.current = null;
  }
  return (
    <dialog
      className="fa-view"
      aria-label={title}
      ref={modal}
      dir="ltr"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
        if (e.key === "+" || e.key === "=") zoom(1.5);
        if (e.key === "-") zoom(1 / 1.5);
      }}
    >
      <header>
        <button onClick={close} aria-label={ar ? "إغلاق" : "Close"}>
          <X />
        </button>
        <button className="signed-home" onClick={home} aria-label={ar ? "البداية" : "Home"}>
          <Identity />
        </button>
        <div>
          <button onClick={() => zoom(1 / 1.5)} aria-label={ar ? "تصغير" : "Zoom out"}>
            <Minus />
          </button>
          <button onClick={() => set(initial)} aria-label={ar ? "عرض كامل" : "Fit image"}>
            <Maximize2 size={19} />
            {Math.round(view.scale * 100)}%
          </button>
          <button onClick={() => zoom(1.5)} aria-label={ar ? "تكبير" : "Zoom in"}>
            <Plus />
          </button>
        </div>
      </header>
      <div
        className="fa-image"
        ref={frame}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onDoubleClick={(e) => zoom(view.scale > 1 ? 0.1 : 2.4, { x: e.clientX, y: e.clientY })}
        onWheel={(e) => {
          const unit = e.deltaMode;
          const delta =
            e.deltaY * (unit === 1 ? 16 : unit === 2 ? e.currentTarget.clientHeight : 1);
          zoom(Math.exp(-delta * 0.002), { x: e.clientX, y: e.clientY });
        }}
      >
        <img
          ref={image}
          key={index + "-" + attempt}
          hidden={failed}
          onError={() => fail(true)}
          draggable={false}
          src={screens[index].image}
          alt={title}
          style={{
            transform: "translate(" + view.x + "px," + view.y + "px) scale(" + view.scale + ")",
          }}
        />
        {failed && (
          <button
            className="image-retry"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => {
              fail(false);
              retry((n) => n + 1);
            }}
          >
            {ar ? "إعادة تحميل الصورة" : "Retry image"}
          </button>
        )}
      </div>
      <footer>
        <button aria-label={ar ? "السابقة" : "Previous"} onClick={() => step(-1)}>
          <ArrowLeft />
        </button>
        <span aria-live="polite">
          {index + 1} / {screens.length}
          {" · "}
          <bdi>{title}</bdi>
          <a
            className="viewer-contact"
            target="_blank"
            rel="noreferrer"
            href={getWhatsappHref(language, contact)}
          >
            {ar ? "ناقش مشروعك معي" : "Discuss your project"}
          </a>
        </span>
        <button aria-label={ar ? "التالية" : "Next"} onClick={() => step(1)}>
          <ArrowRight />
        </button>
      </footer>
    </dialog>
  );
}
