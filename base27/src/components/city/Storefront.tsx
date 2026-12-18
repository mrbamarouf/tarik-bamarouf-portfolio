import { useRef, type PointerEvent } from "react";

// A drag that started on a projected doorway must never become a selection.
export function useStorefrontPointer() {
  const pointer = useRef({ x: 0, y: 0, s: 0, cancel: false });
  return {
    pointer,
    handlers: {
      onPointerDownCapture(e: PointerEvent<HTMLElement>) {
        pointer.current = {
          x: e.clientX,
          y: e.clientY,
          s: e.currentTarget.scrollTop,
          cancel: !e.isPrimary,
        };
      },
      onPointerMoveCapture(e: PointerEvent<HTMLElement>) {
        const a = pointer.current;
        if (Math.hypot(e.clientX - a.x, e.clientY - a.y) > 9) a.cancel = true;
      },
      onPointerCancelCapture() {
        pointer.current.cancel = true;
      },
    },
    dragged(detail: number, top: number) {
      const a = pointer.current;
      return detail > 0 && (a.cancel || Math.abs(top - a.s) > 5);
    },
  };
}

export function StorefrontHint({ ar, label }: { ar: boolean; label?: string }) {
  return (
    <div className="storefront-hint" dir={ar ? "rtl" : "ltr"}>
      {label ??
        (ar ? "اضغط على واجهة المتجر لاستكشاف عالمه" : "Select a storefront to explore its world")}
    </div>
  );
}
