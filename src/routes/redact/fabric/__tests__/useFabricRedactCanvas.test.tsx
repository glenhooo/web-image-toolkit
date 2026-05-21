import { act, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, vi } from 'vitest';
import type { RedactObject } from '../../state/redactTypes';
import { useFabricRedactCanvas } from '../useFabricRedactCanvas';

const { canvases, polylines, rects } = vi.hoisted(() => ({
  canvases: [] as Array<{
    objects: unknown[];
    handlers: Record<string, (event: unknown) => void>;
    add: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
    getObjects: ReturnType<typeof vi.fn>;
    getPointer: ReturnType<typeof vi.fn>;
    on: ReturnType<typeof vi.fn>;
    off: ReturnType<typeof vi.fn>;
    setDimensions: ReturnType<typeof vi.fn>;
    setActiveObject: ReturnType<typeof vi.fn>;
    requestRenderAll: ReturnType<typeof vi.fn>;
    dispose: ReturnType<typeof vi.fn>;
    emit: (eventName: string, event: unknown) => void;
    backgroundImage?: unknown;
    defaultCursor?: string;
    hoverCursor?: string;
    selection?: boolean;
  }>,
  polylines: [] as Array<{
    points: Array<{ x: number; y: number }>;
    setBoundingBox: ReturnType<typeof vi.fn>;
  }>,
  rects: [] as Array<{
    width?: number;
    height?: number;
    left?: number;
    top?: number;
    set: ReturnType<typeof vi.fn>;
  }>
}));

vi.mock('fabric', () => {
  class FakeFabricObject {
    data?: unknown;
    width?: number;
    height?: number;
    left?: number;
    top?: number;
    scaleX = 1;
    scaleY = 1;
    selectable?: boolean;
    evented?: boolean;

    constructor(options: Record<string, unknown> = {}) {
      Object.assign(this, options);
    }

    set = vi.fn((options: Record<string, unknown>) => {
      Object.assign(this, options);
      return this;
    });

    setCoords = vi.fn();
  }

  class Rect extends FakeFabricObject {
    constructor(options: Record<string, unknown>) {
      super(options);
      rects.push(this);
    }
  }

  class Polyline extends FakeFabricObject {
    points: Array<{ x: number; y: number }>;
    setBoundingBox: ReturnType<typeof vi.fn>;

    constructor(points: Array<{ x: number; y: number }>, options: Record<string, unknown>) {
      super(options);
      this.points = points;
      this.setBoundingBox = vi.fn();
      polylines.push(this);
    }
  }

  class FabricImage extends FakeFabricObject {
    constructor(_imageElement: HTMLImageElement, options: Record<string, unknown>) {
      super(options);
    }
  }

  class Canvas {
    objects: unknown[] = [];
    handlers: Record<string, (event: unknown) => void> = {};
    backgroundImage?: unknown;
    defaultCursor?: string;
    hoverCursor?: string;
    selection?: boolean;

    constructor(_canvasElement: HTMLCanvasElement, options: { selection?: boolean }) {
      this.selection = options.selection;
      canvases.push(this);
    }

    setDimensions = vi.fn();
    setActiveObject = vi.fn();
    requestRenderAll = vi.fn();
    dispose = vi.fn();

    add = vi.fn((...objects: unknown[]) => {
      this.objects.push(...objects);
      return this;
    });

    remove = vi.fn((...objects: unknown[]) => {
      this.objects = this.objects.filter((object) => !objects.includes(object));
      return this;
    });

    getObjects = vi.fn(() => this.objects);

    getPointer = vi.fn((event: { point: { x: number; y: number } }) => event.point);

    on = vi.fn((eventName: string, handler: (event: unknown) => void) => {
      this.handlers[eventName] = handler;
      return this;
    });

    off = vi.fn((eventName: string) => {
      delete this.handlers[eventName];
      return this;
    });

    emit(eventName: string, event: unknown) {
      this.handlers[eventName]?.(event);
    }
  }

  return {
    Canvas,
    FabricImage,
    Polyline,
    Rect
  };
});

function pointerEvent(x: number, y: number) {
  return {
    e: {
      point: { x, y },
      preventDefault: vi.fn()
    }
  };
}

function TestHarness({ mode }: { mode: 'rectangle' | 'brush' }) {
  const [canvasElement, setCanvasElement] = useState<HTMLCanvasElement | null>(null);
  const [objects, setObjects] = useState<RedactObject[]>([]);

  useFabricRedactCanvas({
    canvasElement,
    imageElement: document.createElement('img'),
    sourceSize: { width: 400, height: 300 },
    previewSize: { width: 400, height: 300 },
    mode,
    effect: 'blur',
    objects,
    onObjectsChange: setObjects
  });

  return (
    <>
      <canvas ref={setCanvasElement} />
      <output aria-label="Objects">{JSON.stringify(objects)}</output>
    </>
  );
}

async function getReadyCanvas() {
  await waitFor(() => {
    expect(canvases[0]?.handlers['mouse:down']).toBeDefined();
  });

  return canvases[0];
}

function getRenderedObjects(): RedactObject[] {
  return JSON.parse(screen.getByLabelText('Objects').textContent ?? '[]') as RedactObject[];
}

beforeEach(() => {
  canvases.length = 0;
  polylines.length = 0;
  rects.length = 0;
});

describe('useFabricRedactCanvas', () => {
  it('redraws click-created rectangles from the default canonical size', async () => {
    render(<TestHarness mode="rectangle" />);
    const canvas = await getReadyCanvas();

    act(() => {
      canvas.emit('mouse:down', pointerEvent(20, 30));
      canvas.emit('mouse:up', pointerEvent(20, 30));
    });

    await waitFor(() => {
      const objects = getRenderedObjects();
      expect(objects).toHaveLength(1);
      expect(objects[0]).toMatchObject({
        kind: 'rectangle',
        x: 20,
        y: 30,
        width: 180,
        height: 112
      });
    });

    await waitFor(() => {
      expect(canvas.objects[0]).toMatchObject({
        width: 180,
        height: 112,
        left: 20,
        top: 30
      });
    });
  });

  it('updates brush bounding boxes while redrawing committed strokes from state', async () => {
    render(<TestHarness mode="brush" />);
    const canvas = await getReadyCanvas();

    act(() => {
      canvas.emit('mouse:down', pointerEvent(100, 100));
      canvas.emit('mouse:move', pointerEvent(60, 70));
      canvas.emit('mouse:up', pointerEvent(60, 70));
    });

    expect(polylines[0].setBoundingBox).toHaveBeenCalledWith(true);

    await waitFor(() => {
      const objects = getRenderedObjects();
      expect(objects).toHaveLength(1);
      expect(objects[0]).toMatchObject({
        kind: 'brush',
        width: 28,
        points: [
          { x: 100, y: 100 },
          { x: 60, y: 70 }
        ]
      });
    });

    await waitFor(() => {
      expect(polylines).toHaveLength(2);
      expect(canvas.remove).toHaveBeenCalledWith(polylines[0]);
      expect(canvas.objects[0]).toBe(polylines[1]);
      expect(polylines[1]).toMatchObject({
        points: [
          { x: 100, y: 100 },
          { x: 60, y: 70 }
        ]
      });
    });
  });
});
