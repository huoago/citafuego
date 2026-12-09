# Robot studio

- Home: / — six product characters, starfield, sticky five-step story, team, customizer, room map, CTA.
- /marca — independent black-chrome presentation, with the same product links.
- /gifts/navidad — existing five-stage interactive Christmas experience.

The studio uses original procedural meshes with the repository's existing React, TypeScript, Three.js and CSS Modules. Existing GSAP and scoped Tailwind utilities are retained for the brand pages. No new dependencies or lockfile changes. No payment or database changes. Preview confirmation only changes the local scene; it does not publish or create a transaction.

Run `npm ci`, `npm run ci`, then `npm run dev` and the project's Playwright browser smoke. Test desktop and a portrait viewport; scroll forward and backward; select each color, eye expression and finish; confirm and adjust; select each room by touch, keyboard and pointer. Test a device with reduced motion and a browser without WebGL. Verify that the existing age declaration and account navigation remain available.

Three.js is imported only when each stage approaches the viewport. Offscreen canvases stop drawing; pixel ratio is capped; geometries and materials are shared per scene and disposed on unmount. The CSS mascot fallback preserves buttons, product links and customization selection.

For AI-generated video and frame sequences on the existing metal/Christmas pages, see [BRAND-MEDIA.md](BRAND-MEDIA.md).
