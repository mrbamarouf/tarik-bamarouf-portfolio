# Portfolio 2027 · Jeddah district

[Review the separate 2027 site](https://tarik-bamarouf-portfolio-2027.vercel.app/)

Updated 14 December 2026 on `preview/jeddah-first-advance-2027`. Only `tarik-bamarouf-portfolio-2027` is the release target. The official domain, main branch and original Vercel project are outside this release.

The local checkpoint `backup/portfolio-2027-before-rebuild-5a0b810` points to `5a0b8101daa38360e925865594ac8a01bf85b5e4`. Earlier checkpoints remain available at `9101b61` and `c51ac25`.

## What to review

- Two compositions of the waterfront for tall phones and wider screens. Day and night each have an independent render for the overview and for every entrance and interior. The 104 WebPs in `public/district` are newly rendered architectural scenes, including twelve editorial and opening images. They are imagined settings inspired by Jeddah. The application blends and moves between these views. The previous continuous WebGL renderer stays out of the active bundle.
- Tap a sign or its doorway, drag or use arrows to visit 22 stops, or choose a brand in Work. The room, project details, original-image viewer and return to the selected entrance use browser history. Images in the exhibition use responsive sizes, including new derivatives for the last three large PNG collections. Full view uses the original files. The original study data, ordering, artwork and external links remain in place.
- The existing Jeddah solar calculation uses the date in Asia/Riyadh. Only the architectural environment changes with the light. The controls also allow manual selection.
- A 4.5-second opening runs on document load, with skip and reduced motion support. The temporary typeset personal name is shared through `Identity.tsx`. Replace it there when the approved artwork arrives. No personal portrait, signature or old intro video is in the deployed experience. The studio contact link uses the supplied full studio identity. The studio project keeps its original project artwork, like the other projects.
- The six sections share a responsive editorial layout. Mobile navigation follows the content in the scroll area. Contact preserves the email, WhatsApp link, studio link and social accounts. The three social SVGs come from Simple Icons 16.41.0. The credentials still use the original public documents.

## Verification

- TypeScript, scoped ESLint, Git whitespace checks, eight Node tests and production build passed. The tests include all 365 solar boundaries, ordered source galleries, duplicate handling, mark provenance and distinct district assets. The old 3D camera tests apply to the archived renderer only.
- Local browser checks covered 22 entrances, corresponding rooms, details, original-image viewer and return to the matching station. Stepped through 177 source gallery entries per language on Chrome desktop in Arabic and touch-emulated WebKit in English. Production bundling may share byte-identical files. All original captions remain in Details.
- Both languages at 320, 375, 390, 393, 430, 768, 820, 844, 1024, 1180, 1280, 1440, 1680 and 1920 CSS pixels in Chrome and WebKit. Checked both light modes, introductory timing, skip, reduced motion, language changes, dialogs, zoom, gallery navigation and all six sections. Chrome touch events covered swiping. Checked all project layouts in both languages across six additional viewport configurations.
- Desktop Safari WebDriver was unavailable because remote automation is disabled. WebKit 27.2 and Chrome 158 ran on the Mac. Phone and tablet sizes are emulations. Physical iOS devices, native Safari, external account availability and delivery of email or chat messages remain unverified. No messages were sent.
- The build reports a large JavaScript entry chunk (about 211 kB gzip). The opening only requests the current view, its artwork and nearby assets. Large originals load on demand.
- Live verification of `30376fd` covered 26 routes, 104 district file comparisons and all 22 round trips on desktop and simulated touch. Both language runs loaded all 175 distinct gallery images. Pakman and Noor Bamarouf each have two source entries sharing an image. A follow-up visual review found an Arabic WebKit line break in Instagram. The contact labels now stay together and the Arabic section header places the name on the right. Both browsers passed the added word wrapping checks across six sections and 20 widths locally.

## Updating the collection

Keep the original entries and order in `collection.ts`. For a new numbered stop N (zero-based), add eN-day.webp, eN-night.webp, iN.webp and iN-night.webp. Set its fascia center, width and door height in `District.tsx`. Keep the crop bounds for the original mark. Couture uses lettering from its existing hero, and the MBT sign uses the original embedded PNG. Preserve the source images alongside display derivatives.
