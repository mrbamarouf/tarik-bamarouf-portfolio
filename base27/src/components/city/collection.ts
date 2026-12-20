import { artwork } from "./exposures5";
import { portfolioProjects } from "@/lib/portfolio-projects";
import { BY_SLUG, type ProjectData } from "@/lib/case-studies";
import { localizeProject, type Language } from "@/lib/language";
import coutureHero from "@/assets/projects/couture-experience/01-hero-couture-experience.webp";
import circleSectionLogo from "@/assets/client-logos/circle-section-logo-transparent copy.png";
import doubleActLogo from "@/assets/city-marks/double-act.webp";
import exEventsLogo from "@/assets/city-marks/ex-events.webp";
import firstAdvanceLogo from "@/assets/city-marks/first-advance.webp";
import giraffeTravelLogo from "@/assets/city-marks/giraffe-travel.webp";
import jorofLogo from "@/assets/city-marks/jorof.webp";
import lillyBreezeLogo from "@/assets/city-marks/lilly-breeze.webp";
import mihnLogo from "@/assets/city-marks/mihn.webp";
import noorixLogo from "@/assets/city-marks/noorix.webp";
import opalLogo from "@/assets/city-marks/opal.webp";
import pakmanLogo from "@/assets/city-marks/pakman.webp";
import pokemonLogo from "@/assets/city-marks/pokemon.webp";
import sipLogo from "@/assets/city-marks/sip.webp";
import tartaDeAmorLogo from "@/assets/city-marks/tarta-de-amor.webp";
import osamaLawLogo from "@/assets/city-marks/osama-law.webp";
import bamaroufStudioLogo from "@/assets/city-marks/bamarouf-studio.webp";
import khalidBamaroufLogo from "@/assets/client-logos/khalid-bamarouf-logo-transparent.png";
import noorBamaroufLogo from "@/assets/client-logos/noor-bamarouf-monogram.png";
import sultanMaaroufLogo from "@/assets/city-marks/sultan-maarouf.webp";
import bamaSmartSolutionLogo from "@/assets/city-marks/bama-smart-solution.webp";
import mohammedBawazirTradingLogo from "@/assets/city-marks/mbt.png";

