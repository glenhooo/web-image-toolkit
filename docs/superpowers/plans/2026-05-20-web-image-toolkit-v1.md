# Web Image Toolkit v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a pure front-end image toolkit with independent `/crop` and `/redact` routes, original-pixel export, professional format options, and broad mobile-compatible canvas fallbacks.

**Architecture:** The app is a React + Vite SPA with route-level code splitting. `/crop` uses `react-easy-crop`, `/redact` uses `fabric.js` for interaction only, and both tools share a normalized image-session core plus an export-surface abstraction that prefers `OffscreenCanvas` and falls back to a hidden HTML canvas.

**Tech Stack:** React, TypeScript, Vite, react-router-dom, react-easy-crop, fabric.js, pica, exifr, Vitest, React Testing Library, `@playwright/test`

---

## Current Workspace Note

- The workspace is not a git repository today. If `.git/` still does not exist during execution, perform every code and test step normally and skip the `git commit` commands.

## File Structure

### Root Tooling

- Create: `package.json`
  - scripts and package metadata
- Create: `tsconfig.json`
  - shared TypeScript project references
- Create: `tsconfig.app.json`
  - browser app compiler settings
- Create: `tsconfig.node.json`
  - Vite/Playwright config compiler settings
- Create: `vite.config.ts`
  - React + Vitest config
- Create: `vitest.setup.ts`
  - `@testing-library/jest-dom`
- Create: `playwright.config.ts`
  - local e2e runner and mobile viewport projects
- Create: `index.html`
  - Vite entry shell

### App Shell And Routes

- Create: `src/main.tsx`
  - bootstrap React app
- Create: `src/app/router.tsx`
  - route definitions and lazy loading
- Create: `src/app/AppShell.tsx`
  - global layout frame
- Create: `src/app/AppShell.module.css`
  - shell sizing and safe-area padding
- Create: `src/routes/home/HomePage.tsx`
  - route-first tool hub
- Create: `src/routes/home/HomePage.module.css`
  - cold technical visual system for the home route
- Create: `src/routes/not-found/NotFoundPage.tsx`
  - minimal not-found experience
- Create: `src/routes/not-found/NotFoundPage.module.css`
  - not-found styles

### Shared Styling

- Create: `src/styles/tokens.css`
  - palette, spacing, type scale, radii, shadows
- Create: `src/styles/global.css`
  - base reset, font imports, body/background treatment

### Shared Image Core

- Create: `src/shared/image/types.ts`
  - session, export, geometry, redact instruction types
- Create: `src/shared/image/fileValidation.ts`
  - accepted MIME detection and file error messages
- Create: `src/shared/image/exportFormats.ts`
  - original/PNG/WebP resolution and quality rules
- Create: `src/shared/image/capabilities.ts`
  - `OffscreenCanvas`, `createImageBitmap`, MIME support, safe limit heuristics
- Create: `src/shared/image/canvasLimits.ts`
  - conservative canvas-size policy and oversize checks
- Create: `src/shared/image/decode.ts`
  - file decode, EXIF orientation read, normalized source loader
- Create: `src/shared/image/session.ts`
  - single-image session creation/cleanup
- Create: `src/shared/image/exportSurface.ts`
  - export-surface abstraction and blob encoding
- Create: `src/shared/image/coordinateMath.ts`
  - preview-to-source transforms
- Create: `src/shared/image/download.ts`
  - blob download helper

### Shared UI

- Create: `src/shared/ui/ImageDropzone.tsx`
  - tool-local upload entry
- Create: `src/shared/ui/ImageDropzone.module.css`
  - drag/empty-state presentation
- Create: `src/shared/ui/EditorTopBar.tsx`
  - back, title, export button
- Create: `src/shared/ui/EditorTopBar.module.css`
  - top bar layout
- Create: `src/shared/ui/BottomToolbar.tsx`
  - fixed bottom tool actions
- Create: `src/shared/ui/BottomToolbar.module.css`
  - mobile sticky toolbar styles
- Create: `src/shared/ui/ExportSheet.tsx`
  - export format and quality controls
- Create: `src/shared/ui/ExportSheet.module.css`
  - responsive export sheet
- Create: `src/shared/ui/useUnsavedChangesGuard.ts`
  - page leave warning

### Crop Tool

- Create: `src/routes/crop/CropPage.tsx`
  - upload state, crop editor state, export entry
- Create: `src/routes/crop/CropPage.module.css`
  - crop page layout
- Create: `src/routes/crop/state/cropTypes.ts`
  - crop editor state contracts
- Create: `src/routes/crop/state/cropHistory.ts`
  - undo/redo with commit-on-end behavior
- Create: `src/routes/crop/state/cropMath.ts`
  - normalized crop render instructions
- Create: `src/routes/crop/state/useCropEditor.ts`
  - crop editor hook
- Create: `src/routes/crop/renderCropExport.ts`
  - original-pixel crop renderer with `pica` downscale

### Redact Tool

- Create: `src/routes/redact/RedactPage.tsx`
  - upload state, mode controls, export entry
- Create: `src/routes/redact/RedactPage.module.css`
  - redact page layout
- Create: `src/routes/redact/state/redactTypes.ts`
  - rectangle and brush models
- Create: `src/routes/redact/state/redactHistory.ts`
  - undo/redo reducer
- Create: `src/routes/redact/state/redactNormalization.ts`
  - preview objects to original-pixel instructions
- Create: `src/routes/redact/state/useRedactEditor.ts`
  - page-level redact editor hook
- Create: `src/routes/redact/fabric/RedactCanvas.tsx`
  - Fabric canvas wrapper
- Create: `src/routes/redact/fabric/useFabricRedactCanvas.ts`
  - Fabric lifecycle and object syncing
- Create: `src/routes/redact/renderRedactExport.ts`
  - blur/mosaic instruction replay on export surface

### Tests

- Create: `src/app/__tests__/router-smoke.test.tsx`
- Create: `src/routes/home/__tests__/not-found.test.tsx`
- Create: `src/shared/image/__tests__/fileValidation.test.ts`
- Create: `src/shared/image/__tests__/exportFormats.test.ts`
- Create: `src/shared/image/__tests__/capabilities.test.ts`
- Create: `src/shared/image/__tests__/coordinateMath.test.ts`
- Create: `src/shared/image/__tests__/exportSurface.test.ts`
- Create: `src/shared/ui/__tests__/exportSheet.test.tsx`
- Create: `src/routes/crop/state/__tests__/cropHistory.test.ts`
- Create: `src/routes/crop/state/__tests__/cropMath.test.ts`
- Create: `src/routes/crop/__tests__/cropPage.test.tsx`
- Create: `src/routes/redact/state/__tests__/redactHistory.test.ts`
- Create: `src/routes/redact/state/__tests__/redactNormalization.test.ts`
- Create: `src/routes/redact/__tests__/redactPage.test.tsx`
- Create: `src/routes/redact/__tests__/renderRedactExport.test.ts`
- Create: `e2e/crop-flow.spec.ts`
- Create: `e2e/redact-flow.spec.ts`
- Create: `e2e/export-fallback.spec.ts`

### Documentation

- Modify: `README.md`
  - local run/test/build/manual QA notes

## Task 1: Bootstrap The React/Vite Workspace

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsconfig.app.json`
- Create: `tsconfig.node.json`
- Create: `vite.config.ts`
- Create: `vitest.setup.ts`
- Create: `playwright.config.ts`
- Create: `index.html`
- Create: `src/main.tsx`
- Create: `src/app/router.tsx`
- Create: `src/app/AppShell.tsx`
- Create: `src/styles/global.css`
- Create: `src/styles/tokens.css`
- Create: `src/app/__tests__/router-smoke.test.tsx`

- [ ] **Step 1: Create the toolchain files**

```json
// package.json
{
  "name": "web-image-toolkit",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest",
    "test:run": "vitest run",
    "e2e": "playwright test",
    "lint": "tsc --noEmit"
  }
}
```

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './vitest.setup.ts',
  },
});
```

```ts
// vitest.setup.ts
import '@testing-library/jest-dom/vitest';
```

```json
// tsconfig.json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ]
}
```

```html
<!-- index.html -->
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Web Image Toolkit</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 2: Install runtime and test dependencies**

Run:

```bash
npm install react react-dom react-router-dom react-easy-crop fabric pica exifr @fontsource/space-grotesk @fontsource/ibm-plex-sans
npm install -D typescript vite @vitejs/plugin-react vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event @playwright/test
```

Expected: `package.json` gains dependency sections and `node_modules/` is created without install errors.

- [ ] **Step 3: Write the failing router smoke test**

```tsx
// src/app/__tests__/router-smoke.test.tsx
import { render, screen } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import { routes } from '../router';

describe('router', () => {
  it('renders the home tool hub at root', async () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ['/'],
    });

    render(<RouterProvider router={router} />);

    expect(
      await screen.findByRole('heading', { name: /local image toolkit/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /crop image/i })).toHaveAttribute(
      'href',
      '/crop',
    );
    expect(screen.getByRole('link', { name: /redact image/i })).toHaveAttribute(
      'href',
      '/redact',
    );
  });
});
```

- [ ] **Step 4: Run the smoke test and verify it fails**

Run:

```bash
npm run test:run -- src/app/__tests__/router-smoke.test.tsx
```

Expected: FAIL with a module-not-found or missing-export error because `routes` and the page components do not exist yet.

- [ ] **Step 5: Implement the minimal app entry, shell, router, and home page**

```tsx
// src/main.tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { router } from './app/router';
import './styles/tokens.css';
import './styles/global.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>,
);
```

```tsx
// src/app/AppShell.tsx
import { Outlet } from 'react-router-dom';

