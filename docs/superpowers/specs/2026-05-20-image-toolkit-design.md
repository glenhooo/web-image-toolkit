# Web Image Toolkit Design

Date: 2026-05-20

## Overview

Build a mobile-friendly web app for local image editing with two independent tools:

- `/crop` for precision cropping
- `/redact` for image redaction with blur as the default effect and mosaic as a selectable alternative

The product is a small platform rather than a single-purpose page. Each tool has its own route, its own upload flow, and its own editor behavior. Both tools share the same image loading, preview scaling, capability detection, and export pipeline.

The product must keep image quality as high as the browser allows, avoid unnecessary recompression, and keep interactive performance strong on mobile devices.

## Goals

- Pure front-end, local-only image processing
- Route-first tool entry model with separate subpaths per tool
- Modern minimal UI with a crisp, technical visual direction
- Mobile-first layout that remains usable on desktop
- High-quality export based on original image pixels rather than preview pixels
- Blur and mosaic redaction with rectangle and freehand input
- Strong performance discipline: lightweight runtime, route-based code splitting, efficient canvas usage

## Non-Goals

- Server-side processing
- Multi-image or batch workflows
- Tool chaining between `/crop` and `/redact`
- HEIC, HEIF, TIFF, AVIF, or other non-native browser decode formats in v1
- Advanced photo editing beyond crop and redaction
- Fine-grained freehand stroke node editing
- Full PSD-style layer editing

## Confirmed Product Decisions

- Product shape: platform-style image toolkit
- Processing model: pure front-end local processing
- Redaction modes: rectangle and freehand brush
- Redaction default effect: blur
- Export model: professional export options
- Canvas architecture: display surface plus export surface
- Export surface: use `OffscreenCanvas` when available, otherwise fall back to hidden standard canvas
- Mobile support target: broad modern support, including fallback for browsers without `OffscreenCanvas`
- Input formats: native browser-decodable formats only
- Crop scope: free crop, aspect presets, 90-degree rotation, horizontal flip, vertical flip
- Redaction effects: blur and mosaic only
- Workflow scope: single-image editing only
- Front-end stack: React + Vite
- Tool relationship: separate routes with shared editing core
- Tool chaining: not supported in v1
- Home structure: light introduction plus tool entry cards
- Home layout direction: route-first tool hub
- Editor layout direction: fixed bottom toolbar on mobile
- Visual direction: crisp technical minimal
- Redaction edit model: semi-editable
  - rectangles remain selectable and editable
  - brush strokes support undo, redo, and whole-stroke deletion, but not detailed point editing

## Information Architecture

### Routes

- `/`
  - Home page
  - Short product explanation
  - Tool entry cards for `/crop` and `/redact`
- `/crop`
  - Standalone crop tool
- `/redact`
  - Standalone redact tool
- `*`
  - Minimal not-found page with a return-to-home action

### Page Structure

#### Home

- Compact hero introducing local processing and export quality
- Two primary route cards:
  - Crop
  - Redact
- Short trust/value section:
  - local only
  - high-quality export
  - mobile-friendly

This page should feel like a launcher, not a marketing site.

#### Tool Pages

- Top bar
  - back to home
  - tool title
  - export action
- Main preview area
  - dominant image stage
  - upload state when empty
  - editor state after image load
- Fixed bottom toolbar
  - primary editing controls
  - context-specific controls for the current tool
- Optional secondary sheets or panels for advanced settings

Desktop uses the same information hierarchy, with more horizontal space for controls. The product should not fork into separate mobile and desktop concepts.

## UX and Visual Direction

### Visual Language

- Crisp technical minimal
- Calm, cool-toned palette
- High contrast between active controls and neutral panels
- Avoid default generic SaaS styling
- Keep visual noise low so the image remains primary

### Typography

- Use a distinctive modern sans for headings, such as `Space Grotesk`
- Use a clean UI sans for controls and body, such as `IBM Plex Sans` or `Manrope`
- Headings should feel engineered rather than editorial

### Motion

- Small route transitions only
- Subtle panel and control state motion
- No heavy animation in editor interactions

### Mobile Behavior

- Bottom toolbar always reachable by thumb
- Export button always available in top bar
- Controls must remain legible on narrow widths without nested toolbars
- Gestures must not conflict with page scroll once the editor is active

## Technical Stack

- React with TypeScript
- Vite for build tooling
- `react-router-dom` for route management
- `react-easy-crop` for crop interactions
- `fabric.js` for redact interactions
- `pica` for high-quality downscale paths when the chosen export dimensions are smaller than the source dimensions
- Plain CSS modules or co-located CSS with CSS custom properties
  - no CSS-in-JS runtime in v1