type Design = {
  order: number;
  logo: string;
  crop: readonly [number, number, number, number];
  style: string;
  layout: "fan" | "curve" | "suite" | "stage" | "float" | "solo" | "niche" | "stack";
  panel: "light" | "dark";
  primary: number;
  stone: number;
  accent: number;
};
// The crop is the original mark's visible rectangle. Couture uses the lettering
// embedded in its approved hero. No display filter or tint is applied.
const designs = {
  "opal-stones": {
    order: 0,
    logo: opalLogo,
    crop: [389, 309, 795, 310],
    style: "prism",
    layout: "fan",
    panel: "dark",
    primary: 0x101923,
    stone: 0xccc2b1,
    accent: 0xcab18a,
  },
  "circle-section": {
    order: 1,
    logo: circleSectionLogo,
    crop: [36, 36, 1382, 526],
    style: "rotunda",
    layout: "curve",
    panel: "light",
    primary: 0xda4729,
    stone: 0xfbcc8a,
    accent: 0x662b21,
  },
  "first-advance": {
    order: 2,
    logo: firstAdvanceLogo,
    crop: [298, 154, 910, 557],
    style: "fins",
    layout: "suite",
    panel: "light",
    primary: 0x064835,
    stone: 0xe1c69d,
    accent: 0xc59348,
  },
  "tarta-de-amor": {
    order: 3,
    logo: tartaDeAmorLogo,
    crop: [336, 149, 991, 642],
    style: "ribbon",
    layout: "curve",
    panel: "light",
    primary: 0x995036,
    stone: 0xf1bc9a,
    accent: 0xffcfa8,
  },
  "ex-events-exhibitions": {
    order: 4,
    logo: exEventsLogo,
    crop: [91, 127, 887, 737],
    style: "stage",
    layout: "stage",
    panel: "dark",
    primary: 0x142233,
    stone: 0x8e9eac,
    accent: 0xe7ae70,
  },
  sip: {
    order: 5,
    logo: sipLogo,
    crop: [236, 279, 550, 434],
    style: "soda",
    layout: "float",
    panel: "dark",
    primary: 0x0e0d09,
    stone: 0xefad64,
    accent: 0xf9a547,
  },
  "norx-paints": {
    order: 6,
    logo: noorixLogo,
    crop: [95, 409, 872, 143],
    style: "spectrum",
    layout: "fan",
    panel: "dark",
    primary: 0x283536,
    stone: 0xdcc198,
    accent: 0xcba253,
  },
  "lily-home-spa": {
    order: 7,
    logo: lillyBreezeLogo,
    crop: [403, 103, 748, 747],
    style: "garden",
    layout: "solo",
    panel: "dark",
    primary: 0x4c5550,
    stone: 0xe4d1c1,
    accent: 0xcfb082,
  },
  jorof: {
    order: 8,
    logo: jorofLogo,
    crop: [82, 343, 933, 399],
    style: "cliff",
    layout: "niche",
    panel: "light",
    primary: 0x12445b,
    stone: 0xdfc595,
    accent: 0x9aa99c,
  },
  pakman: {
    order: 9,
    logo: pakmanLogo,
    crop: [70, 326, 1329, 323],
    style: "fold",
    layout: "stack",
    panel: "light",
    primary: 0x56595e,
    stone: 0xcdc6b8,
    accent: 0xdd8e37,
  },
  "pikmon-store": {
    order: 10,
    logo: pokemonLogo,
    crop: [1154, 1516, 4082, 1169],
    style: "orbit",
    layout: "curve",
    panel: "dark",
    primary: 0x193b72,
    stone: 0xea4641,
    accent: 0xffd449,
  },
  "mahn-platform": {
    order: 11,
    logo: mihnLogo,
    crop: [390, 245, 624, 482],
    style: "bridge",
    layout: "float",
    panel: "dark",
    primary: 0x303c54,
    stone: 0xdcc097,
    accent: 0xdaa349,
  },
  "osama-bin-mahfouz-law-firm": {
    order: 12,
    logo: osamaLawLogo,
    crop: [22, 22, 1756, 1753],
    style: "court",
    layout: "niche",
    panel: "dark",
    primary: 0x27272e,
    stone: 0xcbad78,
    accent: 0x9c7848,
  },
  "bamarouf-studio": {
    order: 13,
    logo: bamaroufStudioLogo,
    crop: [66, 70, 700, 905],
    style: "studio",
    layout: "stage",
    panel: "dark",
    primary: 0x302822,
    stone: 0xbfa481,
    accent: 0xffce91,
  },
  "khalid-bamarouf": {
    order: 14,
    logo: khalidBamaroufLogo,
    crop: [175, 126, 170, 279],
    style: "shutter",
    layout: "fan",
    panel: "dark",
    primary: 0x202020,
    stone: 0x948878,
    accent: 0xd9a050,
  },
  "noor-bamarouf": {
    order: 15,
    logo: noorBamaroufLogo,
    crop: [28, 28, 270, 328],
    style: "canopy",
    layout: "solo",
    panel: "dark",
    primary: 0x784c50,
    stone: 0xefcaba,
    accent: 0xd3988e,
  },
  "double-act": {
    order: 16,
    logo: doubleActLogo,
    crop: [48, 349, 1445, 278],
    style: "twin",
    layout: "stack",
    panel: "dark",
    primary: 0x1d1727,
    stone: 0xc99954,
    accent: 0xd98f38,
  },
  "giraffe-travel-tourism": {
    order: 17,
    logo: giraffeTravelLogo,
    crop: [120, 25, 1022, 1185],
    style: "terminal",
    layout: "suite",
    panel: "light",
    primary: 0x195572,
    stone: 0xdec89d,
    accent: 0xdb9d3e,
  },
  "sultan-maarouf-law-office": {
    order: 18,
    logo: sultanMaaroufLogo,
    crop: [81, 85, 1650, 715],
    style: "library",
    layout: "niche",
    panel: "dark",
    primary: 0x0b313a,
    stone: 0xb69c78,
    accent: 0xb98950,
  },
  "bama-smart-solution": {
    order: 19,
    logo: bamaSmartSolutionLogo,
    crop: [65, 190, 1127, 935],
    style: "circuit",
    layout: "float",
    panel: "light",
    primary: 0x0c2345,
    stone: 0x6695ba,
    accent: 0x2fb7fc,
  },
  "mohammed-bawazir-trading": {
    order: 20,
    logo: mohammedBawazirTradingLogo,
    crop: [0, 0, 550, 202],
    style: "exchange",
    layout: "stack",
    panel: "light",
    primary: 0x0a4e40,
    stone: 0xe3ddcb,
    accent: 0x99b9a8,
  },
  "couture-experience": {
    order: 21,
    logo: coutureHero,
    crop: [0.164, 0.385, 0.31, 0.18],
    style: "atelier",
    layout: "solo",
    panel: "dark",
    primary: 0x211e1c,
    stone: 0xbeaa92,
    accent: 0xad854f,
  },
} as const satisfies Record<(typeof portfolioProjects)[number]["slug"], Design>;
export type DesignStyle = (typeof designs)[keyof typeof designs]["style"];
export type Entry = Design & {
  style: DesignStyle;
  slug: string;
  name: string;
  number: string;
  study: ProjectData;
  disciplines: string;
};
export type Screen = { image: string; title: string; caption: string };
export function galleryOf(p: ProjectData): Screen[] {
  const all = p.gallery?.slice() ?? [];
  if (!all.some((s) => s.image === p.image))
    all.unshift({ image: p.image, title: p.name, caption: p.intro });
  return all;
}

