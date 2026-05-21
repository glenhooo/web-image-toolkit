import { decodeImageFile } from './decode';
import type { ImageCapabilities, ImageSession } from './types';

export async function openImageSession(file: File, capabilities: ImageCapabilities): Promise<ImageSession> {
  const resource = await decodeImageFile(file);

  let closed = false;
  const close = () => {
    if (closed) {
      return;
    }

    closed = true;
    URL.revokeObjectURL(resource.objectUrl);
  };

  return {
    file,
    mimeType: file.type,
    naturalSize: resource.naturalSize,
    orientation: resource.orientation,
    capabilities,
    resource,
    close
  };
}