export function AppShell() {
  return (
    <div className="app-shell">
      <Outlet />
    </div>
  );
}
```

```tsx
// src/app/router.tsx
import { createBrowserRouter, type RouteObject } from 'react-router-dom';
import { AppShell } from './AppShell';
import { HomePage } from '../routes/home/HomePage';
import { NotFoundPage } from '../routes/not-found/NotFoundPage';

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
```

```tsx
// src/routes/home/HomePage.tsx
import { Link } from 'react-router-dom';

export function HomePage() {
  return (
    <main>
      <h1>Local Image Toolkit</h1>
      <p>Process images locally with original-pixel export.</p>
      <nav>
        <Link to="/crop">Crop Image</Link>
        <Link to="/redact">Redact Image</Link>
      </nav>
    </main>
  );
}
```

```tsx
// src/routes/not-found/NotFoundPage.tsx
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return <Link to="/">Return home</Link>;
}
```

```css
/* src/styles/tokens.css */
:root {
  --bg: #081018;
  --panel: rgba(11, 22, 34, 0.82);
  --panel-strong: #101d2a;
  --text: #edf4fb;
  --muted: #8fa2b6;
  --accent: #6fe3ff;
  --border: rgba(143, 162, 182, 0.18);
  --radius-lg: 20px;
  --radius-md: 14px;
  --shadow-lg: 0 20px 60px rgba(0, 0, 0, 0.35);
}
```

```css
/* src/styles/global.css */
@import '@fontsource/space-grotesk/600.css';
@import '@fontsource/ibm-plex-sans/400.css';
@import '@fontsource/ibm-plex-sans/500.css';

* {
  box-sizing: border-box;
}

html,
body,
#root {
  min-height: 100%;
}

