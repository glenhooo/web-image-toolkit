import type { FileValidationResult } from '../image/types';
import { UNSUPPORTED_IMAGE_MESSAGE } from '../image/validationMessages';
import type { LocaleMessages } from './I18nProvider';

type RejectedValidation = Extract<FileValidationResult, { ok: false }>;

export function getImageValidationErrorMessage(validation: RejectedValidation, copy: LocaleMessages) {
  if (validation.code === 'unsupported-type' && validation.message === UNSUPPORTED_IMAGE_MESSAGE) {
    return copy.errors.unsupportedImage;
  }

  return validation.message;
}

export function getFallbackErrorMessage(caughtError: unknown, fallbackMessage: string) {
  return caughtError instanceof Error ? caughtError.message : fallbackMessage;
}
