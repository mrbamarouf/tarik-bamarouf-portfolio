import firstAdvanceHero from "@/assets/projects/first-advance/01-hero-homepage.webp";
import firstAdvanceAbout from "@/assets/projects/first-advance/02-company-introduction.webp";
import firstAdvanceVision from "@/assets/projects/first-advance/03-vision-mission.webp";
import firstAdvanceServices from "@/assets/projects/first-advance/04-services.webp";
import firstAdvanceProcess from "@/assets/projects/first-advance/05-work-process.webp";
import firstAdvanceAudience from "@/assets/projects/first-advance/06-target-audience.webp";
import firstAdvancePackages from "@/assets/projects/first-advance/07-packages-offers.webp";
import firstAdvanceWhy from "@/assets/projects/first-advance/08-why-us.webp";
import firstAdvanceContact from "@/assets/projects/first-advance/09-contact.webp";

import circleSectionLogo from "@/assets/client-logos/circle-section-logo-transparent copy.png";
import exEventsLogo from "@/assets/client-logos/B4435926-8D00-4AA0-87A3-9EE7263C33CF copy.png";
import firstAdvanceLogo from "@/assets/client-logos/70A09C39-DF9C-43EE-B0E1-5426C8B52AC7 copy.png";
import opalLogo from "@/assets/client-logos/opal-logo copy.png";
import tartaDeAmorLogo from "@/assets/client-logos/F4D76849-676F-4DA7-9BF7-EED8E3F0B3A4 copy.png";
export const screens = [
  firstAdvanceHero,
  firstAdvanceServices,
  firstAdvanceAbout,
  firstAdvanceVision,
  firstAdvanceAudience,
  firstAdvanceProcess,
  firstAdvanceWhy,
  firstAdvancePackages,
  firstAdvanceContact,
];

// Coordinates are the front faces of the signs, in metres. The same anchors
// position the WebGL decals and the keyboard/touch targets.
export const entrances = [
  { slug: "opal-stones", name: "OPAL STONES", src: opalLogo, x: -12, y: 11.4, z: -26.65, w: 5.35 },
  {
    slug: "circle-section",
    name: "Circle Section",
    src: circleSectionLogo,
    x: -4.95,
    y: 8.55,
    z: -39.65,
    w: 5.85,
  },
  {
    slug: "first-advance",
    name: "First Advance",
    src: firstAdvanceLogo,
    x: 4.2,
    y: 10.65,
    z: -51.55,
    w: 5.25,
  },
  {
    slug: "tarta-de-amor",
    name: "Tarta De Amor",
    src: tartaDeAmorLogo,
    x: 16.4,
    y: 7.35,
    z: -65.63,
    w: 5.35,
  },
  {
    slug: "ex-events-exhibitions",
    name: "EX Events & Exhibitions",
    src: exEventsLogo,
    x: 29.2,
    y: 7.45,
    z: -79.6,
    w: 4.1,
  },
] as const;

export const first = entrances.find((e) => e.slug === "first-advance")!;
export type SceneState = {
  pan: number;
  inside: boolean;
  slide: number;
  night: boolean;
  paused: boolean;
};