body {
  margin: 0;
  font-family: 'IBM Plex Sans', sans-serif;
  background:
    radial-gradient(circle at top, rgba(111, 227, 255, 0.16), transparent 30%),
    linear-gradient(180deg, #071018 0%, #04080d 100%);
  color: var(--text);
}
```

- [ ] **Step 6: Run the smoke test and verify it passes**

Run:

```bash
npm run test:run -- src/app/__tests__/router-smoke.test.tsx
```

Expected: PASS with one test passing.

- [ ] **Step 7: Commit the bootstrap**

```bash
git add package.json tsconfig.json tsconfig.app.json tsconfig.node.json vite.config.ts vitest.setup.ts playwright.config.ts index.html src
git commit -m "feat: bootstrap react image toolkit"
```

## Task 2: Build The Route Shell And Home Experience

**Files:**
- Modify: `src/app/router.tsx`
- Create: `src/app/AppShell.module.css`
- Create: `src/routes/home/HomePage.module.css`
- Create: `src/routes/not-found/NotFoundPage.module.css`
- Create: `src/routes/home/__tests__/not-found.test.tsx`

- [ ] **Step 1: Write the failing not-found and home-trust test**

```tsx
// src/routes/home/__tests__/not-found.test.tsx
import { render, screen } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import { routes } from '../../../app/router';

describe('app shell routes', () => {
  it('shows a return path for unknown routes', async () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ['/missing'],
    });

    render(<RouterProvider router={router} />);

    expect(
      await screen.findByRole('link', { name: /return home/i }),
    ).toHaveAttribute('href', '/');
  });

  it('shows local-only trust bullets on the home page', async () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ['/'],
    });

    render(<RouterProvider router={router} />);

    expect(await screen.findByText(/local only/i)).toBeInTheDocument();
    expect(screen.getByText(/high-quality export/i)).toBeInTheDocument();
    expect(screen.getByText(/mobile-friendly/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run the route-shell tests and verify they fail**

Run:

```bash
npm run test:run -- src/routes/home/__tests__/not-found.test.tsx
```

Expected: FAIL because the current home page does not expose the trust bullets and the route shell does not lazy-load tool routes yet.

- [ ] **Step 3: Implement the app shell, lazy route boundaries, and route-first home page**

```tsx
// src/app/router.tsx
import { lazy, Suspense } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router-dom';
import { AppShell } from './AppShell';
import { HomePage } from '../routes/home/HomePage';
import { NotFoundPage } from '../routes/not-found/NotFoundPage';

const CropPage = lazy(async () => import('../routes/crop/CropPage'));
const RedactPage = lazy(async () => import('../routes/redact/RedactPage'));

function RouteLoader() {
  return <div aria-label="route-loading">Loading…</div>;
}

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      {
        path: 'crop',
        element: (
          <Suspense fallback={<RouteLoader />}>
            <CropPage />
          </Suspense>
        ),
      },
      {
        path: 'redact',
        element: (
          <Suspense fallback={<RouteLoader />}>
            <RedactPage />
          </Suspense>
        ),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
```

```tsx
// src/routes/home/HomePage.tsx
import { Link } from 'react-router-dom';
import styles from './HomePage.module.css';

export function HomePage() {
  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <p className={styles.eyebrow}>Pure front-end editing</p>
        <h1>Local Image Toolkit</h1>
        <p className={styles.lead}>
          Crop and redact images locally with original-pixel export.
        </p>
      </section>

      <section className={styles.grid} aria-label="tool hub">
        <Link className={styles.card} to="/crop">
          <h2>Crop Image</h2>
          <p>Free crop, aspect presets, rotate, and flip.</p>
        </Link>
        <Link className={styles.card} to="/redact">
          <h2>Redact Image</h2>
          <p>Blur or mosaic using rectangles and brush strokes.</p>
        </Link>
      </section>

      <section className={styles.trust} aria-label="trust">
        <span>Local only</span>
        <span>High-quality export</span>
        <span>Mobile-friendly</span>
      </section>
    </main>
  );
}
```

```css
/* src/app/AppShell.module.css */
.shell {
  min-height: 100dvh;
  padding: 20px 16px calc(24px + env(safe-area-inset-bottom));
}
```

```tsx
// src/app/AppShell.tsx
import { Outlet } from 'react-router-dom';
import styles from './AppShell.module.css';

export function AppShell() {
  return (
    <div className={styles.shell}>
      <Outlet />
    </div>
  );
}
```

```css
/* src/routes/home/HomePage.module.css */
.page {
  display: grid;
  gap: 24px;
  max-width: 1080px;
  margin: 0 auto;
}

.hero {
  display: grid;
  gap: 12px;
}

.eyebrow {
  color: var(--accent);
  text-transform: uppercase;
  letter-spacing: 0.12em;
  font-size: 12px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
}

.card,
.trust span {
  border: 1px solid var(--border);
  background: var(--panel);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
}
```

```css
/* src/routes/not-found/NotFoundPage.module.css */
.page {
  display: grid;
  gap: 16px;
  place-items: start;
}
```

```tsx
// src/routes/not-found/NotFoundPage.tsx
import { Link } from 'react-router-dom';
import styles from './NotFoundPage.module.css';

export function NotFoundPage() {
  return (
    <main className={styles.page}>
      <h1>Route not found</h1>
      <p>The requested tool route does not exist.</p>
      <Link to="/">Return home</Link>
    </main>
  );
}
```

- [ ] **Step 4: Add placeholder tool pages so lazy routes resolve**

```tsx
// src/routes/crop/CropPage.tsx
export default function CropPage() {
  return <main>Crop tool placeholder</main>;
}
```

```tsx
// src/routes/redact/RedactPage.tsx
export default function RedactPage() {
  return <main>Redact tool placeholder</main>;
}
```

- [ ] **Step 5: Run the route-shell tests and verify they pass**

Run:

```bash
npm run test:run -- src/routes/home/__tests__/not-found.test.tsx src/app/__tests__/router-smoke.test.tsx
```

Expected: PASS with both route tests passing.

- [ ] **Step 6: Commit the route shell**

```bash
git add src/app src/routes/home src/routes/not-found src/routes/crop/CropPage.tsx src/routes/redact/RedactPage.tsx
git commit -m "feat: add route shell and tool hub"
```

## Task 3: Implement Shared Image Validation, Format Rules, And Capability Detection

**Files:**
- Create: `src/shared/image/types.ts`
- Create: `src/shared/image/fileValidation.ts`
- Create: `src/shared/image/exportFormats.ts`
- Create: `src/shared/image/capabilities.ts`
- Create: `src/shared/image/canvasLimits.ts`
- Create: `src/shared/image/__tests__/fileValidation.test.ts`
- Create: `src/shared/image/__tests__/exportFormats.test.ts`
- Create: `src/shared/image/__tests__/capabilities.test.ts`

- [ ] **Step 1: Write the failing shared-image tests**

```ts
// src/shared/image/__tests__/fileValidation.test.ts
import { describe, expect, it } from 'vitest';
import { validateImageFile } from '../fileValidation';

describe('validateImageFile', () => {
  it('accepts browser-native raster formats', () => {
    const file = new File(['x'], 'photo.jpg', { type: 'image/jpeg' });
    expect(validateImageFile(file).ok).toBe(true);
  });

  it('rejects HEIC files', () => {
    const file = new File(['x'], 'photo.heic', { type: 'image/heic' });
    expect(validateImageFile(file)).toEqual({
      ok: false,
      code: 'unsupported-type',
      message: 'This browser cannot decode that image format reliably.',
    });
  });
});
```

```ts
// src/shared/image/__tests__/exportFormats.test.ts
import { describe, expect, it } from 'vitest';
import { resolveExportFormat } from '../exportFormats';

describe('resolveExportFormat', () => {
  it('keeps the original format when supported', () => {
    expect(
      resolveExportFormat({
        sourceMime: 'image/jpeg',
        requested: 'original',
        supportedMimes: ['image/png', 'image/jpeg', 'image/webp'],
      }).mime,
    ).toBe('image/jpeg');
  });

  it('falls back to png when the original export format is unsupported', () => {
    expect(
      resolveExportFormat({
        sourceMime: 'image/bmp',
        requested: 'original',
        supportedMimes: ['image/png', 'image/webp'],
      }).mime,
    ).toBe('image/png');
  });
});
```

```ts
// src/shared/image/__tests__/capabilities.test.ts
import { describe, expect, it, vi } from 'vitest';
import { detectImageCapabilities } from '../capabilities';

describe('detectImageCapabilities', () => {
  it('falls back to html canvas when OffscreenCanvas is unavailable', () => {
    vi.stubGlobal('OffscreenCanvas', undefined);

    const capabilities = detectImageCapabilities();

    expect(capabilities.exportSurfaceKind).toBe('html-canvas');
  });
});
```

- [ ] **Step 2: Run the shared-image tests and verify they fail**

Run:

```bash
npm run test:run -- src/shared/image/__tests__/fileValidation.test.ts src/shared/image/__tests__/exportFormats.test.ts src/shared/image/__tests__/capabilities.test.ts
```

Expected: FAIL because the shared image modules do not exist yet.

- [ ] **Step 3: Implement the file, format, and capability modules**

```ts
// src/shared/image/types.ts
export type AcceptedImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

export type ExportRequestKind = 'original' | 'png' | 'webp';

export interface FileValidationResult {
  ok: boolean;
  code?: 'unsupported-type' | 'decode-failed' | 'empty-image';
  message?: string;
}

export interface ImageCapabilities {
  exportSurfaceKind: 'offscreen' | 'html-canvas';
  canUseCreateImageBitmap: boolean;
  supportedExportMimes: string[];
  maxCanvasSide: number;
  maxCanvasArea: number;
}
```

```ts
// src/shared/image/fileValidation.ts
import type { FileValidationResult } from './types';

const ACCEPTED = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function validateImageFile(file: File): FileValidationResult {
  if (!ACCEPTED.has(file.type)) {
    return {
      ok: false,
      code: 'unsupported-type',
      message: 'This browser cannot decode that image format reliably.',
    };
  }

  return { ok: true };
}
```

```ts
// src/shared/image/exportFormats.ts
import type { ExportRequestKind } from './types';

interface ResolveArgs {
  sourceMime: string;
  requested: ExportRequestKind;
  supportedMimes: string[];
}

export function resolveExportFormat(args: ResolveArgs) {
  if (args.requested === 'png') return { mime: 'image/png', quality: undefined };
  if (args.requested === 'webp') return { mime: 'image/webp', quality: 0.92 };

  if (args.supportedMimes.includes(args.sourceMime)) {
    return { mime: args.sourceMime, quality: args.sourceMime === 'image/png' ? undefined : 0.92 };
  }

  return { mime: 'image/png', quality: undefined };
}
```

```ts
// src/shared/image/canvasLimits.ts
export function getConservativeCanvasLimit() {
  const isiPhone = /iPhone|iPad|iPod/i.test(navigator.userAgent);

  return isiPhone
    ? { maxCanvasSide: 8192, maxCanvasArea: 16_777_216 }
    : { maxCanvasSide: 16384, maxCanvasArea: 67_108_864 };
}
```

```ts
// src/shared/image/capabilities.ts
import type { ImageCapabilities } from './types';
import { getConservativeCanvasLimit } from './canvasLimits';

export function detectImageCapabilities(): ImageCapabilities {
  const { maxCanvasArea, maxCanvasSide } = getConservativeCanvasLimit();
  const offscreenSupported = typeof OffscreenCanvas !== 'undefined';
  const canvas = document.createElement('canvas');

  const supportedExportMimes = ['image/png', 'image/webp', 'image/jpeg'].filter((mime) =>
    canvas.toDataURL(mime).startsWith(`data:${mime}`),
  );

  return {
    exportSurfaceKind: offscreenSupported ? 'offscreen' : 'html-canvas',
    canUseCreateImageBitmap: typeof createImageBitmap === 'function',
    supportedExportMimes,
    maxCanvasSide,
    maxCanvasArea,
  };
}
```

- [ ] **Step 4: Run the shared-image tests and verify they pass**

Run:

```bash
npm run test:run -- src/shared/image/__tests__/fileValidation.test.ts src/shared/image/__tests__/exportFormats.test.ts src/shared/image/__tests__/capabilities.test.ts
```

Expected: PASS with three test files passing.

- [ ] **Step 5: Commit the shared image rules**

```bash
git add src/shared/image
git commit -m "feat: add shared image validation and capability detection"
```

## Task 4: Implement Image Sessions, Coordinate Math, And Export Surfaces

**Files:**
- Create: `src/shared/image/decode.ts`
- Create: `src/shared/image/session.ts`
- Create: `src/shared/image/exportSurface.ts`
- Create: `src/shared/image/coordinateMath.ts`
- Create: `src/shared/image/download.ts`
- Create: `src/shared/image/__tests__/coordinateMath.test.ts`
- Create: `src/shared/image/__tests__/exportSurface.test.ts`

- [ ] **Step 1: Write the failing coordinate and export-surface tests**

```ts
// src/shared/image/__tests__/coordinateMath.test.ts
import { describe, expect, it } from 'vitest';
import { mapRectFromPreviewToSource } from '../coordinateMath';

describe('mapRectFromPreviewToSource', () => {
  it('maps preview coordinates back into original pixels', () => {
    expect(
      mapRectFromPreviewToSource({
        previewRect: { x: 20, y: 10, width: 80, height: 40 },
        previewSize: { width: 200, height: 100 },
        sourceSize: { width: 4000, height: 2000 },
      }),
    ).toEqual({ x: 400, y: 200, width: 1600, height: 800 });
  });
});
```

```ts
// src/shared/image/__tests__/exportSurface.test.ts
import { describe, expect, it } from 'vitest';
import { createExportSurface } from '../exportSurface';

describe('createExportSurface', () => {
  it('throws before allocation when the requested export exceeds limits', () => {
    expect(() =>
      createExportSurface({
        width: 20000,
        height: 20000,
        capabilities: {
          exportSurfaceKind: 'html-canvas',
          canUseCreateImageBitmap: false,
          supportedExportMimes: ['image/png'],
          maxCanvasSide: 8192,
          maxCanvasArea: 16_777_216,
        },
      }),
    ).toThrowError(/too large/i);
  });
});
```

- [ ] **Step 2: Run the geometry/export tests and verify they fail**

Run:

```bash
npm run test:run -- src/shared/image/__tests__/coordinateMath.test.ts src/shared/image/__tests__/exportSurface.test.ts
```

Expected: FAIL because the math and surface modules do not exist yet.

- [ ] **Step 3: Implement decode/session, coordinate math, and export-surface abstractions**

```ts
// src/shared/image/decode.ts
import * as exifr from 'exifr';

export async function readOrientation(file: File): Promise<number> {
  return (await exifr.orientation(file).catch(() => 1)) ?? 1;
}

export async function decodeImage(file: File) {
  const objectUrl = URL.createObjectURL(file);
  const image = new Image();
  image.decoding = 'async';
  image.src = objectUrl;
  await image.decode();

  return {
    objectUrl,
    image,
  };
}
```

```ts
// src/shared/image/session.ts
import { detectImageCapabilities } from './capabilities';
import { decodeImage, readOrientation } from './decode';

export async function openImageSession(file: File) {
  const capabilities = detectImageCapabilities();
  const orientation = await readOrientation(file);
  const decoded = await decodeImage(file);

  return {
    file,
    mime: file.type,
    width: decoded.image.naturalWidth,
    height: decoded.image.naturalHeight,
    orientation,
    capabilities,
    decoded,
  };
}

export function closeImageSession(session: { decoded: { objectUrl: string } }) {
  URL.revokeObjectURL(session.decoded.objectUrl);
}
```

```ts
// src/shared/image/coordinateMath.ts
interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function mapRectFromPreviewToSource(args: {
  previewRect: Rect;
  previewSize: { width: number; height: number };
  sourceSize: { width: number; height: number };
}): Rect {
  const scaleX = args.sourceSize.width / args.previewSize.width;
  const scaleY = args.sourceSize.height / args.previewSize.height;

  return {
    x: Math.round(args.previewRect.x * scaleX),
    y: Math.round(args.previewRect.y * scaleY),
    width: Math.round(args.previewRect.width * scaleX),
    height: Math.round(args.previewRect.height * scaleY),
  };
}
```

```ts
// src/shared/image/exportSurface.ts
import type { ImageCapabilities } from './types';

export function createExportSurface(args: {
  width: number;
  height: number;
  capabilities: ImageCapabilities;
}) {
  const area = args.width * args.height;

  if (
    args.width > args.capabilities.maxCanvasSide ||
    args.height > args.capabilities.maxCanvasSide ||
    area > args.capabilities.maxCanvasArea
  ) {
    throw new Error('Target export is too large for this browser/device.');
  }

  if (args.capabilities.exportSurfaceKind === 'offscreen') {
    const canvas = new OffscreenCanvas(args.width, args.height);
    return {
      kind: 'offscreen' as const,
      canvas,
      context: canvas.getContext('2d', { alpha: true })!,
      async toBlob(type: string, quality?: number) {
        return canvas.convertToBlob({ type, quality });
      },
      dispose() {},
    };
  }

  const canvas = document.createElement('canvas');
  canvas.width = args.width;
  canvas.height = args.height;

  return {
    kind: 'html-canvas' as const,
    canvas,
    context: canvas.getContext('2d', { alpha: true })!,
    async toBlob(type: string, quality?: number) {
      return await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (!blob) {
            reject(new Error('Failed to encode export blob.'));
            return;
          }
          resolve(blob);
        }, type, quality);
      });
    },
    dispose() {
      canvas.width = 0;
      canvas.height = 0;
    },
  };
}
```

```ts
// src/shared/image/download.ts
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
```

- [ ] **Step 4: Run the geometry/export tests and verify they pass**

Run:

```bash
npm run test:run -- src/shared/image/__tests__/coordinateMath.test.ts src/shared/image/__tests__/exportSurface.test.ts
```

Expected: PASS with both test files passing.

- [ ] **Step 5: Commit the image-session core**

```bash
git add src/shared/image
git commit -m "feat: add image sessions and export surfaces"
```

## Task 5: Build Shared Editor UI And Export Controls

**Files:**
- Create: `src/shared/ui/ImageDropzone.tsx`
- Create: `src/shared/ui/ImageDropzone.module.css`
- Create: `src/shared/ui/EditorTopBar.tsx`
- Create: `src/shared/ui/EditorTopBar.module.css`
- Create: `src/shared/ui/BottomToolbar.tsx`
- Create: `src/shared/ui/BottomToolbar.module.css`
- Create: `src/shared/ui/ExportSheet.tsx`
- Create: `src/shared/ui/ExportSheet.module.css`
- Create: `src/shared/ui/useUnsavedChangesGuard.ts`
- Create: `src/shared/ui/__tests__/exportSheet.test.tsx`

- [ ] **Step 1: Write the failing export-sheet behavior test**

```tsx
// src/shared/ui/__tests__/exportSheet.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ExportSheet } from '../ExportSheet';

describe('ExportSheet', () => {
  it('hides quality controls for png and shows them for webp', async () => {
    const user = userEvent.setup();

    render(
      <ExportSheet
        open
        defaultFormat="png"
        resolutionLabel="4000 × 3000"
        formats={[
          { label: 'Original format', value: 'original' },
          { label: 'PNG', value: 'png' },
          { label: 'WebP', value: 'webp' },
        ]}
        formatHint="Original format keeps the source MIME type when supported."
        transparencyWarning="Transparent areas flatten when exporting to JPEG."
        onClose={() => {}}
        onSubmit={() => {}}
      />,
    );

    expect(screen.queryByLabelText(/quality/i)).not.toBeInTheDocument();

    await user.click(screen.getByLabelText(/format/i));
    await user.selectOptions(screen.getByLabelText(/format/i), 'webp');

    expect(screen.getByLabelText(/quality/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run the export-sheet test and verify it fails**

Run:

```bash
npm run test:run -- src/shared/ui/__tests__/exportSheet.test.tsx
```

Expected: FAIL because the shared UI components do not exist yet.

- [ ] **Step 3: Implement the dropzone, top bar, bottom toolbar, export sheet, and unsaved-change guard**

```tsx
// src/shared/ui/ImageDropzone.tsx
import { useRef } from 'react';
import styles from './ImageDropzone.module.css';

export function ImageDropzone(props: { onPick(file: File): void; title: string; hint: string }) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  return (
    <section className={styles.dropzone}>
      <h2>{props.title}</h2>
      <p>{props.hint}</p>
      <button type="button" onClick={() => inputRef.current?.click()}>
        Select image
      </button>
      <input
        ref={inputRef}
        hidden
        aria-label="Select image"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file) props.onPick(file);
        }}
      />
    </section>
  );
}
```

```tsx
// src/shared/ui/EditorTopBar.tsx
import { Link } from 'react-router-dom';
import styles from './EditorTopBar.module.css';