- Vitest + React Testing Library for unit/integration testing
- Playwright for end-to-end coverage

## High-Level Architecture

The app splits into three layers:

1. Route/UI shell
2. Tool-specific interaction layer
3. Shared image core

### Route/UI Shell

Responsibilities:

- route definitions
- code-splitting boundaries
- page chrome
- upload entry states
- export dialogs
- error toasts and warnings

### Tool-Specific Interaction Layer

`/crop` responsibilities:

- crop viewport state
- aspect ratio presets
- rotate 90 degrees
- horizontal and vertical flip
- commit crop transform state

`/redact` responsibilities:

- editable rectangle redactions
- freehand brush stroke capture
- object selection and deletion
- blur and mosaic settings
- interaction mode switching

### Shared Image Core

Responsibilities:

- file acceptance and validation
- decode pipeline
- EXIF orientation normalization
- preview surface setup
- export surface setup
- browser capability checks
- coordinate transform utilities
- export rendering
- blob generation
- cleanup

## Shared Image Core Design

### Core Principle

Never export from the preview surface. The preview surface is for interaction only. Export always re-renders from original pixel data plus normalized tool instructions.

### Image Session Model

Each tool creates a session from one source asset:

- original file
- MIME type
- original width and height
- normalized orientation metadata
- decoded image resource
- preview scale data
- export capability data

The source image should be normalized to a consistent orientation model before tool logic consumes it.

### Display Surface

The display surface is sized for the current viewport and device pixel ratio. It should prioritize smooth interaction and low memory pressure.

Rules:

- size to visible container, not original image dimensions
- cap preview device pixel ratio if needed to avoid waste on very dense screens
- redraw on demand, not continuously

### Export Surface

The export surface is an abstraction with two implementations:

- `OffscreenCanvas` implementation when supported
- hidden standard canvas implementation when not supported

Rules:

- target original output pixels, not preview pixels
- run the final crop, rotation, flip, blur, and mosaic work here
- return `Blob`, never base64

### Capability Detection

At startup and again on first export, detect:

- `OffscreenCanvas` support
- `createImageBitmap` support
- approximate maximum safe canvas size
- output MIME support for requested export format

If export surface size exceeds the detected safe limit:

- block export
- explain the device/browser limitation
- suggest using a desktop browser or smaller output choice if available

v1 does not implement tiled export. That is an intentional scope cut.

### Coordinate System

All tool instructions must resolve to original-image coordinates.

This is required so that:

- preview zoom does not affect export quality
- fabric object scaling does not introduce output ambiguity
- crop and redact tools can share the same exporter contract

## Export Pipeline

### Export Options

Provide these export modes:

- original format preferred
- PNG lossless
- WebP high quality

The export UI also exposes:

- quality slider where the chosen format supports it
- output resolution display
- file format explanation
- transparency behavior warning when relevant

### Export Flow

1. Validate current browser capability and target canvas dimensions
2. Create export surface
3. Apply normalized transforms
4. Render source pixels
5. Apply tool-specific operations
6. Encode to target blob
7. Trigger browser download
8. Release temporary resources

### Format Rules

- If the source format is supported for output, `original format preferred` keeps that format
- If not, fall back to PNG
- JPEG quality defaults to high quality
- WebP defaults to high quality
- PNG has no quality slider

## Crop Tool Design

### Interaction Model

`/crop` uses a purpose-built crop interaction rather than a generic object editor.

Features:

- drag to reposition image within crop frame
- pinch or scroll to zoom
- aspect presets:
  - free
  - 1:1
  - 4:3
  - 16:9
- rotate in 90-degree increments
- horizontal flip
- vertical flip
- reset action

### State Model

Crop state contains:

- zoom
- crop offset
- aspect ratio
- rotation
- flip X
- flip Y

This state is converted into original-pixel render instructions during export.

### History Behavior

Crop uses lightweight undo and redo with commit-on-interaction-end behavior.

Examples:

- dragging commits when gesture ends
- zoom commits when interaction ends
- rotate and flip commit immediately

This avoids flooding history with every pointer move.

## Redact Tool Design

### Effects

- blur
- mosaic

Blur is the default effect.

### Input Modes

- rectangle
- brush

### Semi-Editable Rules

Rectangle redactions:

- selectable
- movable
- resizable
- deletable
- effect switchable between blur and mosaic

Brush strokes:

