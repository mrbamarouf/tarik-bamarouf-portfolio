import {
  createContext,
  isValidElement,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Language = "en" | "ar";

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  toggleLanguage: () => void;
  isArabic: boolean;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

const LANGUAGE_STORAGE_KEY = "tarik-bamarouf-language";
const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"] as const;
const ARABIC_TEXT_RE = /[\u0600-\u06FF]/;
const LATIN_RUN_RE = /([\p{Script=Latin}\d][\p{Script=Latin}\d&+.'’/-]*(?:\s+[\p{Script=Latin}\d][\p{Script=Latin}\d&+.'’/-]*)*)/gu;
const LATIN_RUN_ONLY_RE = /^[\p{Script=Latin}\d][\p{Script=Latin}\d&+.'’/-]*(?:\s+[\p{Script=Latin}\d][\p{Script=Latin}\d&+.'’/-]*)*$/u;
const SECTION_INDEXES: Record<string, string> = {
  I: "01",
  II: "02",
  III: "03",
  IV: "04",
  V: "05",
};

export function formatLocalizedNumber(
  value: number | string,
  language: Language,
  options: { minimumIntegerDigits?: number } = {},
) {
  const normalized =
    typeof value === "number"
      ? String(value).padStart(options.minimumIntegerDigits ?? 0, "0")
      : value;

  if (language !== "ar") {
    return normalized;
  }

  return normalized.replace(/\d/g, (digit) => ARABIC_DIGITS[Number(digit)]);
}

export function formatSectionIndex(index: string, language: Language) {
  if (language !== "ar") {
    return index;
  }

  return formatLocalizedNumber(SECTION_INDEXES[index] ?? index, language);
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");

  const setLanguage = (nextLanguage: Language) => {
    setLanguageState(nextLanguage);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLanguage);
      } catch {
        /* Changes remain in memory. */
      }
    }
  };

  useLayoutEffect(() => {
    const direction = language === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = language;
    document.documentElement.dir = direction;
    document.body.dataset.lang = language;
    document.body.dir = direction;
  }, [language]);

  useLayoutEffect(() => {
    try {
      const requested = new URLSearchParams(window.location.search).get("lang");
      if (requested === "ar" || requested === "en") setLanguageState(requested);
      else if (window.localStorage.getItem(LANGUAGE_STORAGE_KEY) === "ar") setLanguageState("ar");
    } catch {
      /* Storage can be disabled. */
    }
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      toggleLanguage: () => setLanguage(language === "ar" ? "en" : "ar"),
      isArabic: language === "ar",
    }),
    [language],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }
  return context;
}

function containsArabicText(node: ReactNode): boolean {
  if (typeof node === "string" || typeof node === "number") {
    return ARABIC_TEXT_RE.test(String(node));
  }

  if (Array.isArray(node)) {
    return node.some(containsArabicText);
  }

  if (isValidElement<{ children?: ReactNode }>(node)) {
    return containsArabicText(node.props.children);
  }

  return false;
}

function isolateLatinRuns(node: ReactNode): ReactNode {
  if (typeof node === "string" || typeof node === "number") {
    return String(node)
      .split(LATIN_RUN_RE)
      .map((part, index) =>
        LATIN_RUN_ONLY_RE.test(part) ? (
          <bdi className="latin-bidi-isolate" dir="ltr" key={`${part}-${index}`}>
            {part}
          </bdi>
        ) : (
          part
        ),
      );
  }

  if (Array.isArray(node)) {
    return node.map((child) => isolateLatinRuns(child));
  }

  return node;
}

export function BidiText({
  children,
  isolateLatin = false,
}: {
  children: ReactNode;
  isolateLatin?: boolean;
}) {
  const { language } = useLanguage();

  if (language !== "ar") {
    return <>{children}</>;
  }

  if (!containsArabicText(children)) {
    return isolateLatin ? (
      <bdi className="latin-bidi-isolate" dir="ltr">
        {children}
      </bdi>
    ) : (
      <>{children}</>
    );
  }

  return (
    <bdi className="arabic-bidi-isolate" dir="rtl">
      {isolateLatin ? isolateLatinRuns(children) : children}
    </bdi>
  );
}

export function EnglishLayoutSlot({
  master,
  children,
  isolateLatin = false,
}: {
  master: ReactNode;
  children: ReactNode;
  isolateLatin?: boolean;
}) {
  return (
    <span className="english-layout-slot">
      <span className="english-layout-slot__master" aria-hidden="true">
        {master}
      </span>
      <span className="english-layout-slot__local">
        <BidiText isolateLatin={isolateLatin}>{children}</BidiText>
      </span>
    </span>
  );
}

