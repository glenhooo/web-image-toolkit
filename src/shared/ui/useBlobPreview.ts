import { useCallback, useEffect, useRef, useState } from 'react';

export type BlobPreviewState = {
  objectUrl: string;
  resolutionLabel: string;
};

export function useBlobPreview() {
  const objectUrlRef = useRef<string | null>(null);
  const [preview, setPreview] = useState<BlobPreviewState | null>(null);

  const closePreview = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL?.(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    setPreview(null);
  }, []);

  const openPreview = useCallback(
    (blob: Blob, resolutionLabel: string) => {
      closePreview();

      const objectUrl = URL.createObjectURL(blob);
      objectUrlRef.current = objectUrl;
      setPreview({
        objectUrl,
        resolutionLabel
      });
    },
    [closePreview]
  );

  useEffect(
    () => () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL?.(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    },
    []
  );

  return {
    preview,
    openPreview,
    closePreview
  };
}
