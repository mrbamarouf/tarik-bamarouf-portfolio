import { useState } from "react";
import {
  ArrowRight,
  Check,
  Layers,
  Network,
  House,
  Users,
  Target,
  MapPin,
  Send,
} from "lucide-react";
import network from "@/assets/projects/mohammed-bawazir-trading/04-saudi-distribution-network-960.webp";
import spring from "@/assets/projects/jorof/01-hero-960.webp";
import vision from "@/assets/projects/first-advance/01-hero-homepage-960.webp";
import solutions from "@/assets/projects/bama-smart-solution/02-solutions-networks-960.webp";
import home from "@/assets/projects/bama-smart-solution/03-smart-home-960.webp";
import devices from "@/assets/projects/bama-smart-solution/04-connected-devices-960.webp";
import legal from "@/assets/projects/sultan-maarouf-law-office/03-legal-services-960.webp";
import "./process.css";

export function ProcessScene({ step, ar }: { step: number; ar: boolean }) {
  const [view, show] = useState(0);
  const dir = ar ? "rtl" : "ltr";
  if (step === 0)
    return (
      <div className="strategy">
        <svg
          viewBox="0 0 600 390"
          preserveAspectRatio="none"
          fill="none"
          stroke="currentColor"
          aria-hidden="true"
        >
          <ellipse cx="300" cy="195" rx="255" ry="145" strokeDasharray="2 5" />
          <ellipse cx="300" cy="195" rx="165" ry="165" opacity=".36" />
          <path d="M56 68 H220 L300 198 L400 76 H554 M300 198 V334 H515" />
          <circle cx="300" cy="198" r="8" />
        </svg>
        <img src={network} alt="MBT" />
        {(
          [
            [ar ? "الجمهور" : "Audience", ar ? "أصحاب العلامات" : "Brand owners", Users],
            [ar ? "الهدف" : "Goal", ar ? "الوصول للسوق" : "Market access", Target],
            [
              ar ? "الاتجاه" : "Strategy",
              ar ? "إبراز شبكة التوزيع" : "Show distribution reach",
              MapPin,
            ],
          ] as const
        ).map(([label, text, Icon], idx) => (
          <div key={idx} dir={dir}>
            <Icon size={20} />
            <span>
              {label}
              <b>{text}</b>
            </span>
          </div>
        ))}
      </div>
    );
  if (step === 1)
    return (
      <div className="voice">
        <img src={spring} alt="Jorof" />
        <div dir={dir}>
          <small>{ar ? "رسالة العلامة" : "Brand message"}</small>
          <strong>{ar ? "نقاء يبدأ من المصدر" : "Purity starts at the source"}</strong>
          <span>{ar ? "من المصدر إلى المنتج" : "From source to product"}</span>
          <span>
            {ar ? "قصة العلامة" : "Our story"}
            <ArrowRight />
          </span>
        </div>
      </div>
    );
  if (step === 2)
    return (
      <div className="flow" dir={dir}>
        {(ar
          ? ["الخدمات", "التفاصيل", "طلب استشارة"]
          : ["Services", "Details", "Consultation"]
        ).map((label, k) => (
          <button key={k} aria-pressed={k === view} onClick={() => show(k)}>
            <span className="diagram" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
              {k === 2 && <Send />}
            </span>
            {label}
          </button>
        ))}
        <div className="flow-result" aria-live="polite">
          {view === 0 ? (
            <img src={legal} alt="Sultan Maarouf Law Office" />
          ) : view === 1 ? (
            <div>
              <b>{ar ? "العقود" : "Contracts"}</b>
              <i />
              <i />
              <i />
            </div>
          ) : (
            <div>
              <b>{ar ? "موضوع الاستشارة" : "Enquiry"}</b>
              <i />
              <i />
              <Send />
            </div>
          )}
        </div>
      </div>
    );
  if (step === 3)
    return (
      <div className="art-direction">
        <div className="type-sample">
          <span lang="ar" dir="rtl">
            أ ب
          </span>{" "}
          Aa
          <p>FIRST ADVANCE</p>
          <i />
          <i />
          <i />
          <i />
        </div>
        <img src={vision} alt="First Advance" />
        <span className="token" dir="rtl">
          {ar ? "خدماتنا" : "Services"} <Layers />
        </span>
      </div>
    );
  const names = ar ? ["الشبكات", "المنزل الذكي", "الأجهزة"] : ["Networks", "Smart home", "Devices"];
  const Icon = [Network, House, Layers][view];
  return (
    <div className="shipment">
      <div className="live-screen">
        <img key={view} src={[solutions, home, devices][view]} alt={"BAMA · " + names[view]} />
      </div>
      <div className="live-phone" dir={dir}>
        <span>BAMA</span>
        <Icon />
        <strong>{names[view]}</strong>
        {names.map((v, i) => (
          <i key={i} data-active={i === view} />
        ))}
      </div>
      <div className="demo" dir={dir}>
        {names.map((v, i) => (
          <button key={i} aria-pressed={i === view} onClick={() => show(i)}>
            {i === view && <Check size={15} />}
            {v}
          </button>
        ))}
      </div>
    </div>
  );
}
