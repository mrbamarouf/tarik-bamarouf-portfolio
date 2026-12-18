type ProjectImageMetadata = {
  width: number;
  height: number;
  variants?: number[];
};

type ResolvedProjectImage = ProjectImageMetadata & {
  srcSet?: string;
};

export const PROJECT_HERO_IMAGE_SIZES = "100vw";
export const PROJECT_GALLERY_IMAGE_SIZES =
  "(min-width: 768px) calc(100vw - 6rem), calc(100vw - 3rem)";
export const PROJECT_NEXT_IMAGE_SIZES = "(min-width: 768px) 12rem, 8rem";

const projectImageAssets = import.meta.glob<string>("../assets/projects/**/*.{png,jpg,jpeg,webp}", {
  eager: true,
  import: "default",
});

const projectImageMetadataByPath: Record<string, ProjectImageMetadata> = {
  "../assets/projects/kayan-tuwaiq/hero.webp": { width:1600, height:1000 },
  "../assets/projects/kayan-tuwaiq/services.webp": { width:1600, height:1000 },
  "../assets/projects/kayan-tuwaiq/fleet.webp": { width:1600, height:1000 },
  "../assets/projects/kayan-tuwaiq/coverage.webp": { width:1600, height:1000 },
  "../assets/projects/kayan-tuwaiq/hero-mobile.webp": { width:824, height:1736 },
  "../assets/projects/kayan-tuwaiq/services-mobile.webp": { width:824, height:1736 },
  "../assets/projects/kayan-tuwaiq/fleet-mobile.webp": { width:824, height:1736 },
  "../assets/projects/kayan-tuwaiq/coverage-mobile.webp": { width:824, height:2008 },

  "../assets/projects/bamarouf-studio/01-three-doors-main-concept.jpg": {
    width: 2600,
    height: 1462,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/bamarouf-studio/02-noor-world.jpg": {
    width: 2200,
    height: 1375,
    variants: [960, 1600],
  },
  "../assets/projects/bamarouf-studio/03-house-philosophy.jpg": {
    width: 2200,
    height: 1375,
    variants: [960, 1600],
  },
  "../assets/projects/bamarouf-studio/04-tarik-world.jpg": {
    width: 2200,
    height: 1375,
    variants: [960, 1600],
  },
  "../assets/projects/bamarouf-studio/05-when-worlds-meet.jpg": {
    width: 2200,
    height: 1375,
    variants: [960, 1600],
  },
  "../assets/projects/bamarouf-studio/06-khaled-world.jpg": {
    width: 2200,
    height: 1375,
    variants: [960, 1600],
  },
  "../assets/projects/bamarouf-studio/07-choose-destination.jpg": {
    width: 2600,
    height: 1462,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/bamarouf-studio/08-house-principles.jpg": {
    width: 2200,
    height: 1375,
    variants: [960, 1600],
  },
  "../assets/projects/bamarouf-studio/bamarouf-studio-logo.png": { width: 792, height: 1048 },
  "../assets/projects/circle-section/01-hero.webp": {
    width: 2400,
    height: 1158,
    variants: [960, 1600],
  },
  "../assets/projects/circle-section/02-intro.webp": {
    width: 2400,
    height: 1155,
    variants: [960, 1600],
  },
  "../assets/projects/circle-section/03-flavor-header.webp": {
    width: 2400,
    height: 1014,
    variants: [960, 1600],
  },
  "../assets/projects/circle-section/04-menu-experience.webp": {
    width: 2400,
    height: 980,
    variants: [960, 1600],
  },
  "../assets/projects/circle-section/05-main-event.webp": {
    width: 2400,
    height: 1052,
    variants: [960, 1600],
  },
  "../assets/projects/circle-section/06-hotdog-detail.webp": {
    width: 2400,
    height: 1060,
    variants: [960, 1600],
  },
  "../assets/projects/circle-section/07-brand-reasons.webp": {
    width: 2400,
    height: 814,
    variants: [960, 1600],
  },
  "../assets/projects/circle-section/08-dessert-detail.webp": {
    width: 2400,
    height: 1060,
    variants: [960, 1600],
  },
  "../assets/projects/circle-section/09-story-room.webp": {
    width: 2400,
    height: 1008,
    variants: [960, 1600],
  },
  "../assets/projects/circle-section/10-big-flavor.webp": {
    width: 2400,
    height: 971,
    variants: [960, 1600],
  },
  "../assets/projects/circle-section/11-trust-story.webp": {
    width: 2400,
    height: 916,
    variants: [960, 1600],
  },
  "../assets/projects/circle-section/12-delivery-experience.webp": {
    width: 2400,
    height: 1050,
    variants: [960, 1600],
  },
  "../assets/projects/circle-section/13-contact-experience.webp": {
    width: 2400,
    height: 1050,
    variants: [960, 1600],
  },
  "../assets/projects/circle-section/14-footer-brand.webp": {
    width: 2400,
    height: 532,
    variants: [960, 1600],
  },
  "../assets/projects/couture-experience/01-hero-couture-experience.webp": {
    width: 1695,
    height: 863,
    variants: [960, 1600],
  },
  "../assets/projects/couture-experience/02-couture.webp": {
    width: 1920,
    height: 924,
    variants: [960, 1600],
  },
  "../assets/projects/couture-experience/03-rtw.webp": {
    width: 1920,
    height: 921,
    variants: [960, 1600],
  },
  "../assets/projects/couture-experience/04-bridal.webp": {
    width: 1920,
    height: 885,
    variants: [960, 1600],
  },
  "../assets/projects/couture-experience/05-bridal-details.webp": {
    width: 1920,
    height: 930,
    variants: [960, 1600],
  },
  "../assets/projects/couture-experience/06-journal.webp": {
    width: 1920,
    height: 950,
    variants: [960, 1600],
  },
  "../assets/projects/couture-experience/07-press.webp": {
    width: 1920,
    height: 924,
    variants: [960, 1600],
  },
  "../assets/projects/couture-experience/08-house-presence.webp": {
    width: 1920,
    height: 926,
    variants: [960, 1600],
  },
  "../assets/projects/couture-experience/09-worn-by.webp": {
    width: 1920,
    height: 922,
    variants: [960, 1600],
  },
  "../assets/projects/couture-experience/10-events.webp": {
    width: 1920,
    height: 877,
    variants: [960, 1600],
  },
  "../assets/projects/double-act/double-act-basalt.webp": {
    width: 5112,
    height: 1898,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/double-act/double-act-doka.webp": {
    width: 5098,
    height: 2066,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/double-act/double-act-hero.webp": {
    width: 5096,
    height: 2450,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/double-act/double-act-salmina.webp": {
    width: 5114,
    height: 1906,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/double-act/double-act-umbrella.webp": {
    width: 5098,
    height: 2446,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/ex-events-exhibitions/01-hero.webp": {
    width: 2400,
    height: 1145,
    variants: [960, 1600],
  },
  "../assets/projects/ex-events-exhibitions/02-homepage-hero.webp": {
    width: 2400,
    height: 1099,
    variants: [960, 1600],
  },
  "../assets/projects/ex-events-exhibitions/03-operations-overview.webp": {
    width: 2400,
    height: 510,
    variants: [960, 1600],
  },
  "../assets/projects/ex-events-exhibitions/04-operations-system.webp": {
    width: 2400,
    height: 1099,
    variants: [960, 1600],
  },
  "../assets/projects/ex-events-exhibitions/05-company-values.webp": {
    width: 2400,
    height: 922,
    variants: [960, 1600],
  },
  "../assets/projects/ex-events-exhibitions/06-field-work.webp": {
    width: 2400,
    height: 1094,
    variants: [960, 1600],
  },
  "../assets/projects/ex-events-exhibitions/07-major-projects.webp": {
    width: 2400,
    height: 1094,
    variants: [960, 1600],
  },
  "../assets/projects/ex-events-exhibitions/08-mission.webp": {
    width: 2400,
    height: 747,
    variants: [960, 1600],
  },
  "../assets/projects/ex-events-exhibitions/09-behind-the-scenes.webp": {
    width: 2400,
    height: 1086,
    variants: [960, 1600],
  },
  "../assets/projects/ex-events-exhibitions/10-contact.webp": {
    width: 2400,
    height: 676,
    variants: [960, 1600],
  },
  "../assets/projects/first-advance/01-hero-homepage.webp": {
    width: 2048,
    height: 984,
    variants: [960, 1600],
  },
  "../assets/projects/first-advance/02-company-introduction.webp": {
    width: 2048,
    height: 989,
    variants: [960, 1600],
  },
  "../assets/projects/first-advance/03-vision-mission.webp": {
    width: 2048,
    height: 986,
    variants: [960, 1600],
  },
  "../assets/projects/first-advance/04-services.webp": {
    width: 2048,
    height: 985,
    variants: [960, 1600],
  },
  "../assets/projects/first-advance/05-work-process.webp": {
    width: 2048,
    height: 991,
    variants: [960, 1600],
  },
  "../assets/projects/first-advance/06-target-audience.webp": {
    width: 2048,
    height: 985,
    variants: [960, 1600],
  },
  "../assets/projects/first-advance/07-packages-offers.webp": {
    width: 2048,
    height: 985,
    variants: [960, 1600],
  },
  "../assets/projects/first-advance/08-why-us.webp": {
    width: 2048,
    height: 987,
    variants: [960, 1600],
  },
  "../assets/projects/first-advance/09-contact.webp": {
    width: 2048,
    height: 966,
    variants: [960, 1600],
  },
  "../assets/projects/giraffe-travel-tourism/01-main-airplane-wing-hero.webp": {
    width: 5086,
    height: 2458,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/giraffe-travel-tourism/02-trip-types.webp": {
    width: 4808,
    height: 2458,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/giraffe-travel-tourism/03-saudi-destinations.webp": {
    width: 5086,
    height: 2436,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/giraffe-travel-tourism/04-international-destinations.webp": {
    width: 5098,
    height: 2456,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/giraffe-travel-tourism/05-packages.webp": {
    width: 5042,
    height: 2430,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/giraffe-travel-tourism/06-honeymoon-maldives.webp": {
    width: 5106,
    height: 2460,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/giraffe-travel-tourism/07-travel-services.webp": {
    width: 5092,
    height: 2460,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/giraffe-travel-tourism/08-flights-hotels.webp": {
    width: 5092,
    height: 2436,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/giraffe-travel-tourism/09-hajj-umrah.webp": {
    width: 5090,
    height: 2452,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/giraffe-travel-tourism/10-madinah.webp": {
    width: 5096,
    height: 2448,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/sultan-maarouf-law-office/01-homepage-hero.png": {
    width: 5116,
    height: 2438, variants: [960, 1600, 2400] },
  "../assets/projects/sultan-maarouf-law-office/02-about-page.png": {
    width: 5106,
    height: 2448, variants: [960, 1600, 2400] },
  "../assets/projects/sultan-maarouf-law-office/03-legal-services.png": {
    width: 5106,
    height: 2436, variants: [960, 1600, 2400] },
  "../assets/projects/sultan-maarouf-law-office/04-service-detail.png": {
    width: 5098,
    height: 2436, variants: [960, 1600, 2400] },
  "../assets/projects/sultan-maarouf-law-office/05-written-testimony-article.png": {
    width: 5106,
    height: 2446, variants: [960, 1600, 2400] },
  "../assets/projects/sultan-maarouf-law-office/06-contact-page.png": {
    width: 5114,
    height: 2454, variants: [960, 1600, 2400] },
  "../assets/projects/bama-smart-solution/01-homepage-hero.png": {
    width: 5106,
    height: 2422, variants: [960, 1600, 2400] },
  "../assets/projects/bama-smart-solution/02-solutions-networks.png": {
    width: 5088,
    height: 2122, variants: [960, 1600, 2400] },
  "../assets/projects/bama-smart-solution/03-smart-home.png": {
    width: 5104,
    height: 2450, variants: [960, 1600, 2400] },
  "../assets/projects/bama-smart-solution/04-connected-devices.png": {
    width: 5098,
    height: 2450, variants: [960, 1600, 2400] },
  "../assets/projects/bama-smart-solution/05-integrated-ecosystem.png": {
    width: 5104,
    height: 2434, variants: [960, 1600, 2400] },
  "../assets/projects/jorof/01-hero.webp": {
    width: 3840,
    height: 2081,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/jorof/02-intro.webp": {
    width: 3840,
    height: 2064,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/jorof/03-brand-story.webp": {
    width: 3840,
    height: 2072,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/jorof/04-product-range.webp": {
    width: 3840,
    height: 2066,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/jorof/05-manufacturing.webp": {
    width: 3840,
    height: 1991,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/jorof/06-quality-assurance.webp": {
    width: 3840,
    height: 2076,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/jorof/07-customer-journey.webp": {
    width: 3840,
    height: 2076,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/jorof/08-contact-acquisition.webp": {
    width: 3840,
    height: 1982,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/khalid-bamarouf/01-intro-loading.jpg": {
    width: 2600,
    height: 1259,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/khalid-bamarouf/02-hero.jpg": {
    width: 2600,
    height: 1253,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/khalid-bamarouf/03-what-i-do.jpg": {
    width: 2600,
    height: 1250,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/khalid-bamarouf/04-why-work-with-me.jpg": {
    width: 2600,
    height: 1237,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/khalid-bamarouf/05-capabilities.jpg": {
    width: 2600,
    height: 1253,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/khalid-bamarouf/06-process.jpg": {
    width: 2600,
    height: 1043,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/khalid-bamarouf/07-operating-notes-contact.jpg": {
    width: 2600,
    height: 1252,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/lilly-breeze/01-home-hero.webp": {
    width: 3840,
    height: 1969,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/lilly-breeze/02-house-arrival.webp": {
    width: 3840,
    height: 1945,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/lilly-breeze/03-philosophy.webp": {
    width: 3840,
    height: 1730,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/lilly-breeze/04-rituals.webp": {
    width: 3840,
    height: 1977,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/lilly-breeze/05-fragments-note.webp": {
    width: 3840,
    height: 2023,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/lilly-breeze/06-visual-gallery.webp": {
    width: 3840,
    height: 2007,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/lilly-breeze/07-promise.webp": {
    width: 3840,
    height: 1989,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/lilly-breeze/08-invitation.webp": {
    width: 3840,
    height: 2037,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/lily.webp": { width: 1920, height: 1080, variants: [960, 1600] },
  "../assets/projects/mahn.webp": { width: 1920, height: 1080, variants: [960, 1600] },
  "../assets/projects/maison-elan.webp": { width: 1920, height: 1080, variants: [960, 1600] },
  "../assets/projects/mihn/01-hero-home.webp": {
    width: 3840,
    height: 1896,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/mihn/02-introduction.webp": {
    width: 3840,
    height: 2034,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/mihn/03-dashboard-overview.webp": {
    width: 3840,
    height: 1923,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/mihn/04-management-interface.webp": {
    width: 3840,
    height: 1868,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/mihn/05-platform-operations.webp": {
    width: 3840,
    height: 1922,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/mihn/06-authentication-experience.webp": {
    width: 3840,
    height: 1924,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/noor-bamarouf/01-hero-matcha.jpg": {
    width: 2600,
    height: 1249,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/noor-bamarouf/02-introduction.jpg": {
    width: 2600,
    height: 1249,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/noor-bamarouf/03-selected-work-overview.jpg": {
    width: 2600,
    height: 1251,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/noor-bamarouf/04-wello-featured-project.jpg": {
    width: 2600,
    height: 1245,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/noor-bamarouf/05-services.jpg": {
    width: 2600,
    height: 1246,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/noor-bamarouf/06-wemo-delights.jpg": {
    width: 2600,
    height: 1246,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/noor-bamarouf/07-more-work-contact.jpg": {
    width: 2600,
    height: 1253,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/noorix/01-website-hero.webp": {
    width: 3840,
    height: 2003,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/noorix/02-brand-positioning.webp": {
    width: 3840,
    height: 1949,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/noorix/03-premium-spaces.webp": {
    width: 3840,
    height: 1910,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/noorix/04-color-system.webp": {
    width: 3840,
    height: 1888,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/noorix/05-transformation.webp": {
    width: 3840,
    height: 1947,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/noorix/06-origin-hero.webp": {
    width: 3840,
    height: 1982,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/noorix/07-brand-application.webp": {
    width: 3840,
    height: 1946,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/noorix/08-product-spectrum.webp": {
    width: 3840,
    height: 1953,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/noorix/09-palette-collection.webp": {
    width: 3840,
    height: 1934,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/noorix/10-color-trend-report.webp": {
    width: 3840,
    height: 1947,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/opal-stones/01-homepage-hero.webp": {
    width: 2400,
    height: 1157,
    variants: [960, 1600],
  },
  "../assets/projects/opal-stones/02-logo-cover.webp": {
    width: 2400,
    height: 1160,
    variants: [960, 1600],
  },
  "../assets/projects/opal-stones/03-begin-with-piece.webp": {
    width: 2400,
    height: 1000,
    variants: [960, 1600],
  },
  "../assets/projects/opal-stones/04-choices-before-sketch.webp": {
    width: 2400,
    height: 1005,
    variants: [960, 1600],
  },
  "../assets/projects/opal-stones/05-craft-details.webp": {
    width: 2400,
    height: 1154,
    variants: [960, 1600],
  },
  "../assets/projects/opal-stones/06-stone-stories.webp": {
    width: 2400,
    height: 1013,
    variants: [960, 1600],
  },
  "../assets/projects/opal-stones/07-commissions.webp": {
    width: 2400,
    height: 1015,
    variants: [960, 1600],
  },
  "../assets/projects/opal-stones/08-emerald-necklace.webp": {
    width: 2400,
    height: 1159,
    variants: [960, 1600],
  },
  "../assets/projects/opal-stones/09-private-appointment.webp": {
    width: 2400,
    height: 1014,
    variants: [960, 1600],
  },
  "../assets/projects/osama-bin-mahfouz-law-firm/01-hero-homepage.jpg": {
    width: 2600,
    height: 1252,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/osama-bin-mahfouz-law-firm/02-logo-intro.jpg": {
    width: 2600,
    height: 1271,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/osama-bin-mahfouz-law-firm/03-about-statement.jpg": {
    width: 2600,
    height: 1248,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/osama-bin-mahfouz-law-firm/04-legal-services.jpg": {
    width: 2600,
    height: 1249,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/osama-bin-mahfouz-law-firm/05-contact-footer.jpg": {
    width: 2600,
    height: 1253,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/osama-bin-mahfouz-law-firm/06-process-values.jpg": {
    width: 2600,
    height: 1250,
    variants: [960, 1600, 2400],
  },
  "../assets/projects/osama-bin-mahfouz-law-firm/osama-logo-official.png": {
    width: 1800,
    height: 1797,
    variants: [960, 1600],
  },
  "../assets/projects/pakman/01-hero.webp": {
    width: 3840,
    height: 1864,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/pakman/02-product-categories.webp": {
    width: 3840,
    height: 1761,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/pakman/03-about-pakman.webp": {
    width: 3840,
    height: 1730,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/pakman/04-packaging-gallery.webp": {
    width: 3840,
    height: 1737,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/pakman/05-clients.webp": {
    width: 3840,
    height: 1551,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/pakman/06-headquarters.webp": {
    width: 3840,
    height: 1200,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/pakman/07-quote-form.webp": {
    width: 3840,
    height: 1847,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/pakman/08-footer-final.webp": {
    width: 3840,
    height: 1563,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/pakman/09-food-businesses.webp": {
    width: 3840,
    height: 1710,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/pakman/10-why-pakman.webp": {
    width: 3840,
    height: 1847,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/pokemon-sa/01-hero-home.webp": {
    width: 3840,
    height: 1477,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/pokemon-sa/02-brand-experience.webp": {
    width: 3840,
    height: 1809,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/pokemon-sa/03-trading-cards.webp": {
    width: 3840,
    height: 1407,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/pokemon-sa/04-sealed-products.webp": {
    width: 3840,
    height: 1370,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/pokemon-sa/05-collectibles.webp": {
    width: 3840,
    height: 1542,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/pokemon-sa/06-merchandise.webp": {
    width: 3840,
    height: 1699,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/pokemon-sa/07-apparel.webp": {
    width: 3840,
    height: 1718,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/pokemon-sa/08-hoodies.webp": {
    width: 3840,
    height: 1692,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/pokemon-sa/09-custom-builder.webp": {
    width: 3840,
    height: 1716,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/pokemon-sa/10-community-gamification.webp": {
    width: 3840,
    height: 1733,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/pokemon-sa/11-rare-marketplace.webp": {
    width: 3840,
    height: 1889,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/sip/01-hero.webp": {
    width: 3840,
    height: 1909,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/sip/02-product-lineup.webp": {
    width: 3840,
    height: 1423,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/sip/03-zero-range.webp": {
    width: 3840,
    height: 1512,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/sip/04-brand-story.webp": {
    width: 3840,
    height: 1628,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/sip/05-product-cards.webp": {
    width: 3840,
    height: 1756,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/tarta-de-amor/01-hero.webp": {
    width: 3840,
    height: 1856,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/tarta-de-amor/02-order-experience.webp": {
    width: 3840,
    height: 1842,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/tarta-de-amor/03-chocolate-sauce.webp": {
    width: 3840,
    height: 1859,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/tarta-de-amor/04-packaging-presentation.webp": {
    width: 3840,
    height: 1831,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/tarta-de-amor/05-made-for-moments.webp": {
    width: 3840,
    height: 1856,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/tarta-de-amor/06-presented-before-opened.webp": {
    width: 3840,
    height: 1829,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/tarta-de-amor/07-contact-final.webp": {
    width: 3840,
    height: 1840,
    variants: [960, 1600, 2400, 3200],
  },
  "../assets/projects/mohammed-bawazir-trading/01-homepage-hero.png": {
    width: 5116,
    height: 2458, variants: [960, 1600, 2400] },
  "../assets/projects/mohammed-bawazir-trading/02-infrastructure-and-sectors.png": {
    width: 5116,
    height: 2446, variants: [960, 1600, 2400] },
  "../assets/projects/mohammed-bawazir-trading/03-brand-portfolio.png": {
    width: 5082,
    height: 2054, variants: [960, 1600, 2400] },
  "../assets/projects/mohammed-bawazir-trading/04-saudi-distribution-network.png": {
    width: 5112,
    height: 2452, variants: [960, 1600, 2400] },
  "../assets/projects/mohammed-bawazir-trading/05-products-and-company-history.png": {
    width: 5110,
    height: 2476, variants: [960, 1600, 2400] },
  "../assets/projects/mohammed-bawazir-trading/06-news-and-events.png": {
    width: 5100,
    height: 2416, variants: [960, 1600, 2400] },
};

function buildSrcSet(path: string, metadata: ProjectImageMetadata) {
  if (!metadata.variants?.length) return undefined;

  const variantSources = metadata.variants
    .map((width) => {
      const variantPath = path.replace(/\.[^.]+$/, `-${width}.webp`);
      const src = projectImageAssets[variantPath];

      return src ? `${src} ${width}w` : null;
    })
    .filter(Boolean);

  const fullSizeSrc = projectImageAssets[path];
  if (fullSizeSrc) {
    variantSources.push(`${fullSizeSrc} ${metadata.width}w`);
  }

  return variantSources.length ? variantSources.join(", ") : undefined;
}

const projectImageEntries: Array<[string, ResolvedProjectImage]> = [];

Object.entries(projectImageMetadataByPath).forEach(([path, metadata]) => {
  const src = projectImageAssets[path];
  if (!src) return;

  projectImageEntries.push([
    src,
    {
      ...metadata,
      srcSet: buildSrcSet(path, metadata),
    },
  ]);
});

export const projectImagesBySrc: Record<string, ResolvedProjectImage> =
  Object.fromEntries(projectImageEntries);

export function getProjectImageMetadata(src: string) {
  return projectImagesBySrc[src];
}
