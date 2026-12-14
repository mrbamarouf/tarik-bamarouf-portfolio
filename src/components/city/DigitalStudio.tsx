import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  MousePointer2,
  Check,
  Minus,
  Plus,
  ShoppingBag,
} from "lucide-react";
import { siteCopy, useLanguage } from "@/lib/language";
import order from "@/assets/projects/tarta-de-amor/02-order-experience-960.webp";
import chocolate from "@/assets/projects/tarta-de-amor/03-chocolate-sauce-960.webp";
import opal from "@/assets/projects/opal-stones/01-homepage-hero-960.webp";
import stone from "@/assets/projects/opal-stones/08-emerald-necklace-960.webp";
import opalStory from "@/assets/projects/opal-stones/05-craft-details-960.webp";
import sip from "@/assets/projects/sip/01-hero-960.webp";
import lineup from "@/assets/projects/sip/02-product-lineup-960.webp";
import website from "@/assets/projects/circle-section/01-hero-960.webp";
import "./digital.css";
import { ProcessScene } from "./ProcessScene";
import { entrances, localized } from "./collection";
const examples = [
  "mohammed-bawazir-trading",
  "jorof",
  "sultan-maarouf-law-office",
  "first-advance",
  "bama-smart-solution",
];
const serviceExamples = ["opal-stones", "tarta-de-amor", "circle-section", "sip"];

type Props = {
  kind: "services" | "process";
  descriptions: string[];
  enter: (slug: string) => void;
};

function Wireframe() {
  return (
    <div className="wire">
      <div />
      <div />
      <div />
      <div />
      <div />
      <div />
    </div>
  );
}

function ServiceScene({ step, ar }: { step: number; ar: boolean }) {
  const [focus, setFocus] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [flavor, setFlavor] = useState(0);
  const [range, setRange] = useState(false);
  if (step === 0)
    return (
      <div className="lookbook" data-focus={focus}>
        {[opal, stone, opalStory].map((src, i) => (
          <button
            key={src}
            data-layer={(i - focus + 3) % 3}
            aria-pressed={focus === i}
            aria-label={(ar ? ["الرئيسية", "القطعة", "الحرفة"] : ["Homepage", "Piece", "Craft"])[i]}
            onClick={() => setFocus(focus === i ? (i + 1) % 3 : i)}
          >
            <img src={src} alt="" />
          </button>
        ))}
      </div>
    );
  if (step === 1)
    return (
      <div className="prototype">
        <Wireframe />
        <div className="prototype-screen">
          <img key={flavor} src={flavor ? order : chocolate} alt="" />
        </div>
        <div className="prototype-palette" dir={ar ? "rtl" : "ltr"}>
          <b>{ar ? "اختر النكهة" : "Choose a flavour"}</b>
          {[ar ? "شوكولاتة" : "Chocolate", ar ? "توت" : "Raspberry"].map((v, i) => (
            <button key={i} aria-pressed={i === flavor} onClick={() => setFlavor(i)}>
              <i />
              {v}
              {flavor === i && <Check />}
            </button>
          ))}
        </div>
        <MousePointer2 className="pointer" aria-hidden="true" />
      </div>
    );
  if (step === 2)
    return (
      <div className="devices" data-focus={focus}>
        {["desktop", "tablet", "handset"].map((device, i) => (
          <button
            className={device}
            key={device}
            onClick={() => setFocus(i)}
            aria-pressed={focus === i}
            aria-label={ar ? ["الكمبيوتر", "الجهاز اللوحي", "الجوال"][i] : device}
          >
            <div className="responsive-page">
              <img src={website} alt="" />
              <div>
                <i />
                <i />
                <i />
              </div>
              <strong>
                Welcome
                <br />
                to the <em>Circle.</em>
              </strong>
              <span className="product">
                <img src={website} alt="" />
              </span>
            </div>
          </button>
        ))}
      </div>
    );
  return (
    <div className="development">
      <pre aria-hidden="true">
        <span>Product.tsx</span>
        {"\n\n"}
        <i>const</i> [qty, setQty] = <em>useState</em>(1){"\n"}
        <b>// qty = {quantity}</b>
        {"\n"}
        <i>return</i> ({"\n"}
        {"  "}&lt;<b>button</b> <em>onClick</em>={"{"}() =&gt;{"\n"}
        {"     "}setQty(qty + 1){"}"}&gt;{"\n"}
        {"     "}+{"\n"}
        {"  "}&lt;/<b>button</b>&gt;{"\n"})
      </pre>
      <div className="compiled">
        <img key={String(range)} src={range ? lineup : sip} alt="SIP" />
        <div>
          <button
            aria-label={ar ? "عرض المنتجات" : "Show products"}
            aria-pressed={range}
            onClick={() => setRange(!range)}
          >
            <ShoppingBag />
          </button>
          <button
            disabled={quantity === 1}
            aria-label={ar ? "إنقاص الكمية" : "Decrease quantity"}
            onClick={() => setQuantity((q) => q - 1)}
          >
            <Minus />
          </button>
          <output key={quantity}>{quantity}</output>
          <button
            disabled={quantity === 99}
            aria-label={ar ? "زيادة الكمية" : "Increase quantity"}
            onClick={() => setQuantity((q) => q + 1)}
          >
            <Plus />
          </button>
        </div>
      </div>
    </div>
  );
}

