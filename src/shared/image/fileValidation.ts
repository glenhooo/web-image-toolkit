import { ACCEPTED_IMAGE_MIMES } from './types';
import type { AcceptedImageMime, FileValidationResult } from './types';
import { UNSUPPORTED_IMAGE_MESSAGE } from './validationMessages';

const supportedMimes = new Set(ACCEPTED_IMAGE_MIMES);

export function validateImageFile(file: File): FileValidationResult {
  const mime = file.type as AcceptedImageMime;

  if (supportedMimes.has(mime)) {
    return { ok: true };
  }

  return {
    ok: false,
    code: 'unsupported-type',
    message: UNSUPPORTED_IMAGE_MESSAGE
  };
}
