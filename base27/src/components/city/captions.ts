import type { portfolioProjects } from "@/lib/portfolio-projects";
import type { Language } from "@/lib/language";
import type { ProjectData } from "@/lib/case-studies";

// Gallery captions describe the work shown in the original project files.
// Keep the long form case studies, services and image order intact.
const captions = {
  "opal-stones": {
    ar: "صمّمت معرضًا للمجوهرات ينتقل من صورة القطعة إلى تفاصيل الأحجار وخطوات صياغتها.",
    en: "I designed a jewellery gallery that moves from the finished piece to the stones and the craft behind it.",
  },
  "circle-section": {
    ar: "صمّمت وطوّرت قائمة مطعم برجر في جدة، من تصفّح الأصناف إلى تفاصيل كل وجبة.",
    en: "I designed and built an online menu for a Jeddah burger restaurant, with a closer look at each item and its flavours.",
  },
  "first-advance": {
    ar: "صمّمت الشعار والموقع، ونظّمت خدمات الشركة حسب القطاع مع شرح خطوات العمل.",
    en: "I designed the logo and website, organised services by sector and illustrated how the company works.",
  },
  "tarta-de-amor": {
    ar: "صمّمت تجربة طلب تشيزكيك مدريد، من اختيار النكهة إلى الحجز وتقديم الكعكة كهدية.",
    en: "I designed the ordering experience for a Madrid cheesecake shop, from choosing a flavour to reserving a cake as a gift.",
  },
  "ex-events-exhibitions": {
    ar: "صمّمت موقعًا يعرض خدمات تنظيم الفعاليات والمعارض ويأخذ الزائر إلى كواليس التنفيذ.",
    en: "I designed an events and exhibitions website that pairs each service with a look behind the scenes.",
  },
  sip: {
    ar: "اخترت اسم العلامة وصمّمت هويتها، ثم طوّرت موقعًا يعرض نكهات المشروبات الغازية وخط المنتجات الخالية من السكر.",
    en: "I named this Saudi soft drink brand, designed its identity and built a website for its flavours and Zero range.",
  },
  "norx-paints": {
    ar: "طوّرت اسم العلامة وهويتها، وصمّمت موقعًا يعرض ألوان الدهانات في مساحات داخلية مختلفة.",
    en: "I developed the name and visual identity for a paint brand and designed a site showing its colours in different interiors.",
  },
  "lily-home-spa": {
    ar: "صمّمت وطوّرت موقعًا يعرّف الزائرة بجلسات السبا المنزلية وأجواء كل جلسة.",
    en: "I designed and built a website introducing the in-home spa treatments and the setting for each ritual.",
  },
  jorof: {
    ar: "انطلقت من الشعار القائم لتطوير هوية بصرية وموقع يعرض عبوات المياه ومراحل الإنتاج وفحوص الجودة.",
    en: "I extended the existing logo into a visual identity and website covering the bottled water range, production and quality checks.",
  },
  pakman: {
    ar: "صمّمت الشعار والهوية ونماذج التغليف، ورتّبت حلول تغليف المطاعم حسب فئات المنتجات على الموقع.",
    en: "I designed the logo, identity and packaging concepts, then organised the website around the packaging needs of restaurants.",
  },
  "pikmon-store": {
    ar: "صمّمت هوية المتجر وطوّرت تجربة تسوّق لهواة جمع البطاقات والمقتنيات والملابس.",
    en: "I created the store identity and built a shopping experience for collectors browsing trading cards, merchandise and apparel.",
  },
  "mahn-platform": {
    ar: "صمّمت مسار التقدّم للوظائف ولوحات منفصلة للمرشحين وفرق التشغيل والإدارة.",
    en: "I designed the application process and separate dashboards for candidates, operations teams and administrators.",
  },
  "osama-bin-mahfouz-law-firm": {
    ar: "صمّمت وطوّرت موقعًا لمكتب محاماة يعرّف بخدماته وطرق التواصل معه بالعربية والإنجليزية.",
    en: "I designed and built a bilingual law firm website that introduces the practice, its services and ways to contact the team.",
  },
  "bamarouf-studio": {
    ar: "صمّمت بوابة بثلاثة مداخل تجمع أعمال نور وطارق وخالد، ولكل منهم مساحة مستقلة.",
    en: "I designed three entrances to the studio, each leading to a distinct portfolio for Noor, Tarik or Khaled.",
  },
  "khalid-bamarouf": {
    ar: "صمّمت موقعًا يعرض تخصّص خالد في هندسة الأنظمة والأتمتة، ويشرح خدماته وطريقة عمله.",
    en: "I designed a website presenting Khaled’s work in systems engineering and automation, his services and his process.",
  },
  "noor-bamarouf": {
    ar: "صمّمت وطوّرت معرض أعمال نور بالعربية والإنجليزية، مع عرض تفاصيل مشاريع الهوية والتغليف والمطبوعات.",
    en: "I designed and built Noor’s bilingual portfolio, with close-ups of her identity, packaging and print work.",
  },
  "double-act": {
    ar: "صمّمت موقعًا يجمع شركات المجموعة في مكان واحد، مع مساحة تعرض هوية كل علامة ومنتجاتها.",
    en: "I designed a group website that gives each company its own space to present its identity and products.",
  },
  "giraffe-travel-tourism": {
    ar: "صمّمت موقع سفر بالعربية والإنجليزية يتيح استكشاف الوجهات داخل السعودية وخارجها وتصفّح باقات الرحلات.",
    en: "I designed a bilingual travel site with trip packages and guides to destinations in Saudi Arabia and abroad.",
  },
  "sultan-maarouf-law-office": {
    ar: "صمّمت وطوّرت موقعًا ثنائي اللغة يتيح تصفّح مجالات عمل المكتب وقراءة المقالات وطلب استشارة.",
    en: "I designed and built a bilingual site where visitors can explore practice areas, read articles and request a consultation.",
  },
  "bama-smart-solution": {
    ar: "صمّمت واجهة ثنائية اللغة توضّح كيف تعمل الشبكات وأجهزة المنزل الذكي ضمن منظومة واحدة.",
    en: "I designed a bilingual interface showing how networks and smart home devices work together in a connected space.",
  },
  "mohammed-bawazir-trading": {
    ar: "صمّمت وطوّرت موقعًا ثنائي اللغة يعرض قطاعات الشركة وعلاماتها وكتالوج المنتجات وخريطة التوزيع في السعودية.",
    en: "I designed and built a bilingual site covering the company’s business sectors, brands, product catalogue and Saudi distribution map.",
  },
  "couture-experience": {
    ar: "صمّمت وطوّرت موقع دار أزياء يعرض مجموعات الكوتور وفساتين العرائس والأزياء الجاهزة وأخبار الدار.",
    en: "I designed and built a fashion house website with couture collections, a bridal archive, ready-to-wear pieces and a journal.",
  },
} satisfies Record<(typeof portfolioProjects)[number]["slug"], Record<Language, string>>;

export function galleryCaption(study: ProjectData, language: Language) {
  // The port study lives outside the original catalog. Use its approved
  // localized summary instead of showing the same introduction twice.
  if (study.slug === "kayan-tuwaiq") return [study.category, study.details.services].join(" · ");
  return captions[study.slug as keyof typeof captions]?.[language] ?? study.intro;
}