export function DigitalStudio({ kind, descriptions, enter }: Props) {
  const { language, isArabic: ar } = useLanguage();
  const [step, setStep] = useState(0);
  const start = useRef<number | null>(null);
  const moved = useRef(false);
  const process = kind === "process";
  const example = entrances.find(
    (item) => item.slug === (process ? examples : serviceExamples)[step],
  );
  const labels = process ? siteCopy[language].steps : siteCopy[language].services;
  const number = (i: number) => String(i + 1).padStart(2, "0");
  const select = (i: number) => setStep((i + labels.length) % labels.length);
  return (
    <div
      className="digital"
      data-step={step}
      onKeyDown={(event) => {
        if (
          event.altKey ||
          event.metaKey ||
          event.ctrlKey ||
          !["ArrowRight", "ArrowLeft"].includes(event.key)
        )
          return;
        event.preventDefault();
        const index =
          (step + (ar ? -1 : 1) * (event.key === "ArrowRight" ? 1 : -1) + labels.length) %
          labels.length;
        select(index);
        event.currentTarget
          .querySelectorAll<HTMLButtonElement>(".studio-selector button")
          [index].focus({ preventScroll: true });
      }}
    >
      <div className="stage-controls">
        <nav
          className="studio-selector"
          aria-label={
            ar ? (process ? "مراحل العمل" : "الخدمات") : process ? "Process stages" : "Services"
          }
        >
          {labels.map(({ t }, i) => (
            <button key={i} aria-label={t} aria-pressed={i === step} onClick={() => select(i)}>
              <span dir="ltr">{number(i)}</span>
              <b>{t}</b>
            </button>
          ))}
        </nav>
      </div>
      <div
        className="digital-scene"
        dir="ltr"
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse" || e.buttons !== 0) return;
          const el = e.currentTarget,
            r = el.getBoundingClientRect();
          el.style.setProperty("--tilt-x", (0.5 - (e.clientY - r.top) / r.height) * 6 + "deg");
          el.style.setProperty("--tilt-y", ((e.clientX - r.left) / r.width - 0.5) * 9 + "deg");
        }}
        onPointerLeave={(e) => {
          e.currentTarget.style.removeProperty("--tilt-x");
          e.currentTarget.style.removeProperty("--tilt-y");
        }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          moved.current = false;
          start.current = e.clientX;
          if (!(e.target as HTMLElement).closest("button"))
            e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerCancel={() => {
          start.current = null;
        }}
        onPointerUp={(e) => {
          const x = start.current;
          start.current = null;
          if (x !== null && Math.abs(x - e.clientX) > 42) {
            moved.current = true;
            select(step + (ar ? -1 : 1) * Math.sign(x - e.clientX));
          }
        }}
        onClickCapture={(e) => {
          if (moved.current && e.detail) {
            e.preventDefault();
            e.stopPropagation();
            moved.current = false;
          }
        }}
      >
        <svg
          className="light-table"
          viewBox="0 0 840 470"
          preserveAspectRatio="none"
          fill="none"
          stroke="currentColor"
          aria-hidden="true"
          key={kind + step}
        >
          {Array.from({ length: 19 }, (_, i) => (
            <path
              key={i}
              d={
                "M-80 " +
                (300 + i * 10) +
                " C 230 " +
                (220 - i * 12) +
                ", 610 " +
                (525 - i * 17) +
                ", 940 " +
                (132 + i * 7)
              }
              strokeWidth={i % 6 === 0 ? 1.5 : 0.6}
            />
          ))}
        </svg>
        {process ? (
          <ProcessScene key={step} step={step} ar={ar} />
        ) : (
          <ServiceScene key={step} step={step} ar={ar} />
        )}
      </div>
      <div className="digital-story">
        <div key={step} aria-live="polite" aria-atomic="true">
          <h3>{labels[step].t}</h3>
          <p>{descriptions[step]}</p>
        </div>
        <div className="advance">
          <button onClick={() => select(step - 1)} aria-label={ar ? "السابق" : "Previous"}>
            {ar ? <ArrowRight /> : <ArrowLeft />}
          </button>
          <span dir="ltr">
            {number(step)} / {number(labels.length - 1)}
          </span>
          <button onClick={() => select(step + 1)} aria-label={ar ? "التالي" : "Next"}>
            {ar ? <ArrowLeft /> : <ArrowRight />}
          </button>
        </div>
        {example && (
          <button className="show-study" onClick={() => enter(example.slug)}>
            <bdi>{localized(example, language).name}</bdi> <ArrowUpRight />
          </button>
        )}
      </div>
    </div>
  );
}
