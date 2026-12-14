# Portfolio 2027 · Phase 1

Review branch `preview/jeddah-first-advance-2027` in `mrbamarouf/tarik-bamarouf-portfolio`, based on `0a17b56`. Use only the separate Vercel project `tarik-bamarouf-portfolio-2027`. The original project and domain remain on the approved site. No merge to main or domain transfer before approval.

## Scope for review

- The home route renders the Jeddah waterfront in WebGL. Drag horizontally or use the arrows. The five signs use the original portfolio logo files, with light or dark mounting surfaces.
- First Advance opens through the glass doors. Return reverses the path to the saved city view. The nine original images follow the existing case study order. Full view supports buttons, keyboard, wheel, touch pan, pinch and swipe.
- The other four signs open their existing pages. All 22 projects remain in Work. The next worlds await review of this phase. About, services, contact, credentials, client strip and existing detail pages remain available.
- Auto uses calculated horizon crossings at Jeddah's coordinates and the Asia/Riyadh calendar date. Day and Night override it. Project images are unlit in 3D and use the source files directly in full view.
- Reduced motion skips the camera animation. When WebGL is unavailable, the accessible logo links and viewer remain available.

## Checks run on the review branch

- Build, TypeScript, ESLint on changed application files and Git whitespace checks.
- Chrome desktop and emulated touch in English and Arabic at 375×667, 390×844, 393×852, 430×932, 844×390, 768×1024, 820×1180, 1024×768, 1280×800, 1440×810 and 1920×1080 with reduced motion. Full animation at 1440×900, 390×844 and 820×1180. Checked all nine distinct full images at 390 and 1440.
- Touch simulation checked single tap, horizontal drag, gallery swipe, pinch zoom, language change, exact return position, services scroll and Work/back without a repeated intro.
- `node --test scripts/check-jeddah-sun.mjs` on Node 24 in Tokyo and Los Angeles time zones covers all 2027 dates and the Riyadh date boundary.

## Pending review

The city uses real-time procedural geometry, lighting and materials. Compare the detailing, reflections, camera speed and framing with the seven approved references. No physical iPhone, iPad or Android device has been tested. Actual GPU frame rate, thermal behavior and Safari touch handling remain unverified. Review before expanding the other worlds.