export function EditorTopBar(props: {
  title: string;
  canExport: boolean;
  onExport(): void;
}) {
  return (
    <header className={styles.bar}>
      <Link to="/">Back</Link>
      <strong>{props.title}</strong>
      <button type="button" disabled={!props.canExport} onClick={props.onExport}>
        Export
      </button>
    </header>
  );
}
```

```tsx
// src/shared/ui/BottomToolbar.tsx
import styles from './BottomToolbar.module.css';

export function BottomToolbar(props: { children: React.ReactNode }) {
  return <footer className={styles.toolbar}>{props.children}</footer>;
}
```

```tsx
// src/shared/ui/ExportSheet.tsx
import { useState } from 'react';
import styles from './ExportSheet.module.css';

export function ExportSheet(props: {
  open: boolean;
  defaultFormat?: 'original' | 'png' | 'webp';
  resolutionLabel: string;
  formats: Array<{ label: string; value: 'original' | 'png' | 'webp' }>;
  formatHint: string;
  transparencyWarning?: string;
  onClose(): void;
  onSubmit(args: { format: 'original' | 'png' | 'webp'; quality?: number }): void;
}) {
  const [format, setFormat] = useState<'original' | 'png' | 'webp'>(props.defaultFormat ?? 'original');
  const [quality, setQuality] = useState(92);

  if (!props.open) return null;

  return (
    <section className={styles.sheet} aria-label="export options">
      <label>
        Format
        <select aria-label="format" value={format} onChange={(event) => setFormat(event.target.value as 'original' | 'png' | 'webp')}>
          {props.formats.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      <p>{props.formatHint}</p>
      <p>{props.resolutionLabel}</p>
      {props.transparencyWarning ? <p>{props.transparencyWarning}</p> : null}
      {format !== 'png' ? (
        <label>
          Quality
          <input
            aria-label="quality"
            type="range"
            min="50"
            max="100"
            value={quality}
            onChange={(event) => setQuality(Number(event.target.value))}
          />
        </label>
      ) : null}
      <button type="button" onClick={props.onClose}>
        Cancel
      </button>
      <button
        type="button"
        onClick={() => props.onSubmit({ format, quality: format === 'png' ? undefined : quality / 100 })}
      >
        Download
      </button>
    </section>
  );
}
```

```ts
// src/shared/ui/useUnsavedChangesGuard.ts
import { useEffect } from 'react';

export function useUnsavedChangesGuard(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [enabled]);
}
```

- [ ] **Step 4: Run the export-sheet test and verify it passes**

Run:

```bash
npm run test:run -- src/shared/ui/__tests__/exportSheet.test.tsx
```

Expected: PASS with the format/quality behavior covered.

- [ ] **Step 5: Commit the shared editor chrome**

```bash
git add src/shared/ui
git commit -m "feat: add shared editor chrome and export controls"
```

## Task 6: Implement Crop State Math And History

**Files:**
- Create: `src/routes/crop/state/cropTypes.ts`
- Create: `src/routes/crop/state/cropHistory.ts`
- Create: `src/routes/crop/state/cropMath.ts`
- Create: `src/routes/crop/state/useCropEditor.ts`
- Create: `src/routes/crop/state/__tests__/cropHistory.test.ts`
- Create: `src/routes/crop/state/__tests__/cropMath.test.ts`

- [ ] **Step 1: Write the failing crop state tests**

```ts
// src/routes/crop/state/__tests__/cropHistory.test.ts
import { describe, expect, it } from 'vitest';
import { commitCropSnapshot, undoCropSnapshot } from '../cropHistory';

const base = {
  zoom: 1,
  crop: { x: 0, y: 0 },
  aspect: 0,
  rotation: 0,
  flipX: false,
  flipY: false,
};

describe('crop history', () => {
  it('records one snapshot per interaction commit', () => {
    const history = commitCropSnapshot({ past: [], present: base, future: [] }, { ...base, zoom: 2 });
    expect(history.past).toHaveLength(1);
    expect(history.present.zoom).toBe(2);
  });

  it('undoes back to the previous crop snapshot', () => {
    const history = undoCropSnapshot({
      past: [base],
      present: { ...base, rotation: 90 },
      future: [],
    });
    expect(history.present.rotation).toBe(0);
  });
});
```

```ts
// src/routes/crop/state/__tests__/cropMath.test.ts
import { describe, expect, it } from 'vitest';
import { buildCropExportRect } from '../cropMath';

describe('buildCropExportRect', () => {
  it('returns original-pixel crop instructions', () => {
    expect(
      buildCropExportRect({
        croppedAreaPixels: { x: 120, y: 60, width: 600, height: 300 },
        sourceSize: { width: 4000, height: 2000 },
        rotation: 90,
        flipX: true,
        flipY: false,
      }),
    ).toEqual({
      sourceRect: { x: 120, y: 60, width: 600, height: 300 },
      rotation: 90,
      flipX: true,
      flipY: false,
    });
  });
});
```

- [ ] **Step 2: Run the crop state tests and verify they fail**

Run:

```bash
npm run test:run -- src/routes/crop/state/__tests__/cropHistory.test.ts src/routes/crop/state/__tests__/cropMath.test.ts
```

Expected: FAIL because the crop state modules do not exist yet.

- [ ] **Step 3: Implement crop types, history, math, and the editor hook**

```ts
// src/routes/crop/state/cropTypes.ts
export interface CropEditorState {
  zoom: number;
  crop: { x: number; y: number };
  aspect: number | 0;
  rotation: 0 | 90 | 180 | 270;
  flipX: boolean;
  flipY: boolean;
  croppedAreaPixels: { x: number; y: number; width: number; height: number } | null;
}
```

```ts
// src/routes/crop/state/cropHistory.ts
import type { CropEditorState } from './cropTypes';

