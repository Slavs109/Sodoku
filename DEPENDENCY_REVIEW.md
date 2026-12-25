# Dependency review
Existing Android Gradle plugin 8.7.3 and Gradle 8.9 retained; reusable security and APK workflows pinned to 554ad7bd9abe105b88c56cc54e63cfaf8f8523bd. Existing font license notices retained.
## chess.js 1.4.0
- Upstream: https://github.com/jhlywa/chess.js/tree/v1.4.0 ; npm package https://www.npmjs.com/package/chess.js/v/1.4.0 . BSD-2-Clause, no runtime dependencies; license copied verbatim to app/src/main/assets/chess/LICENSE-chess-js.txt.
- Downloaded npm tarball and verified its SHA-512 against the 1.4.0 registry metadata: sha512-BBJgrrtKQOzFLonR0l+k64A98NLemPwNsCskwb+29bRwobUa4iTm51E1kwGPbWXAcfdDa18nad6vpPPKPWarqw== .
- Vendored dist/cjs/chess.js with tiny CommonJS/browser export wrapper and source-map comment removed; no modification to engine rules. Only 107 KB raw, no network access or compilation dependency on-device.
- Chosen over implementing chess rules from scratch; tested exact bundled code across rules, moves, saved history and two-ply CPU. No ratings or third-party AI service. Node tests and Android smoke gate; monitor upstream updates through pinned dependency review.
- No other new runtime dependency. Card, grid puzzle and pinball engines original local JS. All new art code-authored (manifest). Development-only Chromium/Playwright was used for responsive 360x640 offline browser checks; not packaged or required at runtime.

## 1.3 revision
No new runtime libraries. Wizard 3D projects original mesh geometry in Canvas 2D to avoid WebGL hardware dependency; four chess opponents use bounded cooperative local search on a private chess.js clone. Card motion uses CSS and stable DOM nodes. Development-only Chromium and Playwright tested the mobile UI; not packaged.


## 1.4 revision
The Army 3D view replaces previous fantasy mesh art with six original articulated soldier figures made in Blender 4.3.2 and exported as an 82,489-byte offline JS mesh pack. Blender is authoring-only, not a runtime dependency. CC0 source and provenance in art/army-chess; no third-party assets, SDK, network or paid dependency. Canvas software perspective caches still figures and updates only moving figures; DPR capped for Android. Reduced motion remains supported.

## Puzzle Arcade expansion
No additional runtime dependency. Reuse chess.js 1.4.0 and licensed bundled fonts from existing project; extend existing engines. Java socket implementation is Android/JDK native. Optional development-only Chromium fallback @sparticuz/chromium@138.0.2 (not added to Gradle, JS runtime, APK or shared assets). New INTERNET permission is required for explicit private LAN chess/checkers; WebView external network loads blocked. No new cloud services or external content.