export const siteCopy = {
  en: {
    nav: {
      home: "Home",
      work: "Work",
      about: "About",
      services: "Services",
      process: "Process",
      credentials: "Credentials",
      contact: "Contact",
      menu: "Menu",
      close: "Close",
      studio: "BAMAROUF STUDIO",
      studioLabel: "Visit BAMAROUF STUDIO",
      switchTo: "عربي",
      switchLabel: "Switch language to Arabic",
    },
    common: {
      viewProject: "View Project",
      viewAllProjects: "View All Projects",
      backToWork: "Back to Work",
      scroll: "Scroll",
      notFoundTitle: "Page not found",
      notFoundBody: "The page you are looking for does not exist or has moved.",
      errorTitle: "This page did not load",
      errorBody: "Something went wrong on our end. You can try refreshing or head back home.",
      tryAgain: "Try again",
      goHome: "Go home",
    },
    home: {
      metaTitle: "Tarik Bamarouf | Independent Digital Studio",
      metaDescription:
        "Website Design, UX/UI, Responsive Experiences and Front-End Development for ambitious brands.",
      heroLabel: "Independent Digital Studio",
      heroLine1: "Digital",
      heroLine2: "Experiences",
      heroLine3: "For",
      heroEmphasis: "Ambitious",
      heroLine4: "Brands.",
      heroStatement: {
        before: "Website Design, ",
        emphasis: "UX/UI",
        after: " and Cross-Device Experiences.",
      },
      heroCapabilities:
        "Website Design · UX/UI Design · Responsive Experience · Front-End Development",
      clientsEyebrow: "SELECTED CLIENTS",
      clientsLine: "Trusted by {projectCount} ambitious brands.",
      viewWork: "View Work",
      startProject: "Start Project",
      portfolioLabel: "Portfolio 2026",
      approachHeadline: {
        line1: "Presence starts",
        line2Before: "",
        emphasis: "before",
        line2After: "design.",
        line3: "",
      },
      approachBody:
        "Before the interface, I define what the brand must make clear, what the visitor should feel, and what action should come next.",
      approachStages: [
        {
          t: "Clarify",
          d: "Offer, audience, and first impression.",
        },
        {
          t: "Strategy",
          d: "A focused direction before design begins.",
        },
        {
          t: "UX",
          d: "A visitor journey with no wasted moments.",
        },
        {
          t: "Design",
          d: "A visual language that feels unmistakably yours.",
        },
        {
          t: "Build",
          d: "A front-end experience shaped with care.",
        },
      ],
      selectedWork: "Selected Work",
      selectedTitle: "Selected Projects",
      selectedPortfolioLabel: "PORTFOLIO 2026",
      selectedProjectsLabel: "SELECTED PROJECTS",
      aboutLabel: "About",
      aboutTitle: "Websites.\nUX/UI.\nDevelopment.",
      aboutBody: "Responsive website experiences shaped with clarity, structure, and front-end precision.",
      aboutCta: "About Me",
      servicesLabel: "Services",
      processLabel: "The Process",
      ctaLabel: "Let's Work Together",
      ctaTitle: "Let's shape your website experience.",
      ctaBody: "Tell me what you are building, what it should feel like, and who it needs to move.",
      ctaButton: "Start Your Project",
    },
    services: [
      {
        t: "Website Design",
        d: "Custom websites designed to elevate brands through clarity, structure, and purpose.",
      },
      {
        t: "UX/UI Design",
        d: "User interfaces designed for clarity, usability, and memorable digital experiences.",
      },
      {
        t: "Responsive Experience",
        d: "Consistent user experiences across desktop, tablet, and mobile.",
      },
      {
        t: "Front-End Development",
        d: "Pixel-perfect implementation focused on performance, responsiveness, and precision.",
      },
    ],
    steps: [
      {
        t: "Vision",
        d: "What should the client see?",
      },
      {
        t: "Message",
        d: "What should they feel?",
      },
      {
        t: "User Experience",
        d: "A clear and fluid journey.",
      },
      {
        t: "Interface Design",
        d: "A screen language shaped for clarity.",
      },
      {
        t: "Execution",
        d: "A real experience, crafted to work beautifully.",
      },
    ],
    work: {
      metaTitle: "Work | Tarik Bamarouf",
      metaDescription:
        "Selected Website Design, UX/UI, Responsive Experience, and Front-End Development work by Tarik Bamarouf.",
      archive: "The Archive",
      title: "Selected Work.",
      volume: "Portfolio 2026",
      projectLabel: "Project",
      end: "Portfolio complete",
      note: "New chapters in preparation",
    },
    about: {
      metaTitle: "About | Tarik Bamarouf",
      metaDescription:
        "An independent digital studio focused on Website Design, UX/UI Design, Responsive Experience, and Front-End Development.",
      label: "Portrait of a Practice",
      titleA: "One independent ",
      titleB: "studio.",
      titleC: "Driven by ambition that reaches far beyond one person.",
      portraitAlt: "Tarik Bamarouf portrait",
      portraitLabel: "Tarik Bamarouf studio portrait",
      biography: "Biography",
      biographyBody:
        "I design websites and cross-device experiences where structure, interface, and front-end execution work together.",
      philosophy: "Philosophy",
      philosophyBody:
        "The work is quiet by choice. Every page is shaped to clarify the offer, build trust, and make the brand feel considered from the first moment.",
      disciplines: "Disciplines",
      recognition: "Focus",
      recognitionBody:
        "Available for selected Website Design, UX/UI Design, Responsive Experience, and Front-End Development projects.",
      begin: "Begin a conversation",
      disciplineItems: [
        "Website Design",
        "UX/UI Design",
        "Responsive Experience",
        "Front-End Development",
      ],
    },
    contact: {
      metaTitle: "Contact | Tarik Bamarouf",
      metaDescription:
        "Start a direct conversation about Website Design, UX/UI, Responsive Experiences, or Front-End Development.",
      label: "Direct",
      titleA: "Let's ",
      titleB: "talk.",
      body: "No forms. Send the idea, the ambition, or the problem. We begin there.",
      primary: "Primary",
      compose: "Compose",
      email: "Email",
      secondary: "Secondary",
      whatsapp: "WhatsApp",
      whatsappBody: "Share the project directly.",
      openChat: "Open Chat",
    },
    footer: {
      headline: "Website Design, UX/UI, Responsive Experiences and Front-End Development.",
      whatsapp: "WhatsApp",
      email: "Email",
      navigate: "Navigate",
      direct: "Direct",
      socialLabel: "BAMAROUF STUDIO social links",
      instagramLabel: "Visit Tarik Bamarouf on Instagram",
      tiktokLabel: "Visit BAMAROUF STUDIO on TikTok",
      studioSignature: "AN INDEPENDENT WORLD OF BAMAROUF STUDIO",
      rights: "© 2026 Tarik Bamarouf. All rights reserved.",
      location: "Independent Digital Studio. Worldwide.",
    },
    project: {
      notFound: "Project not found",
      returnToIndex: "Return to index",
      loadError: "This page did not load.",
      overview: "Project Overview",
      challenge: "Challenge",
      approach: "Approach",
      outcome: "Outcome",
      information: "Project Information",
      client: "Client",
      industry: "Industry",
      service: "Scope",
      year: "Year",
      type: "Project Type",
      gallery: "Gallery",
      section: "Section",
      reflection: "Reflection",
      results: "Results and Outcome",
      next: "Next Project",
      view: "View",
      visitWebsite: "Visit Website",
      desktopExperience: "Desktop Experience",
      mobileExperience: "Mobile Experience",
      brandAssets: "Brand Assets",
      uiDetails: "Interface Details",
      additionalViews: "Additional Views",
      comingSoon: "Coming soon",
    },
  },
  ar: {
    nav: {
      home: "الرئيسية",
      work: "الأعمال",
      about: "عنّي",
      services: "الخدمات",
      process: "المنهجية",
      credentials: "الاعتمادات",
      contact: "تواصل",
      menu: "القائمة",
      close: "إغلاق",
      studio: "بامعروف استديو",
      studioLabel: "زيارة بامعروف استديو",
      switchTo: "EN",
      switchLabel: "تغيير اللغة إلى الإنجليزية",
    },
    common: {
      viewProject: "عرض المشروع",
      viewAllProjects: "عرض كل الأعمال",
      backToWork: "العودة إلى الأعمال",
      scroll: "تصفّح",
      notFoundTitle: "الصفحة غير موجودة",
      notFoundBody: "الصفحة التي تبحث عنها غير موجودة أو تم نقلها.",
      errorTitle: "تعذر تحميل الصفحة",
      errorBody: "حدث خطأ غير متوقع. يمكنك تحديث الصفحة أو العودة إلى الرئيسية.",
      tryAgain: "حاول مرة أخرى",
      goHome: "العودة للرئيسية",
    },
    home: {
      metaTitle: "طارق بامعروف | استوديو رقمي مستقل",
      metaDescription:
        "تصميم المواقع، وتجربة وواجهة المستخدم، والتجارب المتجاوبة، وتطوير الواجهات الأمامية.",
      heroLabel: "استوديو رقمي مستقل",
      heroLine1: "تجارب",
      heroLine2: "رقمية",
      heroLine3: "لعلامات",
      heroEmphasis: "طموحة",
      heroLine4: "",
      heroStatement: {
        before: "تصميم المواقع، وتصميم ",
        emphasis: "تجربة وواجهة المستخدم",
        after: "، وتجارب متكاملة عبر جميع الأجهزة.",
      },
      heroCapabilities:
        "تصميم المواقع · تجربة وواجهة المستخدم · تجربة متجاوبة · تطوير الواجهات الأمامية",
      clientsEyebrow: "عملاء مختارون",
      clientsLine: "موثوق من قبل {projectCount} علامة طموحة.",
      viewWork: "عرض الأعمال",
      startProject: "ابدأ مشروعك",
      portfolioLabel: "محفظة ٢٠٢٦",
      approachHeadline: {
        line1: "الحضور يبدأ",
        line2Before: "",
        emphasis: "قبل",
        line2After: "التصميم.",
        line3: "",
      },
      approachBody:
        "قبل الواجهة، أحدد ما يجب أن توضحه العلامة، ما ينبغي أن يشعر به الزائر، وما الخطوة التي تستحق أن تأتي بعد ذلك.",
      approachStages: [
        {
          t: "التوضيح",
          d: "العرض، الجمهور، والانطباع الأول.",
        },
        {
          t: "الاستراتيجية",
          d: "اتجاه مركز قبل بدء التصميم.",
        },
        {
          t: "تجربة المستخدم",
          d: "رحلة زائر بلا لحظات ضائعة.",
        },
        {
          t: "التصميم",
          d: "لغة بصرية تشبه العلامة ولا تشبه غيرها.",
        },
        {
          t: "التنفيذ",
          d: "واجهة أمامية مصقولة بعناية.",
        },
      ],
      selectedWork: "أعمال مختارة",
      selectedTitle: "أعمال مختارة",
      selectedPortfolioLabel: "ملف الأعمال ٢٠٢٦",
      selectedProjectsLabel: "المشاريع المختارة",
      aboutLabel: "عنّي",
      aboutTitle: "مواقع.\nتجربة.\nتطوير.",
      aboutBody: "تجارب مواقع متجاوبة تُصاغ بوضوح وبنية وتنفيذ أمامي دقيق.",
      aboutCta: "عنّي",
      servicesLabel: "الخدمات",
      processLabel: "المنهجية",
      ctaLabel: "لنعمل معًا",
      ctaTitle: "لنصنع تجربة موقعك.",
      ctaBody: "حدثني عمّا تبنيه، وما الشعور الذي تريده، ومن تريد أن تحرّكه التجربة.",
      ctaButton: "ابدأ مشروعك",
    },
    services: [
      {
        t: "تصميم المواقع",
        d: "مواقع مخصصة تُصمم لتقديم العلامات بصورة واضحة ومنظمة وهادفة.",
      },
      {
        t: "تصميم تجربة وواجهة المستخدم",
        d: "واجهات وتجارب استخدام واضحة وسهلة، تُصمم حول احتياجات المستخدم وطريقة تفاعله.",
      },
      {
        t: "تجربة متجاوبة",
        d: "تجربة استخدام متكاملة ومتناسقة على الكمبيوتر والأجهزة اللوحية والجوال.",
      },
      {
        t: "تطوير الواجهات الأمامية",
        d: "تنفيذ دقيق وسريع للواجهات، مع التركيز على الأداء والاستجابة وجودة التفاصيل.",
      },
    ],
    steps: [
      {
        t: "الرؤية",
        d: "ماذا نريد أن يرى العميل؟",
      },
      {
        t: "الرسالة",
        d: "ماذا يجب أن يشعر؟",
      },
      {
        t: "تجربة المستخدم",
        d: "رحلة واضحة وسلسة.",
      },
      {
        t: "تصميم الواجهة",
        d: "لغة شاشة واضحة ومصقولة.",
      },
      {
        t: "التنفيذ",
        d: "تجربة حقيقية تعمل بإتقان.",
      },
    ],
    work: {
      metaTitle: "الأعمال | طارق بامعروف",
      metaDescription:
        "أعمال مختارة في تصميم المواقع، تجربة وواجهة المستخدم، التجارب المتجاوبة، وتطوير الواجهات الأمامية.",
      archive: "الأرشيف",
      title: "أعمال مختارة.",
      volume: "محفظة ٢٠٢٦",
      projectLabel: "مشروع",
      end: "اكتمل الأرشيف",
      note: "فصول جديدة قيد التحضير",
    },
    about: {
      metaTitle: "عني | طارق بامعروف",
      metaDescription:
        "استوديو رقمي مستقل يركز على تصميم المواقع، تجربة وواجهة المستخدم، التجارب المتجاوبة، وتطوير الواجهات الأمامية.",
      label: "ملامح الممارسة",
      titleA: "استوديو ",
      titleB: "مستقل.",
      titleC: "يقوده طموحٌ يتجاوز حدود الشخص الواحد.",
      portraitAlt: "بورتريه طارق بامعروف",
      portraitLabel: "بورتريه طارق بامعروف في الاستوديو",
      biography: "نبذة",
      biographyBody:
        "أصمم مواقع وتجارب متجاوبة تعمل فيها البنية والواجهة والتنفيذ الأمامي بتناغم واضح.",
      philosophy: "الفلسفة",
      philosophyBody:
        "الهدوء هنا اختيار مقصود. كل صفحة تُصاغ لتوضح العرض، وتبني الثقة، وتجعل العلامة مدروسة منذ اللحظة الأولى.",
      disciplines: "التخصصات",
      recognition: "التركيز",
      recognitionBody:
        "متاح لمشاريع مختارة في تصميم المواقع، تجربة وواجهة المستخدم، التجارب المتجاوبة، وتطوير الواجهات الأمامية.",
      begin: "ابدأ الحوار",
      disciplineItems: [
        "تصميم المواقع",
        "تصميم تجربة وواجهة المستخدم",
        "تجربة متجاوبة",
        "تطوير الواجهات الأمامية",
      ],
    },
    contact: {
      metaTitle: "تواصل | طارق بامعروف",
      metaDescription:
        "ابدأ حوارًا مباشرًا حول تصميم المواقع، تجربة وواجهة المستخدم، التجارب المتجاوبة، أو تطوير الواجهات الأمامية.",
      label: "تواصل مباشر",
      titleA: "لنتحدث.",
      titleB: "",
      body: "بلا نماذج. أرسل الفكرة، الطموح، أو المشكلة. نبدأ من هناك.",
      primary: "البريد",
      compose: "راسلني",
      email: "البريد",
      secondary: "قناة سريعة",
      whatsapp: "واتساب",
      whatsappBody: "شارك المشروع مباشرة.",
      openChat: "افتح المحادثة",
    },
    footer: {
      headline:
        "تصميم المواقع، تجربة وواجهة المستخدم، والتجارب المتجاوبة، وتطوير الواجهات الأمامية.",
      whatsapp: "واتساب",
      email: "البريد",
      navigate: "التنقل",
      direct: "مباشر",
      socialLabel: "روابط بامعروف استديو الاجتماعية",
      instagramLabel: "زيارة طارق بامعروف على إنستقرام",
      tiktokLabel: "زيارة بامعروف استديو على تيك توك",
      studioSignature: "عالم مستقل ضمن بامعروف استديو",
      rights: "© ٢٠٢٦ طارق بامعروف. جميع الحقوق محفوظة.",
      location: "استوديو رقمي مستقل. حضور عالمي.",
    },
    project: {
      notFound: "المشروع غير موجود",
      returnToIndex: "العودة إلى الأرشيف",
      loadError: "تعذر تحميل الصفحة.",
      overview: "نظرة على المشروع",
      challenge: "السياق",
      approach: "المنهج",
      outcome: "النتيجة",
      information: "معلومات المشروع",
      client: "العميل",
      industry: "القطاع",
      service: "نطاق العمل",
      year: "السنة",
      type: "نوع المشروع",
      gallery: "المعرض",
      section: "الفصل",
      reflection: "الخلاصة",
      results: "النتائج والأثر",
      next: "المشروع التالي",
      view: "عرض المشروع",
      visitWebsite: "زيارة الموقع",
      desktopExperience: "تجربة سطح المكتب",
      mobileExperience: "تجربة الجوال",
      brandAssets: "أصول الهوية",
      uiDetails: "تفاصيل الواجهة",
      additionalViews: "مشاهد إضافية",
      comingSoon: "قريبًا",
    },
  },
} as const;

// Build-time projection of the canonical localized studies. Detailed copy and
// gallery captions belong to the project route, outside the home entry graph.
type Summary = { name?: string; category?: string; disciplines?: string; intro?: string };
declare const __CLASSIC_SUMMARIES__: Record<string,Record<Language,Summary>>;
const summaries=__CLASSIC_SUMMARIES__;
export function projectDisplay(slug:string,language:Language):Summary {
  return summaries[slug]?.[language] ?? {};
}