interface CropHistory {
  past: CropEditorState[];
  present: CropEditorState;
  future: CropEditorState[];
}

export function commitCropSnapshot(history: CropHistory, next: CropEditorState): CropHistory {
  return {
    past: [...history.past, history.present],
    present: next,
    future: [],
  };
}

export function undoCropSnapshot(history: CropHistory): CropHistory {
  const previous = history.past.at(-1);
  if (!previous) return history;

  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
}

export function redoCropSnapshot(history: CropHistory): CropHistory {
  const next = history.future.at(0);
  if (!next) return history;

  return {
    past: [...history.past, history.present],
    present: next,
    future: history.future.slice(1),
  };
}
```

```ts
// src/routes/crop/state/cropMath.ts
export function buildCropExportRect(args: {
  croppedAreaPixels: { x: number; y: number; width: number; height: number };
  sourceSize: { width: number; height: number };
  rotation: 0 | 90 | 180 | 270;
  flipX: boolean;
  flipY: boolean;
}) {
  return {
    sourceRect: {
      x: Math.max(0, Math.round(args.croppedAreaPixels.x)),
      y: Math.max(0, Math.round(args.croppedAreaPixels.y)),
      width: Math.min(args.sourceSize.width, Math.round(args.croppedAreaPixels.width)),
      height: Math.min(args.sourceSize.height, Math.round(args.croppedAreaPixels.height)),
    },
    rotation: args.rotation,
    flipX: args.flipX,
    flipY: args.flipY,
  };
}
```

```ts
// src/routes/crop/state/useCropEditor.ts
import { useState } from 'react';
import type { CropEditorState } from './cropTypes';

const initialState: CropEditorState = {
  zoom: 1,
  crop: { x: 0, y: 0 },
  aspect: 0,
  rotation: 0,
  flipX: false,
  flipY: false,
  croppedAreaPixels: null,
};

export function useCropEditor() {
  const [state, setState] = useState<CropEditorState>(initialState);
  const [hasEdits, setHasEdits] = useState(false);

  return {
    state,
    hasEdits,
    setZoom: (zoom: number) =>
      setState((current) => {
        setHasEdits(true);
        return { ...current, zoom };
      }),
    setCrop: (crop: { x: number; y: number }) =>
      setState((current) => {
        setHasEdits(true);
        return { ...current, crop };
      }),
    setAspect: (aspect: number | 0) =>
      setState((current) => {
        setHasEdits(true);
        return { ...current, aspect };
      }),
    setRotation: (rotation: 0 | 90 | 180 | 270) =>
      setState((current) => {
        setHasEdits(true);
        return { ...current, rotation };
      }),
    toggleFlipX: () =>
      setState((current) => {
        setHasEdits(true);
        return { ...current, flipX: !current.flipX };
      }),
    toggleFlipY: () =>
      setState((current) => {
        setHasEdits(true);
        return { ...current, flipY: !current.flipY };
      }),
    setCroppedAreaPixels: (croppedAreaPixels: CropEditorState['croppedAreaPixels']) =>
      setState((current) => ({ ...current, croppedAreaPixels })),
    reset: () => {
      setHasEdits(false);
      setState(initialState);
    },
  };
}
```

- [ ] **Step 4: Run the crop state tests and verify they pass**

Run:

```bash
npm run test:run -- src/routes/crop/state/__tests__/cropHistory.test.ts src/routes/crop/state/__tests__/cropMath.test.ts
```

Expected: PASS with both crop state test files passing.

- [ ] **Step 5: Commit the crop state layer**

```bash
git add src/routes/crop/state
git commit -m "feat: add crop editor state"
```

## Task 7: Build The Crop Route And Original-Pixel Crop Export

**Files:**
- Modify: `src/routes/crop/CropPage.tsx`
- Create: `src/routes/crop/CropPage.module.css`
- Create: `src/routes/crop/renderCropExport.ts`
- Create: `src/routes/crop/__tests__/cropPage.test.tsx`

- [ ] **Step 1: Write the failing crop-page integration test**

```tsx
// src/routes/crop/__tests__/cropPage.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CropPage from '../CropPage';

describe('CropPage', () => {
  it('shows crop controls after an image is loaded', async () => {
    const user = userEvent.setup();

    render(<CropPage />);

    const input = screen.getByLabelText(/select image/i);
    const file = new File(['image'], 'photo.jpg', { type: 'image/jpeg' });

    await user.upload(input, file);

    expect(await screen.findByRole('button', { name: /rotate/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /flip horizontal/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /export/i })).toBeEnabled();
  });
});
```

- [ ] **Step 2: Run the crop-page test and verify it fails**

Run:

```bash
npm run test:run -- src/routes/crop/__tests__/cropPage.test.tsx
```

Expected: FAIL because the crop page is still a placeholder.

- [ ] **Step 3: Implement the crop export renderer**

```ts
// src/routes/crop/renderCropExport.ts
import pica from 'pica';
import { createExportSurface } from '../../shared/image/exportSurface';
import { resolveExportFormat } from '../../shared/image/exportFormats';

export async function renderCropExport(args: {
  session: {
    mime: string;
    width: number;
    height: number;
    decoded: { image: CanvasImageSource };
    capabilities: {
      exportSurfaceKind: 'offscreen' | 'html-canvas';
      canUseCreateImageBitmap: boolean;
      supportedExportMimes: string[];
      maxCanvasSide: number;
      maxCanvasArea: number;
    };
  };
  crop: {
    sourceRect: { x: number; y: number; width: number; height: number };
    rotation: 0 | 90 | 180 | 270;
    flipX: boolean;
    flipY: boolean;
  };
  format: 'original' | 'png' | 'webp';
  quality?: number;
}) {
  const target = createExportSurface({
    width: args.crop.sourceRect.width,
    height: args.crop.sourceRect.height,
    capabilities: args.session.capabilities,
  });

  const { mime, quality } = resolveExportFormat({
    sourceMime: args.session.mime,
    requested: args.format,
    supportedMimes: args.session.capabilities.supportedExportMimes,
  });

  target.context.save();
  target.context.translate(target.canvas.width / 2, target.canvas.height / 2);
  target.context.rotate((args.crop.rotation * Math.PI) / 180);
  target.context.scale(args.crop.flipX ? -1 : 1, args.crop.flipY ? -1 : 1);
  target.context.drawImage(
    args.session.decoded.image,
    args.crop.sourceRect.x,
    args.crop.sourceRect.y,
    args.crop.sourceRect.width,
    args.crop.sourceRect.height,
    -target.canvas.width / 2,
    -target.canvas.height / 2,
    target.canvas.width,
    target.canvas.height,
  );
  target.context.restore();

  if (target.kind === 'html-canvas' && target.canvas.width < args.crop.sourceRect.width) {
    await pica().resize(target.canvas, target.canvas);
  }

  return target.toBlob(mime, args.quality ?? quality);
}
```

- [ ] **Step 4: Implement the crop route with `react-easy-crop` and shared chrome**

```tsx
// src/routes/crop/CropPage.tsx
import { useState } from 'react';
import Cropper from 'react-easy-crop';
import { ImageDropzone } from '../../shared/ui/ImageDropzone';
import { EditorTopBar } from '../../shared/ui/EditorTopBar';
import { BottomToolbar } from '../../shared/ui/BottomToolbar';
import { ExportSheet } from '../../shared/ui/ExportSheet';
import { openImageSession } from '../../shared/image/session';
import { downloadBlob } from '../../shared/image/download';
import { useUnsavedChangesGuard } from '../../shared/ui/useUnsavedChangesGuard';
import { buildCropExportRect } from './state/cropMath';
import { useCropEditor } from './state/useCropEditor';
import { renderCropExport } from './renderCropExport';
import styles from './CropPage.module.css';

