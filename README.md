# ClassBoard

Interactive teaching whiteboard web app built with Vite, React, TypeScript, Tailwind CSS, Lucide Icons, HTML5 Canvas, and KaTeX — designed for instant static deployment on Vercel with zero backend.

## Features
- **Infinite Board & Multi-Page Slides**: Switch seamlessly between Infinite, 16:9 Slides, A4 Pages, and Free Pages with a collapsible drag-to-reorder thumbnail deck and live minimap.
- **Themes & Paper Grids**: Light, Dark, and Classic Chalkboard Green themes with Blank, Ruled, Dotted, Square Grid, Isometric, X-Y Coordinate Grid, Music Staff, custom colors, or uploaded background pictures.
- **Smooth Ink & Stylus Support**: Variable-pressure Pen, Fountain Pen, Sketch Pencil, multiply-blended Highlighter, Smart Shape auto-snap (hold-still or toggle), fading Laser Pointer, Stroke & Area Erasers, and basic palm rejection.
- **Objects, Connectors & Math**: Shapes with smart anchor-snapping connectors (straight, curved, elbow), auto-scaling Sticky Notes, inline rich-text boxes, and KaTeX math formulas with a quick-symbol pad.
- **Selection & History**: Box/Lasso select, resize/rotate/flip, group/ungroup, lock/unlock, layer ordering, align/distribute, full Undo/Redo, and keyboard shortcuts (`?` cheatsheet).
- **Zero-Backend Sharing & Export**: Auto-saves on device, save/open `.classboard` lesson files, copyable share links, high-resolution/transparent PNG export, and print-ready multi-page PDF output.

## Local Development

```bash
npm install
npm run dev
```

## Build & Verify

```bash
npm run test
npm run build
```

## Deploy to Vercel
Import the `classboard/` folder in Vercel. Vite is detected automatically using `vercel.json` for SPA routing and static asset caching.