// Vite publishes byte-identical files at one URL. Keep the original chapter
// order and captions in the source data while exhibiting each photo once.
export function imagesOf(p: ProjectData): Screen[] {
  const used = new Set<string>();
  return galleryOf(p).filter((s) => {
    if (!s.image || used.has(s.image)) return false;
    used.add(s.image);
    return true;
  });
}
export function buildCollection(items: Entry[]) {
  const slugs = new Set<string>();
  return [...items]
    .sort((a, b) => a.order - b.order)
    .map((e) => {
      if (
        slugs.has(e.slug) ||
        !e.logo ||
        e.study?.slug !== e.slug ||
        !e.study.image ||
        !imagesOf(e.study).length
      )
        throw Error("Invalid world " + e.slug);
      slugs.add(e.slug);
      return e;
    });
}
export const entrances = buildCollection(
  portfolioProjects.map((p) => ({
    ...designs[p.slug],
    slug: p.slug,
    name: p.t,
    number: p.n,
    study: BY_SLUG[p.slug],
    disciplines: p.disciplines,
  })),
);
import {kayanStudy} from "./kayanData";
entrances.push({slug:"kayan-tuwaiq",name:"Kayan Tuwaiq",logo:"/kayan/logo.webp",number:"23",order:22,primary:0x112922,stone:0xeee8d9,accent:0xbdd79b,panel:"light",style:"port",layout:"port",crop:[0,0,368,370],study:kayanStudy("en"),disciplines:"Web design & development"} as unknown as Entry);
export const localized = (entry: Entry, language: Language) =>
  entry.slug==="kayan-tuwaiq" ? kayanStudy(language) as unknown as ProjectData : localizeProject<ProjectData>(entry.study, language);
// Load four neighbors in each direction along the path.
export const neighborRadius = 4;
export type SceneState = {
  progress: number;
  target: string | null;
  slide: number;
  night: boolean;
  paused: boolean;
};

// Join content once by canonical slug. Display order is never a lookup key.
export const brandManifest = Object.freeze(Object.fromEntries(entrances.map(entry=>{
  const art=artwork(entry.slug);
  if(entry.study.slug!==entry.slug || art.slug!==entry.slug)throw Error("Brand mismatch: "+entry.slug);
  return [entry.slug,Object.freeze({entry:Object.freeze(entry),art,sign:art.sign})];
})));