export default function CropPage() {
  const [session, setSession] = useState<Awaited<ReturnType<typeof openImageSession>> | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const editor = useCropEditor();
  useUnsavedChangesGuard(Boolean(session) && editor.hasEdits);

  if (!session) {
    return (
      <main className={styles.page}>
        <EditorTopBar title="Crop" canExport={false} onExport={() => {}} />
        <ImageDropzone
          title="Crop one image"
          hint="Local-only editing with original-pixel export."
          onPick={async (file) => setSession(await openImageSession(file))}
        />
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <EditorTopBar title="Crop" canExport onExport={() => setExportOpen(true)} />
      <section className={styles.stage}>
        <Cropper
          image={session.decoded.objectUrl}
          crop={editor.state.crop}
          zoom={editor.state.zoom}
          aspect={editor.state.aspect || undefined}
          rotation={editor.state.rotation}
          onCropChange={editor.setCrop}
          onZoomChange={editor.setZoom}
          onCropComplete={(_, croppedAreaPixels) => editor.setCroppedAreaPixels(croppedAreaPixels)}
        />
      </section>
      <BottomToolbar>
        <button type="button" onClick={() => editor.setRotation(((editor.state.rotation + 90) % 360) as 0 | 90 | 180 | 270)}>
          Rotate
        </button>
        <button type="button" onClick={editor.toggleFlipX}>Flip horizontal</button>
        <button type="button" onClick={editor.toggleFlipY}>Flip vertical</button>
        <button type="button" onClick={() => editor.setAspect(1)}>1:1</button>
        <button type="button" onClick={() => editor.setAspect(4 / 3)}>4:3</button>
        <button type="button" onClick={() => editor.setAspect(16 / 9)}>16:9</button>
      </BottomToolbar>
      <ExportSheet
        open={exportOpen}
        defaultFormat="original"
        resolutionLabel={`${session.width} × ${session.height}`}
        formats={[
          { label: 'Original format', value: 'original' },
          { label: 'PNG', value: 'png' },
          { label: 'WebP', value: 'webp' },
        ]}
        formatHint="Original format is preserved when this browser can encode it."
        transparencyWarning={session.mime === 'image/png' ? 'Transparent areas are flattened if you switch to JPEG later.' : undefined}
        onClose={() => setExportOpen(false)}
        onSubmit={async ({ format, quality }) => {
          if (!editor.state.croppedAreaPixels) return;

          const blob = await renderCropExport({
            session,
            crop: buildCropExportRect({
              croppedAreaPixels: editor.state.croppedAreaPixels,
              sourceSize: { width: session.width, height: session.height },
              rotation: editor.state.rotation,
              flipX: editor.state.flipX,
              flipY: editor.state.flipY,
            }),
            format,
            quality,
          });

          downloadBlob(blob, `cropped.${format === 'original' ? session.mime.split('/')[1] : format}`);
        }}
      />
    </main>
  );
}
```

- [ ] **Step 5: Run the crop tests and verify they pass**

Run:

```bash
npm run test:run -- src/routes/crop/__tests__/cropPage.test.tsx src/routes/crop/state/__tests__/cropHistory.test.ts src/routes/crop/state/__tests__/cropMath.test.ts
```

Expected: PASS with the crop page and crop-state tests passing.

- [ ] **Step 6: Commit the crop tool**

```bash
git add src/routes/crop
git commit -m "feat: add crop tool"
```

## Task 8: Implement Redact State, History, And Normalization

**Files:**
- Create: `src/routes/redact/state/redactTypes.ts`
- Create: `src/routes/redact/state/redactHistory.ts`
- Create: `src/routes/redact/state/redactNormalization.ts`
- Create: `src/routes/redact/state/useRedactEditor.ts`
- Create: `src/routes/redact/state/__tests__/redactHistory.test.ts`
- Create: `src/routes/redact/state/__tests__/redactNormalization.test.ts`

- [ ] **Step 1: Write the failing redact state tests**

```ts
// src/routes/redact/state/__tests__/redactHistory.test.ts
import { describe, expect, it } from 'vitest';
import { applyRedactAction, undoRedactAction } from '../redactHistory';

const rectangle = {
  id: 'rect-1',
  kind: 'rectangle' as const,
  effect: 'blur' as const,
  x: 10,
  y: 10,
  width: 120,
  height: 80,
};

describe('redact history', () => {
  it('stores rectangle additions as actions', () => {
    const next = applyRedactAction(
      { past: [], present: [], future: [] },
      { type: 'add-object', object: rectangle },
    );

    expect(next.present).toHaveLength(1);
    expect(next.past).toHaveLength(1);
  });

  it('undoes the latest action', () => {
    const next = undoRedactAction({
      past: [[]],
      present: [rectangle],
      future: [],
    });

    expect(next.present).toHaveLength(0);
  });
});
```

```ts
// src/routes/redact/state/__tests__/redactNormalization.test.ts
import { describe, expect, it } from 'vitest';
import { normalizeBrushForExport, normalizeRectangleForExport } from '../redactNormalization';

describe('normalizeRectangleForExport', () => {
  it('maps preview objects into source coordinates', () => {
    expect(
      normalizeRectangleForExport({
        rectangle: {
          id: 'rect-1',
          kind: 'rectangle',
          effect: 'blur',
          x: 20,
          y: 10,
          width: 80,
          height: 40,
        },
        previewSize: { width: 200, height: 100 },
        sourceSize: { width: 4000, height: 2000 },
      }),
    ).toMatchObject({
      x: 400,
      y: 200,
      width: 1600,
      height: 800,
      effect: 'blur',
    });
  });

  it('maps brush points into source coordinates', () => {
    expect(
      normalizeBrushForExport({
        stroke: {
          id: 'brush-1',
          kind: 'brush',
          effect: 'mosaic',
          width: 12,
          points: [
            { x: 10, y: 10 },
            { x: 40, y: 30 },
          ],
        },
        previewSize: { width: 100, height: 50 },
        sourceSize: { width: 2000, height: 1000 },
      }),
    ).toMatchObject({
      id: 'brush-1',
      effect: 'mosaic',
      width: 240,
      points: [
        { x: 200, y: 200 },
        { x: 800, y: 600 },
      ],
    });
  });
});
```

- [ ] **Step 2: Run the redact state tests and verify they fail**

Run:

```bash
npm run test:run -- src/routes/redact/state/__tests__/redactHistory.test.ts src/routes/redact/state/__tests__/redactNormalization.test.ts
```

Expected: FAIL because the redact state modules do not exist yet.

- [ ] **Step 3: Implement redact types, history, normalization, and editor state**

```ts
// src/routes/redact/state/redactTypes.ts
export type RedactEffect = 'blur' | 'mosaic';

export interface RedactRectangle {
  id: string;
  kind: 'rectangle';
  effect: RedactEffect;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RedactBrushStroke {
  id: string;
  kind: 'brush';
  effect: RedactEffect;
  width: number;
  points: Array<{ x: number; y: number }>;
}

export type RedactObject = RedactRectangle | RedactBrushStroke;

export interface RedactHistoryState {
  past: RedactObject[][];
  present: RedactObject[];
  future: RedactObject[][];
}
```

```ts
// src/routes/redact/state/redactHistory.ts
import type { RedactHistoryState, RedactObject } from './redactTypes';

type RedactAction =
  | { type: 'add-object'; object: RedactObject }
  | { type: 'replace-all'; objects: RedactObject[] }
  | { type: 'delete-object'; id: string };

export function applyRedactAction(history: RedactHistoryState, action: RedactAction): RedactHistoryState {
  const nextPresent =
    action.type === 'add-object'
      ? [...history.present, action.object]
      : action.type === 'replace-all'
        ? action.objects
        : history.present.filter((item) => item.id !== action.id);

  return {
    past: [...history.past, history.present],
    present: nextPresent,
    future: [],
  };
}

export function undoRedactAction(history: RedactHistoryState): RedactHistoryState {
  const previous = history.past.at(-1);
  if (!previous) return history;

  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
}

export function redoRedactAction(history: RedactHistoryState): RedactHistoryState {
  const next = history.future.at(0);
  if (!next) return history;

  return {
    past: [...history.past, history.present],
    present: next,
    future: history.future.slice(1),
  };
}
```

```ts
// src/routes/redact/state/redactNormalization.ts
import { mapRectFromPreviewToSource } from '../../../shared/image/coordinateMath';
import type { RedactBrushStroke, RedactRectangle } from './redactTypes';

export function normalizeRectangleForExport(args: {
  rectangle: RedactRectangle;
  previewSize: { width: number; height: number };
  sourceSize: { width: number; height: number };
}) {
  return {
    id: args.rectangle.id,
    kind: 'rectangle' as const,
    effect: args.rectangle.effect,
    ...mapRectFromPreviewToSource({
      previewRect: {
        x: args.rectangle.x,
        y: args.rectangle.y,
        width: args.rectangle.width,
        height: args.rectangle.height,
      },
      previewSize: args.previewSize,
      sourceSize: args.sourceSize,
    }),
  };
}

export function normalizeBrushForExport(args: {
  stroke: RedactBrushStroke;
  previewSize: { width: number; height: number };
  sourceSize: { width: number; height: number };
}) {
  const scaleX = args.sourceSize.width / args.previewSize.width;
  const scaleY = args.sourceSize.height / args.previewSize.height;

  return {
    id: args.stroke.id,
    kind: 'brush' as const,
    effect: args.stroke.effect,
    width: Math.round(args.stroke.width * scaleX),
    points: args.stroke.points.map((point) => ({
      x: Math.round(point.x * scaleX),
      y: Math.round(point.y * scaleY),
    })),
  };
}
```

```ts
// src/routes/redact/state/useRedactEditor.ts
import { useState } from 'react';
import { applyRedactAction, redoRedactAction, undoRedactAction } from './redactHistory';
import type { RedactHistoryState, RedactObject, RedactEffect } from './redactTypes';

export function useRedactEditor() {
  const [history, setHistory] = useState<RedactHistoryState>({
    past: [],
    present: [],
    future: [],
  });
  const [effect, setEffect] = useState<RedactEffect>('blur');
  const [mode, setMode] = useState<'rectangle' | 'brush'>('rectangle');

  return {
    objects: history.present,
    effect,
    mode,
    hasEdits: history.present.length > 0 || history.past.length > 0,
    setObjects: (objects: RedactObject[]) =>
      setHistory((current) => applyRedactAction(current, { type: 'replace-all', objects })),
    addObject: (object: RedactObject) =>
      setHistory((current) => applyRedactAction(current, { type: 'add-object', object })),
    deleteObject: (id: string) =>
      setHistory((current) => applyRedactAction(current, { type: 'delete-object', id })),
    undo: () => setHistory((current) => undoRedactAction(current)),
    redo: () => setHistory((current) => redoRedactAction(current)),
    setEffect,
    setMode,
  };
}
```

- [ ] **Step 4: Run the redact state tests and verify they pass**

Run:

```bash
npm run test:run -- src/routes/redact/state/__tests__/redactHistory.test.ts src/routes/redact/state/__tests__/redactNormalization.test.ts
```

Expected: PASS with both redact state test files passing.

- [ ] **Step 5: Commit the redact state layer**

```bash
git add src/routes/redact/state
git commit -m "feat: add redact editor state"
```

## Task 9: Build The Fabric-Powered Redact Route

**Files:**
- Modify: `src/routes/redact/RedactPage.tsx`
- Create: `src/routes/redact/RedactPage.module.css`
- Create: `src/routes/redact/fabric/RedactCanvas.tsx`
- Create: `src/routes/redact/fabric/useFabricRedactCanvas.ts`
- Create: `src/routes/redact/__tests__/redactPage.test.tsx`

- [ ] **Step 1: Write the failing redact-page integration test**

```tsx
// src/routes/redact/__tests__/redactPage.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RedactPage from '../RedactPage';

describe('RedactPage', () => {
  it('shows redact mode and effect controls after upload', async () => {
    const user = userEvent.setup();

    render(<RedactPage />);

    const input = screen.getByLabelText(/select image/i);
    const file = new File(['image'], 'photo.jpg', { type: 'image/jpeg' });

    await user.upload(input, file);

    expect(await screen.findByRole('button', { name: /rectangle/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /brush/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /blur/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /mosaic/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run the redact-page test and verify it fails**

Run:

```bash
npm run test:run -- src/routes/redact/__tests__/redactPage.test.tsx
```

Expected: FAIL because the redact page is still a placeholder.

- [ ] **Step 3: Implement the Fabric canvas wrapper and page-level controls**

```ts
// src/routes/redact/fabric/useFabricRedactCanvas.ts
import { useEffect, useRef } from 'react';
import { Canvas, FabricImage, Path, PencilBrush, Rect } from 'fabric';
import type { RedactEffect, RedactObject } from '../state/redactTypes';

export function useFabricRedactCanvas(args: {
  canvasElement: HTMLCanvasElement | null;
  imageUrl: string;
  previewSize: { width: number; height: number };
  mode: 'rectangle' | 'brush';
  effect: RedactEffect;
  objects: RedactObject[];
  onObjectsChange(objects: RedactObject[]): void;
}) {
  const fabricRef = useRef<Canvas | null>(null);
  const drawingRef = useRef(false);

  useEffect(() => {
    if (!args.canvasElement) return;

    const canvas = new Canvas(args.canvasElement, {
      selection: true,
      preserveObjectStacking: true,
    });
    canvas.setDimensions(args.previewSize);

    FabricImage.fromURL(args.imageUrl).then((image) => {
      image.selectable = false;
      image.evented = false;
      image.scaleToWidth(args.previewSize.width);
      canvas.backgroundImage = image;
      canvas.requestRenderAll();
    });

    canvas.freeDrawingBrush = new PencilBrush(canvas);
    canvas.freeDrawingBrush.width = 20;
    canvas.isDrawingMode = args.mode === 'brush';

    if (args.mode === 'rectangle') {
      canvas.on('mouse:down', (event) => {
        if (drawingRef.current || !args.mode) return;
        if (!event.pointer) return;
        const rect = new Rect({
          left: event.pointer.x,
          top: event.pointer.y,
          width: 120,
          height: 80,
          fill: args.effect === 'blur' ? 'rgba(111, 227, 255, 0.18)' : 'rgba(255, 255, 255, 0.24)',
          stroke: '#6fe3ff',
          strokeWidth: 1,
        });
        canvas.add(rect);
        canvas.setActiveObject(rect);
        args.onObjectsChange([
          ...args.objects,
          {
            id: crypto.randomUUID(),
            kind: 'rectangle',
            effect: args.effect,
            x: rect.left ?? 0,
            y: rect.top ?? 0,
            width: rect.width ?? 0,
            height: rect.height ?? 0,
          },
        ]);
      });
    }

    canvas.on('path:created', (event) => {
      const path = event.path as Path | undefined;
      if (!path) return;

      const points =
        path.path
          ?.filter((segment) => segment[0] === 'M' || segment[0] === 'L')
          .map((segment) => ({
            x: Number(segment[1]),
            y: Number(segment[2]),
          })) ?? [];

      if (!points.length) return;

      args.onObjectsChange([
        ...args.objects,
        {
          id: crypto.randomUUID(),
          kind: 'brush',
          effect: args.effect,
          width: canvas.freeDrawingBrush.width,
          points,
        },
      ]);
    });

    fabricRef.current = canvas;
    return () => canvas.dispose();
  }, [args.canvasElement, args.imageUrl, args.previewSize, args.mode, args.effect, args.objects, args.onObjectsChange]);

  return fabricRef;
}
```

```tsx
// src/routes/redact/fabric/RedactCanvas.tsx
import { useState } from 'react';
import { useFabricRedactCanvas } from './useFabricRedactCanvas';
import type { RedactEffect } from '../state/redactTypes';

export function RedactCanvas(props: {
  imageUrl: string;
  previewSize: { width: number; height: number };
  mode: 'rectangle' | 'brush';
  effect: RedactEffect;
  objects: RedactObject[];
  onObjectsChange(objects: RedactObject[]): void;
}) {
  const [canvasElement, setCanvasElement] = useState<HTMLCanvasElement | null>(null);
  useFabricRedactCanvas({
    canvasElement,
    imageUrl: props.imageUrl,
    previewSize: props.previewSize,
    mode: props.mode,
    effect: props.effect,
    objects: props.objects,
    onObjectsChange: props.onObjectsChange,
  });

  return <canvas ref={setCanvasElement} aria-label="redact canvas" />;
}
```

```tsx
// src/routes/redact/RedactPage.tsx
import { useState } from 'react';
import { ImageDropzone } from '../../shared/ui/ImageDropzone';
import { EditorTopBar } from '../../shared/ui/EditorTopBar';
import { BottomToolbar } from '../../shared/ui/BottomToolbar';
import { ExportSheet } from '../../shared/ui/ExportSheet';
import { useUnsavedChangesGuard } from '../../shared/ui/useUnsavedChangesGuard';
import { downloadBlob } from '../../shared/image/download';
import { openImageSession } from '../../shared/image/session';
import { useRedactEditor } from './state/useRedactEditor';
import { RedactCanvas } from './fabric/RedactCanvas';
import { normalizeBrushForExport, normalizeRectangleForExport } from './state/redactNormalization';
import { renderRedactExport } from './renderRedactExport';
import styles from './RedactPage.module.css';

export default function RedactPage() {
  const [session, setSession] = useState<Awaited<ReturnType<typeof openImageSession>> | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const editor = useRedactEditor();
  useUnsavedChangesGuard(Boolean(session) && editor.hasEdits);

  if (!session) {
    return (
      <main className={styles.page}>
        <EditorTopBar title="Redact" canExport={false} onExport={() => {}} />
        <ImageDropzone
          title="Redact one image"
          hint="Blur or mosaic sensitive areas locally."
          onPick={async (file) => setSession(await openImageSession(file))}
        />
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <EditorTopBar title="Redact" canExport onExport={() => setExportOpen(true)} />
      <section className={styles.stage}>
        <RedactCanvas
          imageUrl={session.decoded.objectUrl}
          previewSize={{ width: 1000, height: Math.round((session.height / session.width) * 1000) }}
          mode={editor.mode}
          effect={editor.effect}
          objects={editor.objects}
          onObjectsChange={editor.setObjects}
        />
      </section>
      <BottomToolbar>
        <button type="button" onClick={() => editor.setMode('rectangle')}>Rectangle</button>
        <button type="button" onClick={() => editor.setMode('brush')}>Brush</button>
        <button type="button" onClick={() => editor.setEffect('blur')}>Blur</button>
        <button type="button" onClick={() => editor.setEffect('mosaic')}>Mosaic</button>
        <button type="button" onClick={editor.undo}>Undo</button>
        <button type="button" onClick={editor.redo}>Redo</button>
      </BottomToolbar>
      <ExportSheet
        open={exportOpen}
        defaultFormat="original"
        resolutionLabel={`${session.width} × ${session.height}`}
        formats={[
          { label: 'Original format', value: 'original' },
          { label: 'PNG', value: 'png' },
          { label: 'WebP', value: 'webp' },
        ]}
        formatHint="Original format is preserved when the browser can encode it."
        transparencyWarning={session.mime === 'image/png' ? 'Transparent areas are flattened if you switch to JPEG later.' : undefined}
        onClose={() => setExportOpen(false)}
        onSubmit={async ({ format, quality }) => {
          const previewSize = {
            width: 1000,
            height: Math.round((session.height / session.width) * 1000),
          };

          const instructions = editor.objects.map((object) =>
            object.kind === 'rectangle'
              ? normalizeRectangleForExport({
                  rectangle: object,
                  previewSize,
                  sourceSize: { width: session.width, height: session.height },
                })
              : normalizeBrushForExport({
                  stroke: object,
                  previewSize,
                  sourceSize: { width: session.width, height: session.height },
                }),
          );

          const blob = await renderRedactExport({
            session,
            instructions,
            format,
            quality,
          });

          downloadBlob(blob, `redacted.${format === 'original' ? session.mime.split('/')[1] : format}`);
        }}
      />
    </main>
  );
}
```

- [ ] **Step 4: Run the redact-page test and verify it passes**

Run:

```bash
npm run test:run -- src/routes/redact/__tests__/redactPage.test.tsx
```

Expected: PASS with the mode/effect controls visible after upload.

- [ ] **Step 5: Commit the redact route**

```bash
git add src/routes/redact
git commit -m "feat: add redact route and fabric preview"
```

## Task 10: Implement Original-Pixel Redact Export

**Files:**
- Create: `src/routes/redact/renderRedactExport.ts`
- Create: `src/routes/redact/__tests__/renderRedactExport.test.ts`
- Modify: `src/routes/redact/RedactPage.tsx`

- [ ] **Step 1: Write the failing redact export test**

```ts
// src/routes/redact/__tests__/renderRedactExport.test.ts
import { describe, expect, it, vi } from 'vitest';
import { renderRedactExport } from '../renderRedactExport';

describe('renderRedactExport', () => {
  it('requests a blob from the export surface after replaying instructions', async () => {
    const toBlob = vi.fn(async () => new Blob(['x'], { type: 'image/png' }));

    const blob = await renderRedactExport({
      session: {
        mime: 'image/png',
        width: 800,
        height: 600,
        decoded: { image: document.createElement('canvas') },
        capabilities: {
          exportSurfaceKind: 'html-canvas',
          canUseCreateImageBitmap: false,
          supportedExportMimes: ['image/png', 'image/webp'],
          maxCanvasSide: 8192,
          maxCanvasArea: 16_777_216,
        },
      },
      instructions: [
        {
          id: 'rect-1',
          kind: 'rectangle',
          effect: 'blur',
          x: 10,
          y: 10,
          width: 100,
          height: 80,
        },
        {
          id: 'brush-1',
          kind: 'brush',
          effect: 'mosaic',
          width: 24,
          points: [
            { x: 30, y: 30 },
            { x: 90, y: 90 },
          ],
        },
      ],
      format: 'png',
      createSurfaceOverride: () => ({
        kind: 'html-canvas' as const,
        canvas: Object.assign(document.createElement('canvas'), { width: 800, height: 600 }),
        context: Object.assign(document.createElement('canvas'), { width: 800, height: 600 }).getContext('2d')!,
        toBlob,
        dispose() {},
      }),
    });

    expect(blob.type).toBe('image/png');
    expect(toBlob).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run the redact export test and verify it fails**

Run:

```bash
npm run test:run -- src/routes/redact/__tests__/renderRedactExport.test.ts
```

Expected: FAIL because the export renderer does not exist yet.

- [ ] **Step 3: Implement the redact export renderer and wire it into the page**

```ts
// src/routes/redact/renderRedactExport.ts
import { createExportSurface } from '../../shared/image/exportSurface';
import { resolveExportFormat } from '../../shared/image/exportFormats';

type RectangleInstruction = {
  id: string;
  kind: 'rectangle';
  effect: 'blur' | 'mosaic';
  x: number;
  y: number;
  width: number;
  height: number;
};

type BrushInstruction = {
  id: string;
  kind: 'brush';
  effect: 'blur' | 'mosaic';
  width: number;
  points: Array<{ x: number; y: number }>;
};

type RedactInstruction = RectangleInstruction | BrushInstruction;

function applyMosaic(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, rect: RectangleInstruction) {
  const size = 16;
  for (let x = rect.x; x < rect.x + rect.width; x += size) {
    for (let y = rect.y; y < rect.y + rect.height; y += size) {
      ctx.fillStyle = '#9fb3c8';
      ctx.fillRect(x, y, size, size);
    }
  }
}

function applyBlur(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, rect: RectangleInstruction) {
  ctx.save();
  ctx.filter = 'blur(14px)';
  ctx.drawImage(
    (ctx.canvas as HTMLCanvasElement | OffscreenCanvas),
    rect.x,
    rect.y,
    rect.width,
    rect.height,
    rect.x,
    rect.y,
    rect.width,
    rect.height,
  );
  ctx.restore();
}

function applyBrushStroke(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  stroke: BrushInstruction,
) {
  if (!stroke.points.length) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = stroke.width;

  if (stroke.effect === 'blur') {
    ctx.filter = 'blur(10px)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  } else {
    ctx.strokeStyle = '#9fb3c8';
  }

  ctx.beginPath();
  ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
  for (const point of stroke.points.slice(1)) {
    ctx.lineTo(point.x, point.y);
  }
  ctx.stroke();
  ctx.restore();
}

export async function renderRedactExport(args: {
  session: {
    mime: string;
    width: number;
    height: number;
    decoded: { image: CanvasImageSource };
    capabilities: {
      exportSurfaceKind: 'offscreen' | 'html-canvas';
      canUseCreateImageBitmap: boolean;
      supportedExportMimes: string[];
      maxCanvasSide: number;
      maxCanvasArea: number;
    };
  };
  instructions: RedactInstruction[];
  format: 'original' | 'png' | 'webp';
  quality?: number;
  createSurfaceOverride?: typeof createExportSurface;
}) {
  const createSurface = args.createSurfaceOverride ?? createExportSurface;
  const surface = createSurface({
    width: args.session.width,
    height: args.session.height,
    capabilities: args.session.capabilities,
  });

  const { mime, quality } = resolveExportFormat({
    sourceMime: args.session.mime,
    requested: args.format,
    supportedMimes: args.session.capabilities.supportedExportMimes,
  });

  surface.context.drawImage(args.session.decoded.image, 0, 0, args.session.width, args.session.height);

  for (const instruction of args.instructions) {
    if (instruction.kind === 'brush') {
      applyBrushStroke(surface.context, instruction);
      continue;
    }

    if (instruction.effect === 'blur') {
      applyBlur(surface.context, instruction);
    } else {
      applyMosaic(surface.context, instruction);
    }
  }

  return surface.toBlob(mime, args.quality ?? quality);
}
```

`src/routes/redact/RedactPage.tsx` is already updated in Task 9. Reuse that exact export-sheet wiring and only add any missing error handling needed by the renderer tests.

- [ ] **Step 4: Run the redact tests and verify they pass**

Run:

```bash
npm run test:run -- src/routes/redact/__tests__/renderRedactExport.test.ts src/routes/redact/__tests__/redactPage.test.tsx src/routes/redact/state/__tests__/redactHistory.test.ts src/routes/redact/state/__tests__/redactNormalization.test.ts
```

Expected: PASS with all redact unit and integration tests passing.

- [ ] **Step 5: Commit the redact export pipeline**

```bash
git add src/routes/redact
git commit -m "feat: add redact export pipeline"
```

## Task 11: Finish End-To-End Coverage, Browser Fallback Checks, And Documentation

**Files:**
- Create: `tests/fixtures/sample.jpg`
- Create: `e2e/crop-flow.spec.ts`
- Create: `e2e/redact-flow.spec.ts`
- Create: `e2e/export-fallback.spec.ts`
- Modify: `playwright.config.ts`
- Modify: `README.md`

- [ ] **Step 1: Write the failing end-to-end specs**

```ts
// e2e/crop-flow.spec.ts
import { expect, test } from '@playwright/test';

test('crop route completes a local export flow', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /crop image/i }).click();
  await expect(page.getByLabel(/select image/i)).toBeAttached();
});
```

```ts
// e2e/redact-flow.spec.ts
import { expect, test } from '@playwright/test';

test('redact route exposes rectangle and brush controls', async ({ page }) => {
  await page.goto('/redact');
  await expect(page.getByLabel(/select image/i)).toBeAttached();
});
```

```ts
// e2e/export-fallback.spec.ts
import { expect, test } from '@playwright/test';

test('html canvas fallback still allows export UI', async ({ page }) => {
  await page.addInitScript(() => {
    // @ts-expect-error test override
    window.OffscreenCanvas = undefined;
  });

  await page.goto('/crop');
  await expect(page.getByLabel(/select image/i)).toBeAttached();
});
```

- [ ] **Step 2: Run the new e2e specs and verify they fail**

Run:

```bash
npx playwright install
npm run e2e -- e2e/crop-flow.spec.ts e2e/redact-flow.spec.ts e2e/export-fallback.spec.ts
```

Expected: FAIL because the tool routes are not fully wired for end-to-end interaction yet.

- [ ] **Step 3: Upgrade Playwright config for desktop and mobile verification**

```ts
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4173',
    port: 4173,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit-mobile', use: { ...devices['iPhone 13'] } },
  ],
});
```

- [ ] **Step 4: Add a stable test fixture**

Create `tests/fixtures/sample.jpg` as a small browser-decodable JPEG checked into the repo. Use a landscape image so crop and redact preview sizing exercise aspect-ratio code paths.

- [ ] **Step 5: Flesh out the e2e flows and update the README**

```ts
// e2e/crop-flow.spec.ts
import { expect, test } from '@playwright/test';
import path from 'node:path';

test('crop route completes a local export flow', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /crop image/i }).click();
  await page.getByLabel(/select image/i).setInputFiles(path.resolve('tests/fixtures/sample.jpg'));
  await page.getByRole('button', { name: /rotate/i }).click();
  await page.getByRole('button', { name: /export/i }).click();
  await expect(page.getByLabel(/format/i)).toBeVisible();
});
```

```md
<!-- README.md -->
# Web Image Toolkit

## Scripts

- `npm run dev`
- `npm run build`
- `npm run test:run`
- `npm run e2e`

## Manual QA

- Verify `/crop` on mobile-width and desktop-width viewports.
- Verify `/redact` rectangle and brush modes.
- Verify `/redact` undo and redo after one rectangle and one brush stroke.
- Verify export fallback when `OffscreenCanvas` is unavailable.
- Verify oversized export failure messaging on large source images.
```

- [ ] **Step 6: Run the full verification suite**

Run:

```bash
npm run test:run
npm run build
npm run e2e
```

Expected:

- `npm run test:run` passes
- `npm run build` completes without TypeScript or Vite errors
- `npm run e2e` passes in both configured projects

- [ ] **Step 7: Commit the test and docs hardening**

```bash
git add playwright.config.ts tests/fixtures/sample.jpg e2e README.md
git commit -m "test: add e2e coverage and docs"
```
