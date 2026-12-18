import { useEffect, useRef, type PointerEvent, type MouseEvent } from "react";

type Drag = {
  id: number;
  x: number;
  y: number;
  last: number;
  time: number;
  speed: number;
  el: HTMLElement;
  vertical?: boolean;
  distance: number;
};

// Compositor feedback only while dragging. Commit at most one adjacent item on release.
export function useSwipe(step: (d: number) => void, scope: string, vertical = false) {
  const drag = useRef<Drag | null>(null);
  const moved = useRef(false);
  function clear() {
    const a = drag.current;
    if (!a) return;
    drag.current = null;
    a.el.removeAttribute("data-dragging");
    a.el.style.removeProperty("--pull");
    if (a.el.hasPointerCapture(a.id)) a.el.releasePointerCapture(a.id);
  }
  useEffect(() => {
    moved.current = false;
    window.addEventListener("blur", clear);
    window.addEventListener("resize", clear);
    return () => {
      clear();
      window.removeEventListener("blur", clear);
      window.removeEventListener("resize", clear);
    };
  }, [scope]);
  function start(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary) {
      clear();
      return;
    }
    if (e.button !== 0) return;
    clear();
    moved.current = false;
    if (
      (e.target as Element).closest(
        ".quick-list,.rail,.stops,.controls,.frames,.to-hall,.enter-project",
      )
    )
      return;
    drag.current = {
      el: e.currentTarget,
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      last: 0,
      time: e.timeStamp,
      speed: 0,
      distance: Math.max(135, Math.min(e.currentTarget.clientWidth * 0.57, 530)),
    };
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const a = drag.current;
    if (!a || a.id !== e.pointerId) return;
    if (e.pointerType === "mouse" && !(e.buttons & 1)) {
      clear();
      return;
    }
    const dx = e.clientX - a.x,
      dy = e.clientY - a.y;
    if (a.vertical === undefined) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
      a.vertical = Math.abs(dy) > Math.abs(dx);
      if (a.vertical && !vertical) {
        clear();
        return;
      }
      moved.current = true;
      a.el.setPointerCapture(a.id);
      a.el.dataset.dragging = "";
    }
    const d = a.vertical ? dy : dx;
    a.speed = (d - a.last) / Math.max(6, e.timeStamp - a.time);
    a.time = e.timeStamp;
    a.last = d;
    a.el.style.setProperty("--pull", String(Math.max(-1, Math.min(1, d / a.distance))));
  }
  function end(e: PointerEvent<HTMLDivElement>) {
    const a = drag.current;
    if (!a || a.id !== e.pointerId) return;
    const d = a.vertical ? e.clientY - a.y : e.clientX - a.x;
    const projected =
      d + (e.timeStamp - a.time < 76 ? Math.max(-50, Math.min(50, a.speed * 68)) : 0);
    clear();
    if (moved.current && Math.abs(d) > 12 && Math.abs(projected) > Math.min(58, a.distance * 0.27))
      step(-Math.sign(projected));
  }
  return {
    onPointerDown: start,
    onPointerMove: move,
    onPointerUp: end,
    onPointerCancel: clear,
    onLostPointerCapture: (e: PointerEvent<HTMLDivElement>) => {
      if (e.target === e.currentTarget) clear();
    },
    onClickCapture: (e: MouseEvent<HTMLDivElement>) => {
      if (moved.current && e.detail) {
        e.stopPropagation();
        e.preventDefault();
        moved.current = false;
      }
    },
    onDragStart: (e: React.DragEvent<HTMLDivElement>) => e.preventDefault(),
  };
}
