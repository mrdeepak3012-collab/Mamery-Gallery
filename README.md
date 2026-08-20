# Bloom — Pastel Image Gallery

A modern, responsive image gallery built with plain HTML, CSS, and vanilla
JavaScript — no frameworks, no build step.

## Structure

```
pastel-gallery/
├── index.html          Markup + content
├── css/
│   └── style.css        All styling (pastel theme, grid, lightbox, responsive rules)
├── js/
│   └── script.js         Gallery rendering, filtering, and lightbox logic
├── assets/
│   └── images/           Sample images (SVG placeholders, swap in your own)
└── README.md
```

## Features

- Responsive CSS Grid gallery (auto-adjusts columns for mobile, tablet, desktop)
- Soft pastel light theme with a distinct type pairing (Fraunces + Outfit)
- Hover zoom and reveal effects on each card
- Category filters (All, Nature, Travel, Food, Architecture, My Uploads) with
  instant, no-reload filtering and a fade/scale transition
- **Upload your own photos** — click "Upload photos" or the dashed drop tile,
  or drag & drop image files straight onto it. Uploads are stored in memory
  for the session and appear under "My Uploads".
- **Edit photos with filters** — every photo (starter or uploaded) has an
  Edit button that opens a canvas-based editor with:
  - One-tap presets: Original, Noir, Sepia Tone, Vivid, Fade, Soft Blur
  - Fine-grained sliders: brightness, contrast, saturation, grayscale, sepia,
    invert, blur
  - Live preview, Reset, Cancel, and Save (bakes the filter into a new image)
- Delete button on uploaded photos
- Lightbox popup with Next / Previous / Close buttons
- Full keyboard support: **←** previous, **→** next, **Esc** close (works in
  both the lightbox and the photo editor)
- Click outside the image (backdrop) to close
- Focus is moved into dialogs on open and restored to the trigger on close
- `loading="lazy"` on grid thumbnails for performance
- Respects `prefers-reduced-motion`

> **Note:** Uploaded photos and edits live only in the browser tab's memory —
> nothing is written to a server or to disk. Reloading the page resets the
> gallery back to the starter images.

## Using your own photos

1. Drop your image files into `assets/images/`.
2. Open `js/script.js` and edit the `IMAGES` array at the top of the file —
   each entry needs a `src`, `category`, and `title`:

   ```js
   { src: 'assets/images/my-photo.jpg', category: 'nature', title: 'Sunrise' }
   ```

3. To add a new category, add a matching filter button in `index.html`
   (inside `#filterList`) with a `data-filter` value that matches the
   `category` you used above.

## Running it

No build tools required. Just open `index.html` in a browser, or serve the
folder with any static server, e.g.:

```
npx serve .
```
