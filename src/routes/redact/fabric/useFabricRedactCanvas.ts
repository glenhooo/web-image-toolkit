import { useEffect, useRef, useState } from 'react';
import { Canvas, FabricImage, Polyline, Rect as FabricRect, type FabricObject, type TPointerEventInfo } from 'fabric';
import type { ImageSize } from '../../../shared/image/types';
import { getPreviewEffectStyle } from '../redactEffectConfig';
import type { RedactEffect, RedactMode, RedactObject, RedactPoint } from '../state/redactTypes';

type RedactFabricMetadata = {
  id: string;
  kind: RedactObject['kind'];
  effect: RedactEffect;
};

type RedactFabricObject = FabricObject & {
  data?: RedactFabricMetadata;
};

type DrawingState =
  | {
      kind: 'rectangle';
      id: string;
      effect: RedactEffect;
      start: RedactPoint;
      rect: FabricRect;
    }
  | {
      kind: 'brush';
      id: string;
      effect: RedactEffect;
      points: RedactPoint[];
      stroke: Polyline;
      width: number;
    };

const BRUSH_WIDTH = 28;
const MIN_RECTANGLE_SIDE = 8;
const DEFAULT_RECTANGLE_SIZE = { width: 180, height: 112 };

function createRedactId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `redact-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function clampPoint(point: RedactPoint, size: ImageSize): RedactPoint {
  return {
    x: clamp(point.x, 0, size.width),
    y: clamp(point.y, 0, size.height)
  };
}

function cloneRedactObject(object: RedactObject): RedactObject {
  if (object.kind === 'rectangle') {
    return { ...object };
  }

  return {
    ...object,
    points: object.points.map((point) => ({ ...point }))
  };
}

function cloneRedactObjects(objects: RedactObject[]) {
  return objects.map(cloneRedactObject);
}

function getObjectsSignature(objects: RedactObject[]) {
  return JSON.stringify(objects);
}

function attachMetadata<T extends FabricObject>(object: T, metadata: RedactFabricMetadata) {
  (object as RedactFabricObject).data = metadata;
  return object;
}

function createRectangleObject(rectangle: Extract<RedactObject, { kind: 'rectangle' }>) {
  const style = getPreviewEffectStyle(rectangle.effect);
  const rect = new FabricRect({
    left: rectangle.x,
    top: rectangle.y,
    width: rectangle.width,
    height: rectangle.height,
    originX: 'left',
    originY: 'top',
    fill: style.fill,
    stroke: style.stroke,
    strokeWidth: 2,
    strokeUniform: true,
    transparentCorners: false,
    cornerColor: style.stroke,
    cornerStrokeColor: '#111827',
    borderColor: style.stroke,
    lockRotation: true,
    objectCaching: false
  });

  return attachMetadata(rect, {
    id: rectangle.id,
    kind: 'rectangle',
    effect: rectangle.effect
  });
}

function createBrushObject(stroke: Extract<RedactObject, { kind: 'brush' }>) {
  const style = getPreviewEffectStyle(stroke.effect);
  const brush = new Polyline(stroke.points, {
    fill: '',
    stroke: style.stroke,
    strokeWidth: stroke.width,
    strokeLineCap: 'round',
    strokeLineJoin: 'round',
    selectable: false,
    evented: false,
    objectCaching: false
  });

  return attachMetadata(brush, {
    id: stroke.id,
    kind: 'brush',
    effect: stroke.effect
  });
}

function createFabricObject(object: RedactObject) {
  return object.kind === 'rectangle' ? createRectangleObject(object) : createBrushObject(object);
}

function readRectangleObject(object: RedactFabricObject): Extract<RedactObject, { kind: 'rectangle' }> | null {
  const metadata = object.data;

  if (!metadata || metadata.kind !== 'rectangle') {
    return null;
  }

  const scaleX = Math.abs(object.scaleX ?? 1);
  const scaleY = Math.abs(object.scaleY ?? 1);
  const width = (object.width ?? 0) * scaleX;
  const height = (object.height ?? 0) * scaleY;

  if (width <= 0 || height <= 0) {
    return null;
  }

  return {
    id: metadata.id,
    kind: 'rectangle',
    effect: metadata.effect,
    x: object.left ?? 0,
    y: object.top ?? 0,
    width,
    height
  };
}

function readCanvasObjects(canvas: Canvas, fallbackObjects: RedactObject[]) {
  const fallbackById = new Map(fallbackObjects.map((object) => [object.id, object]));

  return canvas
    .getObjects()
    .map((object) => {
      const redactObject = object as RedactFabricObject;
      const metadata = redactObject.data;

      if (!metadata) {
        return null;
      }

      if (metadata.kind === 'rectangle') {
        return readRectangleObject(redactObject);
      }

      const brush = fallbackById.get(metadata.id);
      return brush?.kind === 'brush' ? cloneRedactObject(brush) : null;
    })
    .filter((object): object is RedactObject => Boolean(object));
}

function setRectangleBounds(rect: FabricRect, start: RedactPoint, end: RedactPoint) {
  rect.set({
    left: Math.min(start.x, end.x),
    top: Math.min(start.y, end.y),
    width: Math.abs(end.x - start.x),
    height: Math.abs(end.y - start.y),
    scaleX: 1,
    scaleY: 1
  });
  rect.setCoords();
}

function setRectangleObject(rect: FabricRect, rectangle: Extract<RedactObject, { kind: 'rectangle' }>) {
  rect.set({
    left: rectangle.x,
    top: rectangle.y,
    width: rectangle.width,
    height: rectangle.height,
    scaleX: 1,
    scaleY: 1
  });
  rect.setCoords();
}

function getDefaultRectangle(start: RedactPoint, previewSize: ImageSize) {
  const width = Math.min(DEFAULT_RECTANGLE_SIZE.width, Math.max(MIN_RECTANGLE_SIDE, previewSize.width - start.x));
  const height = Math.min(DEFAULT_RECTANGLE_SIZE.height, Math.max(MIN_RECTANGLE_SIDE, previewSize.height - start.y));

  return {
    x: clamp(start.x, 0, Math.max(0, previewSize.width - width)),
    y: clamp(start.y, 0, Math.max(0, previewSize.height - height)),
    width,
    height
  };
}

function setObjectInteractivity(canvas: Canvas, mode: RedactMode) {
  canvas.selection = mode === 'rectangle';
  canvas.defaultCursor = mode === 'brush' ? 'crosshair' : 'default';
  canvas.hoverCursor = mode === 'brush' ? 'crosshair' : 'move';

  canvas.getObjects().forEach((object) => {
    const metadata = (object as RedactFabricObject).data;

    if (metadata?.kind === 'rectangle') {
      object.set({
        selectable: mode === 'rectangle',
        evented: mode === 'rectangle'
      });
    } else if (metadata?.kind === 'brush') {
      object.set({
        selectable: false,
        evented: false
      });
    }
  });
}

export function useFabricRedactCanvas(args: {
  canvasElement: HTMLCanvasElement | null;
  imageElement: HTMLImageElement;
  sourceSize: ImageSize;
  previewSize: ImageSize;
  mode: RedactMode;
  effect: RedactEffect;
  objects: RedactObject[];
  onObjectsChange(objects: RedactObject[]): void;
}) {
  const argsRef = useRef(args);
  const drawingRef = useRef<DrawingState | null>(null);
  const lastRenderedObjectsSignatureRef = useRef('');
  const [fabricCanvas, setFabricCanvas] = useState<Canvas | null>(null);

  useEffect(() => {
    argsRef.current = args;
  }, [args]);

  useEffect(() => {
    const canvasElement = args.canvasElement;

    if (!canvasElement) {
      return undefined;
    }

    const canvas = new Canvas(canvasElement, {
      preserveObjectStacking: true,
      selection: true,
      allowTouchScrolling: false,
      renderOnAddRemove: false
    });

    setFabricCanvas(canvas);

    return () => {
      setFabricCanvas(null);
      void canvas.dispose();
    };
  }, [args.canvasElement]);

  useEffect(() => {
    if (!fabricCanvas) {
      return;
    }

    const { imageElement, previewSize, sourceSize } = argsRef.current;
    fabricCanvas.setDimensions(previewSize);

    const backgroundImage = new FabricImage(imageElement, {
      left: 0,
      top: 0,
      originX: 'left',
      originY: 'top',
      selectable: false,
      evented: false,
      objectCaching: false,
      scaleX: previewSize.width / sourceSize.width,
      scaleY: previewSize.height / sourceSize.height
    });

    fabricCanvas.backgroundImage = backgroundImage;
    fabricCanvas.requestRenderAll();
  }, [fabricCanvas, args.imageElement, args.previewSize, args.sourceSize]);

  useEffect(() => {
    if (!fabricCanvas) {
      return;
    }

    setObjectInteractivity(fabricCanvas, args.mode);
    fabricCanvas.requestRenderAll();
  }, [fabricCanvas, args.mode]);

  useEffect(() => {
    if (!fabricCanvas) {
      return;
    }

    const signature = getObjectsSignature(args.objects);

    if (signature === lastRenderedObjectsSignatureRef.current) {
      return;
    }

    const redactObjects = fabricCanvas.getObjects().filter((object) => Boolean((object as RedactFabricObject).data));
    fabricCanvas.remove(...redactObjects);
    cloneRedactObjects(args.objects).forEach((object) => fabricCanvas.add(createFabricObject(object)));
    setObjectInteractivity(fabricCanvas, args.mode);
    lastRenderedObjectsSignatureRef.current = signature;
    fabricCanvas.requestRenderAll();
  }, [fabricCanvas, args.mode, args.objects]);

  useEffect(() => {
    if (!fabricCanvas) {
      return undefined;
    }

    const commitCanvasObjects = () => {
      const { objects, onObjectsChange } = argsRef.current;
      const nextObjects = readCanvasObjects(fabricCanvas, objects);
      lastRenderedObjectsSignatureRef.current = getObjectsSignature(nextObjects);
      onObjectsChange(nextObjects);
    };

    const handleMouseDown = (event: TPointerEventInfo) => {
      const { effect, mode, previewSize } = argsRef.current;

      if (drawingRef.current || event.target) {
        return;
      }

      const pointer = clampPoint(fabricCanvas.getPointer(event.e), previewSize);
      const id = createRedactId();

      if (mode === 'rectangle') {
        const rect = createRectangleObject({
          id,
          kind: 'rectangle',
          effect,
          x: pointer.x,
          y: pointer.y,
          width: 1,
          height: 1
        });

        fabricCanvas.add(rect);
        fabricCanvas.setActiveObject(rect);
        drawingRef.current = {
          kind: 'rectangle',
          id,
          effect,
          start: pointer,
          rect
        };
      } else {
        const stroke = createBrushObject({
          id,
          kind: 'brush',
          effect,
          width: BRUSH_WIDTH,
          points: [pointer, pointer]
        });

        fabricCanvas.add(stroke);
        drawingRef.current = {
          kind: 'brush',
          id,
          effect,
          points: [pointer],
          stroke,
          width: BRUSH_WIDTH
        };
      }

      event.e.preventDefault();
      fabricCanvas.requestRenderAll();
    };

    const handleMouseMove = (event: TPointerEventInfo) => {
      const drawing = drawingRef.current;

      if (!drawing) {
        return;
      }

      const pointer = clampPoint(fabricCanvas.getPointer(event.e), argsRef.current.previewSize);

      if (drawing.kind === 'rectangle') {
        setRectangleBounds(drawing.rect, drawing.start, pointer);
      } else {
        const previousPoint = drawing.points.at(-1);
        const movedFarEnough =
          !previousPoint || Math.hypot(pointer.x - previousPoint.x, pointer.y - previousPoint.y) >= 2;

        if (movedFarEnough) {
          drawing.points.push(pointer);
          drawing.stroke.points = [...drawing.points];
          drawing.stroke.setBoundingBox(true);
          drawing.stroke.setCoords();
        }
      }

      event.e.preventDefault();
      fabricCanvas.requestRenderAll();
    };

    const handleMouseUp = (event: TPointerEventInfo) => {
      const drawing = drawingRef.current;

      if (!drawing) {
        return;
      }

      const { objects, onObjectsChange, previewSize } = argsRef.current;
      drawingRef.current = null;

      if (drawing.kind === 'rectangle') {
        let rectangle = readRectangleObject(drawing.rect as RedactFabricObject);

        if (!rectangle || rectangle.width < MIN_RECTANGLE_SIDE || rectangle.height < MIN_RECTANGLE_SIDE) {
          rectangle = {
            id: drawing.id,
            kind: 'rectangle',
            effect: drawing.effect,
            ...getDefaultRectangle(drawing.start, previewSize)
          };
          setRectangleObject(drawing.rect, rectangle);
        }

        onObjectsChange([...objects, rectangle]);
      } else if (drawing.points.length > 1) {
        const stroke: RedactObject = {
          id: drawing.id,
          kind: 'brush',
          effect: drawing.effect,
          width: drawing.width,
          points: drawing.points.map((point) => ({ ...point }))
        };

        onObjectsChange([...objects, stroke]);
      } else {
        fabricCanvas.remove(drawing.stroke);
      }

      event.e.preventDefault();
      fabricCanvas.requestRenderAll();
    };

    fabricCanvas.on('mouse:down', handleMouseDown);
    fabricCanvas.on('mouse:move', handleMouseMove);
    fabricCanvas.on('mouse:up', handleMouseUp);
    fabricCanvas.on('object:modified', commitCanvasObjects);

    return () => {
      fabricCanvas.off('mouse:down', handleMouseDown);
      fabricCanvas.off('mouse:move', handleMouseMove);
      fabricCanvas.off('mouse:up', handleMouseUp);
      fabricCanvas.off('object:modified', commitCanvasObjects);
    };
  }, [fabricCanvas]);

  return fabricCanvas;
}
