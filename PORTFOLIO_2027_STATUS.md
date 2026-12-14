# Portfolio 2027 · Full city review

**Review site** [tarik-bamarouf-portfolio-2027.vercel.app](https://tarik-bamarouf-portfolio-2027.vercel.app/)

**Branch** `preview/jeddah-first-advance-2027` in `mrbamarouf/tarik-bamarouf-portfolio`

**Rollback before the realism pass** `9101b6185376594aa21b44c6401d62520df34dff`, retained locally as `backup/portfolio-2027-before-realism-9101b61`.

**First Advance checkpoint** `c51ac258de70d2641c5b87ff4d039a1235e6b195`, retained locally as `backup/portfolio-2027-first-advance-c51ac25`.

Keep deployment on the separate Vercel project `tarik-bamarouf-portfolio-2027` until approval. The original domain and main branch are outside this release.

## Waterfront, architecture and legibility · 14 December 2026

- The new sea combines wind ripples at three scales, view-dependent reflections, shore and hull details, and a lower capture budget on mobile. The quay now has weathered rocks, planted edges, detailed boats and warm pools of light. At the SIP turn, the sea stays visible beyond the railing as planar reflection work fades out inland.
- Recessed glazing, thicker entries, metal edging and scaled surface maps carry through the walking route. Timber bays and shaded doors take cues from [wooden rawasheen](https://commons.wikimedia.org/wiki/File:Rawasheen_of_the_Culture_Square_in_Historic_Jeddah_%282025%29_-2.jpg) and [a traditional door](https://commons.wikimedia.org/wiki/File:Traditional_door_in_Jeddah.jpg) in Jeddah. Both photographs served as study references only.
- Exterior and interior signs retain the original artwork on dimensional mounts. DOUBLE ACT has a wider hanging mount above the display. OPAL keeps its circular panel. The MBT mark uses the exact 550 × 202 PNG embedded in the small SVG wrapper. No usable vector outlines were available for extrusion. Couture Experience still needs an isolated wordmark. KHALID BAMAROUF (170 × 279 visible pixels) and NOOR BAMAROUF (270 × 328) would benefit from larger originals.
- The exhibition uses a more frontal viewing angle, screen-aware texture sizes and anisotropic filtering. The full viewer opens the original, with pinch zoom tracking the gesture midpoint. Project data, source images, door locations and camera paths remain unchanged.
- Rechecked 22/22 doors with motion, direct links, full viewer, Arabic touch emulation, both languages across 14 sizes and tablet rotation. Compared 25 matched views with the preceding release. TypeScript, scoped ESLint, seven automated checks and the release build passed.
- Chrome 158 on an Apple M4 Mac, 16 GB, ANGLE Metal. Each round measured WebGL main-frame intervals during entry into the first five projects, changing the slide and returning between entries. At 1440 × 900 the two means were 56.4 and 57.2 fps (previous release 57.0 and 57.6). At emulated 390 × 844 they were 56.6 and 57.6, and at emulated 820 × 1180 they were 56.8 and 57.4. Live WebGL texture and buffer counts matched at the end of both rounds for each viewport (40/1729 desktop, 39/1645 emulated). These counts do not measure total memory or long-session thermal behavior.

## What to review

- The homepage is a full-screen WebGL journey. Drag, scroll, use the arrow keys or open the work index. Five seafront buildings lead around the bend to a covered street with alternating entrances, then a circular plaza.
- The city and every existing project URL share one scene. The street includes recessed colonnades and the plaza keeps street furniture clear of the entrances. Each door opens into a built interior, with its own architectural details, materials and exhibition layout. Back reverses the crossing to the exact exterior camera pose. The viewer and project information have separate history entries.
- The top navigation and mobile menu give access to Work, About, Services, Process, Credentials and Contact. Project information includes captions, direct sharing by link, live URLs where available and navigation to another project.
- Auto uses the calendar date in Asia/Riyadh and calculated daily sunrise and sunset in Jeddah. Day and Night are manual overrides. Color-managed, unlit display textures and original full-view images keep the work independent of scene lighting.
- Add new work to `portfolio-projects.ts`, `case-studies.ts`, its Arabic localization and the matching `designs` entry in `collection.ts`. Supply a mark, visible bounds, order, material colors, architecture and display layout. The index, count, route and placement follow the collection. The camera path automatically makes room in the plaza.

## Project checks

The following list follows the walking route. Source project numbers remain unchanged. Each entrance, original viewer set, direct link and return to the door was exercised in Chrome.

| Stop | Project | Interior | Published images |
| --- | --- | --- | ---: |
| 01 | OPAL STONES | Faceted stone and suspended crystals | 9 |
| 02 | Circle Section | Rotunda with illuminated rings | 14 |
| 03 | First Advance | Stepped emerald fins and brass edging | 9 |
| 04 | Tarta De Amor | Curved ribbons and round marble stage | 7 |
| 05 | EX Events & Exhibitions | Trussed performance stage | 10 |
| 06 | SIP | Cylindrical vessels and suspended spheres | 5 |
| 07 | NOORIX | Color spectrum baffles | 10 |
| 08 | Lilly Breeze | Planted arcade and reflecting pool | 8 |
| 09 | JOROF | Stone strata and mirrored vertical blades | 8 |
| 10 | Pakman | Folded timber planes and stacked packages | 9 |
| 11 | Pokémon SA | Orbital rings and colored spheres | 11 |
| 12 | Mihn | Suspended bridge and stepped galleries | 6 |
| 13 | Osama Bin Ahmed Bin Mahfouz Law Firm | Colonnaded court | 6 |
| 14 | BAMAROUF STUDIO | Series of receding frames | 8 |
| 15 | KHALID BAMAROUF | Shutter slats and stepped mirrors | 7 |
| 16 | NOOR BAMAROUF | Flowing sculpted canopy | 6 |
| 17 | Double Act | Paired portals and divided floor | 5 |
| 18 | Giraffe Travel & Tourism | Angled terminal trusses | 10 |
| 19 | Sultan Maarouf Law Office | Shelved law library | 6 |
| 20 | BAMA Smart Solution | Illuminated circuit installation | 5 |
| 21 | Mohammed Bawazir Trading Company | Warehouse aisles and pitched roof | 6 |
| 22 | Couture Experience | Pleated fabric wall and runway | 10 |

The source contains two pairs of byte-identical files, already present on main. Pakman chapters 7 and 9 (07-quote-form.webp and 10-why-pakman.webp) share one image. NOOR BAMAROUF chapters 1 and 2 (01-hero-matcha.jpg and 02-introduction.jpg) also share an image. The published viewer shows each image once. All localized chapter headings, captions and links are retained in the information panel. No original was replaced.

## Validation

- `node --test scripts/check-*.mjs`, `npx tsc --noEmit`, targeted ESLint, `git diff --check`, `npm run build` and sitemap validation (26 URLs). Existing intro hook dependency warning in ESLint. Vite flags the index and lazy scene chunks over 500 kB before gzip.
- Both languages at 320×568, 375×667, 390×844, 393×852, 430×932, 844×390, 768×1024, 820×1180, 1024×768, 1180×820, 1280×800, 1440×810, 1680×1050 and 1920×1080 for city and MBT layout. Tested six navigation panels in both languages at 375, 820 and 1366 px, including each PDF response.
- Playwright with Chrome, WebGL and reduced motion for exhaustive sign, route, history and viewer checks. Decoded 175 distinct original images across 177 gallery entries and checked unique URLs per gallery. The Node tests also compare ordered originals in Arabic and English. At 390×844 emulated touch, visited all 22 doors and opened the last image through each Arabic information panel.
- Full-motion walk and camera return checks at all 22 doors, wheel and keyboard navigation. Simulated single tap, swipe, pinch, index jump and browser back. No repeated intro or remaining intro lock observed in the tested transitions.
- Tested a temporary 23rd entry locally with a distinct slug and borrowed test assets. Verified count, index, door, entry, back, re-entry and removal before publication.
- Tested solar boundaries across all 365 days of 2027 under Tokyo and Los Angeles time zones. Checked automatic day, night and day again using a simulated browser clock.

## Assets and remaining limitations

- 21 standalone client marks. The city preloads the opening marks. For 17 of the original PNG files, lossless WebP copies reduce the total from 22,989,912 to 3,809,416 bytes. Checked dimensions, alpha and RGB values for every visible pixel against the original files. Couture Experience uses its existing wordmark sampled from the approved hero for signage. The full original stays intact in the exhibition.
- Geometry is built in real time using Three.js. The seven art-direction images are visual references. Matching the photographic detailing of the buildings, foliage, distant architecture and interiors still requires bespoke high-detail models and baked lighting. Current geometry and reflections are approximations.
- Physical iPhone, iPad and Android hardware, Safari touch behavior, sustained GPU performance and thermal load remain unverified. Browser emulation is not a hardware benchmark.
- Local PBR maps and HDR environment are from Poly Haven under [CC0](https://polyhaven.com/license). Sources include [Stone Wall 03](https://polyhaven.com/a/stone_wall_03), [Pavement 02](https://polyhaven.com/a/pavement_02), [Wood Table 001](https://polyhaven.com/a/wood_table_001), [Marble 01](https://polyhaven.com/a/marble_01), [Plastered Wall 02](https://polyhaven.com/a/plastered_wall_02) and [Venice Sunset](https://polyhaven.com/a/venice_sunset).
