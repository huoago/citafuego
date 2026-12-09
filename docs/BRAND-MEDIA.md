# Connecting an AI-rendered animation

The two pages already use a single time source for the timeline and the scene. To mount a pre-rendered asset, edit [media-config.ts](../src/components/brand-media/media-config.ts). Set `liquidMedia` for the home page or `holidayMedia` for `/gifts/navidad`. Use directory paths under `public/media` or same-origin URLs that support HTTP byte ranges.

## Option A · Video

Export the complete take at 16:9 with steady composition and place it in `public/media/navidad.mp4`. Keep the important parts near the center so portrait crops preserve the action.

```ts
export const holidayMedia: DirectedMedia | undefined = {
  kind: 'video',
  src: '/media/navidad.mp4',
  poster: '/images/holiday-nocturne.webp',
};
```

For a render with frequent seek points, transcode it as follows. This example uses an 18-frame GOP at 24 fps.

```sh
ffmpeg -i navidad-master.mov -vf 'scale=1440:-2,fps=24' \
  -c:v libx264 -pix_fmt yuv420p -g 18 -keyint_min 18 -sc_threshold 0 \
  -crf 21 -an -movflags +faststart public/media/navidad.mp4
```

## Option B · A frame sequence

Export frames at a stable rate as WebP, AVIF, or JPEG. This example loads 360 frames from `0000.webp` through `0359.webp`.

```ts
export const holidayMedia: DirectedMedia | undefined = {
  kind: 'frames',
  directory: '/media/navidad-frames',
  count: 360,
  start: 0,
  padding: 4,
  extension: 'webp',
};
```

Matching dimensions lets the canvas keep the same crop as it advances. The adapter only keeps frames near the current playhead and warms the adjacent frames when a scrub lands.

## Timing and fallback

- Christmas normalizes its 18-second timeline to the supplied clip or frames. Align portal, gift, crystals, ribbon, and wish with **0, 3.2, 6.8, 10.5, and 14.2 seconds** of the page timeline. Playback, the slider, the scene buttons, the HUD, and scroll mode stay synchronized.
- The brand opener uses its nine-second animation for assembly. To supply a separate disassembly tail in the same asset, set `assemblyEnd` to the fraction of the asset at the assembled frame. For a 12-second clip with a nine-second assembly, use `assemblyEnd: 0.75`. The rest of the clip is controlled by scroll.
- Render the visual only and keep the site title, buttons, HUD, and captions as HTML. The built-in scene remains available while media loads or if it fails. The same controls and reduced-motion preference apply to either asset type.

Run `npm run dev`, then check desktop and portrait layouts at `/` and `/gifts/navidad`. Pause, drag to the final frame, move backward, and enable scroll mode to verify the timeline before publishing.
