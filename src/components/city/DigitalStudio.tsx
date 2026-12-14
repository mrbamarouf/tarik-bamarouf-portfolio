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
import cake from "@/assets/projects/tarta-de-amor/01-hero-960.webp";
import order from "@/assets/projects/tarta-de-amor/02-order-experience-960.webp";
import chocolate from "@/assets/projects/tarta-de-amor/03-chocolate-sauce-960.webp";
import gift from "@/assets/projects/tarta-de-amor/04-packaging-presentation-960.webp";
import opal from "@/assets/projects/opal-stones/01-homepage-hero-960.webp";
import stone from "@/assets/projects/opal-stones/08-emerald-necklace-960.webp";
import opalStory from "@/assets/projects/opal-stones/05-craft-details-960.webp";
import sip from "@/assets/projects/sip/01-hero-960.webp";
import lineup from "@/assets/projects/sip/02-product-lineup-960.webp";
import website from "@/assets/projects/circle-section/01-hero-960.webp";
import "./digital.css";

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
  const [quantity, setQuantity] = useState(1);
  const [flavor, setFlavor] = useState(0);
  const [range, setRange] = useState(false);
  if (step === 0)
    return (
      <div className="lookbook" aria-hidden="true">
        <img src={opalStory} alt="" />
        <img src={stone} alt="" />
        <img src={opal} alt="" />
      </div>
    );
  if (step === 1)
    return (
      <div className="prototype">
        <Wireframe />
        <div className="prototype-screen">
          <img src={flavor ? order : chocolate} alt="" />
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
      <div className="devices" aria-hidden="true">
        {["desktop", "tablet", "handset"].map((device) => (
          <div className={device} key={device}>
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
          </div>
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
        <img src={range ? lineup : sip} alt="SIP" />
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
          <output>{quantity}</output>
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

function ProcessScene({ step, ar }: { step: number; ar: boolean }) {
  const [image, setImage] = useState(0);
  return (
    <div className="cake-study" data-phase={step}>
      <div className="surface">
        <div className="concept" aria-hidden="true">
          <svg viewBox="0 0 200 100" fill="none" stroke="currentColor" strokeWidth=".3">
            <ellipse cx="100" cy="50" rx="86" ry="33" transform="rotate(-14 100 50)" />
            <ellipse
              cx="100"
              cy="50"
              rx="83"
              ry="30"
              transform="rotate(13 100 50)"
              strokeDasharray="1.4 1.8"
            />
            <path d="M13 31 H35 L51 47 M187 68 H165 L151 54" />
            <circle cx="51" cy="47" r="1.1" fill="currentColor" />
            <circle cx="151" cy="54" r="1.1" fill="currentColor" />
          </svg>
          <span>{ar ? "المنتج" : "Product"}</span>
          <span>{ar ? "الحجز" : "Reservation"}</span>
        </div>
        <div className="product-focus">
          <img src={cake} alt="" />
        </div>
        <div className="story">
          <b>
            Madrid
            <br />
            Cheesecake
          </b>
          <i />
          <i />
          <i />
        </div>
        <div className="route-sketch">
          <Wireframe />
          <div dir={ar ? "rtl" : "ltr"}>
            {(ar ? ["المنتج", "الطلب", "التغليف"] : ["Product", "Order", "Packaging"]).map((v) => (
              <span key={v}>{v}</span>
            ))}
          </div>
        </div>
        <div className="final-site">
          <img src={step === 4 ? [cake, order, gift][image] : cake} alt="Tarta De Amor" />
        </div>
        <div className="swatches">
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>
      {step === 4 && (
        <div className="demo" dir={ar ? "rtl" : "ltr"}>
          {(ar ? ["المنتج", "الطلب", "التغليف"] : ["Product", "Order", "Packaging"]).map((v, i) => (
            <button key={i} aria-pressed={image === i} onClick={() => setImage(i)}>
              {v}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function DigitalStudio({ kind, descriptions, enter }: Props) {
  const { language, isArabic: ar } = useLanguage();
  const [step, setStep] = useState(0);
  const start = useRef<number | null>(null);
  const process = kind === "process";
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
          if (x !== null && Math.abs(x - e.clientX) > 42)
            select(step + (ar ? -1 : 1) * Math.sign(x - e.clientX));
        }}
      >
        {process ? (
          <ProcessScene step={step} ar={ar} />
        ) : (
          <ServiceScene key={step} step={step} ar={ar} />
        )}
      </div>
      <div className="digital-story">
        <div aria-live="polite" aria-atomic="true">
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
        {process && step === 4 && (
          <button className="show-study" onClick={() => enter("tarta-de-amor")}>
            {ar ? "زيارة المشروع" : "View project"} <ArrowUpRight />
          </button>
        )}
      </div>
    </div>
  );
}
