import { useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useLanguage } from "@/lib/language";
import { initialMode, nightFor } from "./sun";
import signature from "@/assets/signature.webp";
import "./overture.css";

export function Overture({ finish }: { finish: () => void }) {
  const { history } = useRouter();
  const { isArabic } = useLanguage();
  const [night, setNight] = useState<boolean>();
  const image = useRef<HTMLImageElement>(null);
  useLayoutEffect(() => {
    setNight(nightFor(initialMode()));
    const asset = image.current!;
    if (asset.complete && !asset.naturalWidth) finish();
  }, [finish]);

  return (
    <div
      className="overture"
      data-night={night}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) finish();
      }}
    >
      <button
        type="button"
        className="ink-reveal"
        aria-label={isArabic ? "البداية" : "Home"}
        onClick={() => {
          history.replace("/");
          history.flush();
          finish();
        }}
      >
        <img
          ref={image}
          className="identity"
          fetchPriority="high"
          src={signature}
          width="1008"
          height="433"
          alt="Tarik Bamarouf"
          onError={finish}
        />
        <span aria-hidden="true" style={{ maskImage: "url(" + signature + ")" }} />
      </button>
      <button type="button" dir={isArabic ? "rtl" : "ltr"} onClick={finish}>
        {isArabic ? "تخطي" : "Skip"} <ChevronRight />
      </button>
    </div>
  );
}
