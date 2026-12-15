import type { portfolioProjects } from "@/lib/portfolio-projects";

// Pixel measurements on each camera plate. The whole footprint is interactive.
// [sign centre X, sign centre Y, sign width, sign height, doorway Y, hit width]
type Plot = readonly [number, number, number, number, number, number];
type Sites = Record<(typeof portfolioProjects)[number]["slug"], readonly [Plot, Plot, Plot]>;
export const plates = {
  sea: [1672, 941],
  bay: [1254, 1254],
  coast: [898, 1751],
} as const;
export const phoneFrame = "(max-aspect-ratio: 67/100)";
export const tabletFrame = "(max-aspect-ratio: 6/5)";
export const camera = () =>
  matchMedia(phoneFrame).matches ? "coast" : matchMedia(tabletFrame).matches ? "bay" : "sea";
export const sites = {
  "opal-stones": [
    [537, 725, 64, 42, 782, 190],
    [369, 925, 68, 52, 988, 183],
    [177, 1368, 78, 60, 1447, 209],
  ],
  "circle-section": [
    [806, 705, 113, 38, 770, 238],
    [626, 904, 105, 35, 984, 218],
    [461, 1342, 133, 43, 1432, 255],
  ],
  "first-advance": [
    [1073, 703, 91, 57, 761, 180],
    [883, 924, 89, 54, 987, 174],
    [739, 1358, 94, 60, 1440, 189],
  ],
  "tarta-de-amor": [
    [908, 561, 73, 34, 599, 155],
    [891, 625, 70, 34, 665, 130],
    [751, 1024, 77, 40, 1064, 154],
  ],
  "ex-events-exhibitions": [
    [1121, 560, 60, 41, 592, 190],
    [691, 763, 60, 44, 806, 150],
    [527, 1174, 69, 46, 1227, 165],
  ],
  sip: [
    [298, 745, 60, 42, 785, 177],
    [349, 777, 54, 39, 815, 141],
    [145, 1194, 57, 40, 1238, 152],
  ],
  "norx-paints": [
    [258, 570, 106, 27, 608, 158],
    [350, 625, 100, 24, 664, 137],
    [150, 1028, 110, 26, 1071, 156],
  ],
  "lily-home-spa": [
    [693, 558, 43, 39, 597, 123],
    [709, 618, 42, 39, 661, 105],
    [551, 1020, 47, 42, 1064, 111],
  ],
  jorof: [
    [497, 572, 73, 29, 605, 142],
    [536, 627, 68, 29, 667, 125],
    [352, 1031, 78, 31, 1071, 133],
  ],
  pakman: [
    [1341, 428, 100, 27, 466, 165],
    [891, 495, 93, 25, 537, 135],
    [764, 884, 105, 27, 932, 153],
  ],
  "pikmon-store": [
    [1131, 428, 93, 26, 465, 139],
    [713, 497, 86, 24, 534, 126],
    [556, 887, 95, 24, 926, 135],
  ],
  "mahn-platform": [
    [1251, 295, 72, 42, 332, 178],
    [554, 371, 67, 40, 399, 135],
    [375, 760, 66, 37, 791, 154],
  ],
  "osama-bin-mahfouz-law-firm": [
    [298, 421, 43, 38, 473, 145],
    [883, 348, 44, 39, 387, 113],
    [752, 732, 47, 44, 784, 130],
  ],
  "bamarouf-studio": [
    [503, 423, 43, 42, 467, 123],
    [729, 349, 39, 41, 390, 102],
    [576, 731, 43, 44, 780, 111],
  ],
  "khalid-bamarouf": [
    [715, 440, 34, 43, 474, 146],
    [359, 501, 35, 43, 535, 141],
    [151, 897, 40, 45, 932, 155],
  ],
  "noor-bamarouf": [
    [922, 423, 43, 45, 468, 134],
    [536, 493, 44, 42, 532, 123],
    [353, 882, 44, 43, 932, 136],
  ],
  "double-act": [
    [594, 290, 116, 30, 328, 170],
    [625, 219, 107, 27, 257, 134],
    [454, 602, 107, 29, 635, 154],
  ],
  "giraffe-travel-tourism": [
    [1374, 565, 65, 55, 601, 187],
    [882, 777, 59, 52, 817, 168],
    [750, 1191, 68, 60, 1232, 185],
  ],
  "sultan-maarouf-law-office": [
    [1023, 277, 67, 33, 327, 145],
    [365, 363, 60, 30, 399, 120],
    [159, 750, 68, 30, 790, 140],
  ],
  "bama-smart-solution": [
    [814, 289, 55, 42, 329, 156],
    [788, 219, 48, 39, 259, 112],
    [650, 599, 56, 42, 636, 135],
  ],
  "mohammed-bawazir-trading": [
    [382, 295, 94, 34, 330, 157],
    [447, 221, 85, 30, 258, 135],
    [244, 600, 100, 36, 638, 147],
  ],
  "couture-experience": [
    [1331, 697, 104, 36, 742, 171],
    [514, 769, 87, 38, 816, 127],
    [332, 1185, 98, 44, 1230, 139],
  ],
} as const satisfies Sites;
export const legacyProjects: Record<string, string> = { "maison-elan": "couture-experience" };

// Close-up exposure, in percent: centre, width and door.
export const fascia = [
  [50, 32, 16, 74],
  [50, 32, 24, 70],
  [50, 32, 15, 71],
  [50, 31, 14, 68],
  [50, 60, 10, 75],
  [50, 31, 10.5, 66],
  [50, 34, 24, 71],
  [50, 26, 11.5, 62],
  [50, 38, 16, 72],
  [50, 35, 17, 68],
  [50, 35, 20, 68],
  [50, 46, 11, 65],
  [50, 24.5, 11, 63],
  [50, 27, 10, 65],
  [50, 34, 13, 69],
  [50, 31, 12, 67],
  [50, 37, 26, 70],
  [50, 45.6, 10.2, 69],
  [50, 34, 20, 65],
  [50, 32, 11, 68],
  [50, 41, 17, 70],
  [50, 31, 25, 68],
];
export const signSrc = (slug: string) => "/district/marks/" + slug + ".webp";

export function footprint([x, y, width, height, door, reach]: Plot, camera: keyof typeof plates) {
  const [w, h] = plates[camera];
  const size = door - y + height + 10;
  return {
    x: x / w,
    y: (door + y) / 2 / h,
    w: reach / w,
    h: size / h,
    signY: (height + 10) / 2 / size,
    signW: width / reach,
    signH: height / size,
  };
}
export function signPosition(slug: keyof typeof sites) {
  return Object.fromEntries(
    (["sea", "bay", "coast"] as const).flatMap((camera, i) =>
      Object.entries(footprint(sites[slug][i], camera)).map(([key, value]) => [
        "--" + key + i,
        value * 100 + "%",
      ]),
    ),
  );
}
