# Web Image Toolkit

Local-first image editing tools built with React, TypeScript, and Vite.

Web Image Toolkit runs entirely in the browser. Images are decoded from local files, edited on canvas, previewed with local blob URLs, and exported without uploading source pixels to a server.

## Features

- **Crop image**: free crop, aspect presets, rotate, flip, preview, and original-pixel export.
- **Redact image**: rectangle and brush redaction with blur or mosaic effects, replayed onto source pixels at export time.
- **Text watermark**: configurable text, position presets, repeat mode, spacing, angle, size, opacity, and color.
- **Stitch images**: add multiple images in order, stitch vertically or horizontally, crop relevant edges per image, and center-align mismatched sizes.
- **Local preview**: each tool can render the current result into a preview dialog before export.
- **Export formats**: original format when supported, PNG, and WebP.
- **Bilingual UI**: English and Simplified Chinese copy through the built-in i18n provider.
- **Privacy-oriented workflow**: no backend is required for editing, preview, or export.

## Demo Routes

| Route | Tool |
| --- | --- |
| `/` | Home and tool launcher |
| `/crop` | Crop image |
| `/redact` | Redact image |
| `/watermark` | Text watermark |
| `/stitch` | Stitch images |

## Quick Start

```bash
npm install
npm run dev
```

Open the URL printed by Vite, usually:

```text
http://localhost:5173/
```

## Requirements

- Node.js 18 or newer is recommended.
- A modern browser with canvas support.

The app uses conservative canvas limits for safer exports on constrained browsers, especially iOS WebKit.

## Scripts

```bash
npm run dev       # Start the Vite development server
npm run build     # Type-check and create a production build
npm run preview   # Serve the production build locally
npm run test      # Run Vitest in watch mode
npm run test:run  # Run the full test suite once
npm run lint      # Run TypeScript project checks
```

## Project Structure

```text
src/
  app/              App shell and router
  routes/
    crop/           Crop tool
    redact/         Redaction tool
    watermark/      Text watermark tool
    stitch/         Multi-image stitch tool
    home/           Home page
  shared/
    i18n/           Locale messages and provider
    image/          Decode, validation, canvas, export helpers
    ui/             Shared editor, toolbar, export, preview components
  styles/           Global styles and design tokens
```

## How Export Works

Each editor keeps lightweight editing state rather than mutating the original file. On preview or export, the app creates a canvas surface and renders from the original decoded image pixels using the current tool settings.

- Crop renders the selected source rectangle with rotation and flip transforms.
- Redact normalizes preview-space objects back to source pixels before replaying effects.
- Watermark draws text directly over source pixels with the selected layout settings.
- Stitch computes crop rectangles and centered target rectangles, then draws each image in add order.

## Privacy Notes

- Source images are opened with `URL.createObjectURL`.
- Generated previews are temporary blob URLs and are revoked when closed or unmounted.
- Exported files are produced in the browser with canvas APIs.
- The current app does not require a network service for image processing.

## Testing

Run the complete test suite:

```bash
npm run test:run
```

The suite covers image helpers, export rendering, editor state, page workflows, shared dialogs, and router smoke tests.

## Manual QA Checklist

- Open each route from the home page.
- Upload JPEG, PNG, and WebP images.
- Verify preview and export from each tool.
- Verify crop rotate/flip/free-crop behavior on desktop and mobile widths.
- Verify redaction rectangle and brush modes, including undo/redo.
- Verify watermark repeat and position controls.
- Verify stitch add order, vertical/horizontal modes, edge cropping, and centered alignment.
- Verify clear/reset actions do not leave stale object URLs visible.

## Contributing

This project currently has no formal contribution process. For local development:

1. Keep changes scoped to the relevant route or shared helper.
2. Add focused tests for rendering math, editor state, and user-visible workflows.
3. Run `npm run lint`, `npm run test:run`, and `npm run build` before proposing changes.