- captured as discrete strokes
- undoable and redoable by stroke
- deletable as a whole stroke after selection from history or last-action targeting
- not point-editable in v1

### Fabric Responsibilities

`fabric.js` handles preview-layer interaction for:

- rectangle creation
- selection boxes
- drag and resize controls
- brush capture
- object delete actions

`fabric.js` does not define final export quality. It is a preview/editor orchestration layer only.

### Export Contract

Each redact operation becomes a normalized instruction:

- type: rectangle or brush
- effect: blur or mosaic
- bounds or point list
- stroke width where relevant

The exporter replays these instructions on the export surface in original-image coordinates.

### History Behavior

Redact history is action-based:

- add rectangle
- move rectangle
- resize rectangle
- delete rectangle
- add brush stroke
- delete brush stroke
- effect change

Brush strokes commit once per stroke, not per point.

## Performance Strategy

### Loading and Decode

- Validate files before decode
- Use `createImageBitmap` when available
- Keep one decoded source resource per session
- Revoke object URLs and dispose resources on replace/unmount

### Rendering

- Keep preview and export paths separate
- Redraw only on state change
- Use `requestAnimationFrame` for brush and preview updates where needed
- Throttle freehand point capture enough to avoid runaway object size on mobile

### Bundling

- Route-level code splitting
- Lazy-load `fabric.js` only for `/redact`
- Lazy-load crop tool code only for `/crop`
- Keep home route extremely light

### Memory Discipline

- Single image per session
- No persistent multi-step asset cache in v1
- Hard-fail safely when target export size exceeds browser capability

## Error Handling

### Upload Errors

- unsupported file type
- decode failure
- zero-size or corrupt image

Show a clear inline message and allow retry without reloading the page.

### Browser Capability Warnings

- `OffscreenCanvas` unavailable: continue with fallback path, no blocking warning
- export format unsupported: explain and fall back to a supported format
- target canvas too large: block export and show limitation guidance

### Editing Errors

- guard against invalid crop state
- guard against empty redact export when no image exists
- handle failed blob generation gracefully

### Navigation Safety

If the user has active edits, warn before route leave or page refresh.

## Accessibility

- Keyboard-accessible primary actions
- Visible focus states
- Buttons must have explicit labels
- Upload state and export progress should expose text feedback
- Gestural interactions are primary, but not the only path to essential actions where practical

## Suggested Module Boundaries

This is the intended code organization direction, not a final file list:

- app shell and routing
- home page route
- crop route
- redact route
- shared uploader
- shared export dialog
- shared capability service
- shared image decode service
- shared coordinate math utilities
- shared export renderer
- crop state/hooks
- redact state/hooks

The key boundary rule is that tool UIs should not directly own low-level export logic.

## Testing Strategy

### Unit Tests

- capability detection
- coordinate transform math
- export option resolution
- crop transform normalization
- redact instruction normalization

### Integration Tests

- upload flow per route
- crop state changes update preview state
- redact object actions update history and current state
- export dialog options map to correct renderer settings

### End-to-End Tests

- home to `/crop` full flow
- home to `/redact` full flow
- successful export in supported format
- fallback export path when `OffscreenCanvas` is unavailable
- failure message when image exceeds safe canvas limits

### Manual Verification Matrix

- Chrome desktop
- Safari desktop
- iPhone Safari on iOS 16.4+
- iPhone Safari on iOS 17+
- Android Chrome

## Acceptance Criteria

- User can open `/crop`, upload one image, crop it, rotate and flip it, then export locally
- User can open `/redact`, upload one image, place rectangle blur or mosaic regions, add brush blur or mosaic strokes, undo and redo actions, then export locally
- Exports are rendered from original-image coordinates rather than preview surface pixels
- Browsers without `OffscreenCanvas` still function through the fallback export path
- The app remains usable on common phone widths without horizontal overflow or hidden critical actions
- Large-image export failures fail explicitly with user-facing guidance rather than silent corruption or crashes

## Risks and Deferred Work

### Known Risks

- Very large images on iOS may exceed safe canvas size limits
- `fabric.js` preview state and normalized export instructions must remain tightly synchronized
- Freehand redaction on lower-end phones may need aggressive point throttling

### Deferred Beyond v1

- tiled export for huge images
- HEIC input
- batch workflows
- tool chaining
- additional tools such as compress, convert, or watermark
- persistence across reloads

## Implementation Direction

The implementation should start with the shared image core and route shell, then add `/crop`, then `/redact`, then export controls and cross-browser hardening.
