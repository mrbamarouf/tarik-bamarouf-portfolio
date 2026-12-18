import { useId, useLayoutEffect, useRef } from "react";
import signature from "@/assets/signature.webp";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { InstagramIcon } from "@/components/icons/SocialIcons";
import { getWhatsappHref, INSTAGRAM_URL } from "@/lib/contact";
import { formatLocalizedNumber } from "@/lib/language";
import { Identity } from "./Identity";
import { tenants } from "./route";

// In the signature's own 1008 × 433 coordinate system. These strokes reveal
// ink from the original alpha channel, so the mark stays identical at every size.
const strokes = [
  ["M49 174 Q287 77 560 43", 0, 220],
  ["M302 79 Q256 148 154 395", 155, 175],
  [
    "M247 255 Q240 241 267 234 L248 254 L264 242 L266 254 L294 231 L294 258 L318 231 L315 257 L337 245 M325 214 V223 M327 259 L377 174 L344 239 L366 229 L342 248 L378 246",
    290,
    245,
  ],
  ["M530 112 L429 311", 475, 125],
  [
    "M439 136 C568 63 698 72 659 122 Q622 168 475 202 C599 180 656 262 518 305 C409 363 310 351 408 323 Q584 271 796 276",
    575,
    400,
  ],
  [
    "M615 254 Q608 241 635 234 L616 254 L634 242 L635 256 L665 230 L651 254 L676 229 L669 255 L692 231 L686 257 Q719 228 727 239 L718 254 L752 231 L750 255 L772 233 Q790 243 768 255 L771 235 L782 248 L797 236 L790 255 L811 232 L807 255 L835 239",
    945,
    275,
  ],
  ["M825 246 L862 182 L773 337 L811 280 Q828 256 858 245 L842 252 H930", 1180, 165],
  ["M938 254 H953", 1350, 70],
] as const;

type IntroProps = { ar: boolean; dismiss: () => void; signed: () => void };
export function Overture({ ar, dismiss, signed }: IntroProps) {
  const maskId = "ink" + useId().replace(/\W/g, "");
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const curtain = root.current!;
    const paper = curtain.querySelector("svg")!;
    const target = curtain.parentElement!.querySelector<HTMLElement>(".mast .identity")!;
    let frame = 0;
    let closeLimit = 0;
    let revealing = false;
    // Match the real header, including safe-area insets and foldable layouts.
    function dock() {
      if (revealing) return;
      revealing = true;
      cancelAnimationFrame(frame);
      const start = paper.getBoundingClientRect(),
        end = target.getBoundingClientRect();
      if (!start.width || !end.width || !paper.animate) return dismiss();
      const dx = end.left - start.left,
        dy = end.top - start.top;
      const scale = end.width / start.width;
      curtain.dataset.reveal = "";
      // A long shader compilation can delay all page timers together. Give
      // the dock its own allowance starting when it actually gets to run.
      closeLimit = window.setTimeout(dismiss, 900);
      paper.animate(
        [
          { transform: "translate(0,0) scale(1)" },
          { transform: `translate(${dx}px,${dy}px) scale(${scale})` },
        ],
        {
          duration: 480,
          easing: "cubic-bezier(.64,.01,.16,1)",
          fill: "forwards",
        },
      ).onfinish = dismiss;
    }

    // The server-rendered strokes may already be running (or finished) when
    // React hydrates. Continue their clock instead of waiting a second time.
    const offset = parseFloat(document.documentElement.style.getPropertyValue("--entry-age")) || 0;
    const stroke = paper.querySelector("path:last-child")?.getAnimations?.()[0];
    const played = typeof stroke?.currentTime === "number" ? stroke.currentTime : 0;
    const remaining = Math.max(0, 1420 - offset - played);
    const drawLimit = setTimeout(signed, remaining + 40);
    function waitForStreet() {
      const shell = curtain.parentElement;
      // The city worker can finish before the forecourt on a warm visit.
      // Only the foreground scene may release the signature.
      const ready = shell?.querySelector(shell.dataset.house === "true"
        ? '.house-viewport canvas[data-fitted="true"], .house-fallback'
        : '.viewport canvas[data-fitted="true"], .accessible-city');
      if (!ready) {
        if (!curtain.hasAttribute("data-waiting")) curtain.dataset.waiting = "";
        frame = requestAnimationFrame(waitForStreet);
        return;
      }
      // Let compositing settle the fitted WebGL buffer and the initial
      // precipitation layer before the signature exposes the city.
      frame = requestAnimationFrame(() => { frame = requestAnimationFrame(dock); });
    }
    const wait = setTimeout(waitForStreet, remaining + 35);
    // The interactive mast and navigation are usable before the GPU is ready.
    // Never hold the signature for the renderer's full network timeout.
    const safety = setTimeout(() => {
      if (revealing) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(dock);
    }, remaining + 1250);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    motion.addEventListener("change", dismiss);
    return () => {
      clearTimeout(drawLimit);
      clearTimeout(wait);
      clearTimeout(safety);
      clearTimeout(closeLimit);
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", dismiss);
      paper.getAnimations().forEach((animation) => {
        animation.onfinish = null;
        animation.cancel();
      });
    };
  }, [dismiss, signed]);
  return (
    <div className="overture" ref={root}>
      <svg viewBox="0 0 1008 433" aria-hidden="true" focusable="false">
        <defs>
          <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="1008" height="433">
            <g
              fill="none"
              stroke="white"
              strokeWidth="30"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {strokes.map(([d, delay, duration], index) => (
                <path
                  key={delay}
                  d={d}
                  pathLength="1"
                  onAnimationEnd={index === strokes.length - 1 ? signed : undefined}
                  style={{
                    animationDelay: `calc(${delay}ms - var(--entry-age, 0ms))`,
                    animationDuration: duration + "ms",
                  }}
                />
              ))}
            </g>
          </mask>
        </defs>
        <image href={signature} mask={`url(#${maskId})`} width="1008" height="433" />
      </svg>
      <button onClick={dismiss}>{ar ? "تخطي" : "Skip"}</button>
    </div>
  );
}

export function SignatureEnd({ ar }: { ar: boolean }) {
  const count = tenants.length;
  return (
    <footer className="walk-finale" dir={ar ? "rtl" : "ltr"}>
      <Identity />
      <p>{ar ? "لعلامتك عالمها الخاص" : "Your brand deserves its own world."}</p>
      <small>
        {ar
          ? formatLocalizedNumber(count, "ar") + " عمل"
          : count + (count === 1 ? " project" : " projects")}
      </small>
      <div className="finale-contacts">
        <a
          className="finale-whatsapp"
          href={getWhatsappHref(ar ? "ar" : "en")}
          target="_blank"
          rel="noopener noreferrer"
        >
          <WhatsAppIcon width={25} height={25} />
          {ar ? "تواصل عبر واتساب" : "Chat on WhatsApp"}
        </a>
        <a
          className="finale-instagram"
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          <InstagramIcon width={24} height={24} />
          {ar ? "تابعني على إنستغرام" : "Follow on Instagram"}
        </a>
      </div>
    </footer>
  );
}
