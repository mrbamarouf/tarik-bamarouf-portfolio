import { useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useLanguage } from "@/lib/language";
import seaAM from "@/assets/intro/water-day.webp";
import seaPM from "@/assets/intro/water-night.webp";
import woodAM from "@/assets/intro/wood-day.webp";
import woodPM from "@/assets/intro/wood-night.webp";
import { isNight } from "./sun";
import { Identity } from "./Identity";
import "./overture.css";

export function Overture({ finish }: { finish: () => void }) {
  const { history } = useRouter();
  const { isArabic } = useLanguage();
  const [night, setNight] = useState<boolean>();
  useEffect(() => {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setNight(isNight(new Date()));
  }, []);
  return (
    <div
      className="overture"
      data-night={night}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) finish();
      }}
    >
      {night !== undefined && (
        <>
          <div className="wake">
            <img src={night ? seaPM : seaAM} fetchPriority="high" alt="" />
          </div>
          <div className="rowshan">
            <img src={night ? woodPM : woodAM} alt="" />
          </div>
          <button
            type="button"
            aria-label={isArabic ? "البداية" : "Home"}
            className="ink-reveal"
            onClick={() => {
              history.replace("/");
              history.flush();
              finish();
            }}
          >
            <Identity />
          </button>
        </>
      )}
      <button type="button" dir={isArabic ? "rtl" : "ltr"} onClick={finish}>
        {isArabic ? "تخطي" : "Skip"} <ChevronRight />
      </button>
    </div>
  );
}
