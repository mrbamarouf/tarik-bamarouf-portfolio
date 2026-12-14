# Portfolio 2027 · Jeddah district

[Review the separate 2027 site](https://tarik-bamarouf-portfolio-2027.vercel.app/)

Updated 14 December 2026 on `preview/jeddah-first-advance-2027`. Only `tarik-bamarouf-portfolio-2027` is the release target. The official domain, main branch and original Vercel project are outside this release.

The local checkpoint `backup/portfolio-2027-before-rebuild-5a0b810` points to `5a0b8101daa38360e925865594ac8a01bf85b5e4`. Earlier checkpoints remain available at `9101b61` and `c51ac25`.

## What to review

- Two compositions of the waterfront for tall phones and wider screens. Day and night each have an independent render for the overview and for every entrance and interior. The 104 WebPs in `public/district` are pre-rendered architectural scenes, including twelve editorial and opening images. They are imagined settings inspired by Jeddah. The application blends and moves between these views. The previous continuous WebGL renderer stays out of the active bundle.
- Tap a sign or its doorway, drag or use arrows to visit 22 stops, or choose a brand in Work. The room, project details, original-image viewer and return to the selected entrance use browser history. Images in the exhibition use responsive sizes, including new derivatives for the last three large PNG collections. Full view uses the original files. The original study data, ordering, artwork and external links remain in place.
- The existing Jeddah solar calculation uses the date in Asia/Riyadh. Only the architectural environment changes with the light. The controls also allow manual selection.
- The opening runs for 6.2 seconds. Day and night have dedicated Red Sea and wooden window views. A moving mask reveals the original transparent signature over the arrival in the city. Skip is available from the start. Reduced motion bypasses the sequence. The opening is attached to the document root, so switching languages or changing routes does not restart it.
- Work displays 22 full-width strips with distinct edge artwork, original logos and numbers. The entire strip opens its destination. Project details take their image from the current room and their colours from the brand palette. They show a short introduction, actual scope and project controls. The full chapter data remains in source and closing details retains the active gallery slide.
- Four service demonstrations use original work from Opal, Tarta De Amor, Circle Section and SIP. Five stages take the Tarta De Amor example from a concept to an interactive presentation. Drag, swipe, select a stage or use the arrow buttons. About, Credentials, Contact and the mobile menu use the same signature and preserve the contact channels and public documents.

## Verification for the interface release

- TypeScript, scoped ESLint, formatting, Git whitespace, nine Node tests and the production build passed. The tests include all 365 solar boundaries, ordered galleries, duplicate handling, mark provenance, distinct artwork and the signature checksum. The historical 3D camera unit tests cover the archived renderer only.
- Chrome 158 and WebKit 27.2 checked Arabic and English at 320, 375, 390, 393, 430, 768, 820, 844, 1024, 1180, 1280, 1440, 1680 and 1920 CSS pixels. Additional word wrapping checks covered 20 widths. Mobile and tablet viewports and touch are browser simulations.
- Local runs covered the 22 doors, visual galleries, full view, return to each door, and all 22 strips with slide preservation on three sizes. Traversed 177 gallery entries on desktop in Arabic and simulated touch in English. In a release build, identical image bytes share a URL in Pakman and Noor Bamarouf, leaving 175 distinct images. No source images were removed.
- Checked all service demonstrations and process steps on six sizes. Tested language switches, keyboard, mouse, simulated touch, both light modes, skip and reduced motion. Measured the opening in both engines at 390, 1024 and 1440 pixels with simulated day and night in Jeddah and a different browser time zone.
- Physical iOS devices and native Safari remain untested. No messages or forms were sent. The bundle size warning remains at about 215 kB gzip for the main entry. The opening and the existing district use pre-rendered scenes with composited motion. The services and process use interactive DOM layers in CSS perspective.

## Published verification and opening refinement

On the 2027 alias, revision 5b8cfd5 returned 26 routes and matched all 104 district WebPs, 22 strips, four opening assets and the original signature byte-for-byte. Both gallery runs reached 175 distinct screens. Each strip was tested in both languages and lighting modes at 390, 820 and 1440 pixels, including the return from details to slide two. The Chrome and WebKit layout passes covered 14 widths.

Cold-load captures revealed a flat colour before the first photograph arrived. The stylesheet now embeds small versions of the same four views, with the same framing and movement as the full-size files. Delaying the full-size opening images for 3.55 seconds locally confirmed that the sea and wood were visible during the delay at 390, 1024 and 1440 pixels by day and night.

## Updating the collection

Keep the original entries and order in `collection.ts`. For a new numbered stop N (zero-based), add eN-day.webp, eN-night.webp, iN.webp and iN-night.webp. Set its fascia center, width and door height in `District.tsx`. Keep the crop bounds for the original mark. Couture uses lettering from its existing hero, and the MBT sign uses the original embedded PNG. Preserve the source images alongside display derivatives.

Place dedicated horizontal background artwork in src/assets/bands using the slug as the WebP filename. Keep its centre clear for the original logo. A new entry without a strip uses its room behind the logo until the custom artwork is ready. Set the brand background, text and accent in palette.ts. The default uses the facade colour with a contrasting foreground.
