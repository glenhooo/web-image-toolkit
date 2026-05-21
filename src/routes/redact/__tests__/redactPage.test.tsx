import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, vi } from 'vitest';
import type { ImageCapabilities, ImageSession } from '../../../shared/image/types';
import { I18nProvider } from '../../../shared/i18n/I18nProvider';
import RedactPage from '../RedactPage';

const mockCapabilities: ImageCapabilities = {
  exportSurfaceKind: 'html-canvas',
  canUseCreateImageBitmap: false,
  supportedExportMimes: ['image/jpeg', 'image/png', 'image/webp'],
  maxCanvasSide: 4096,
  maxCanvasArea: 16_777_216
};

const { mockValidateImageFile, mockDetectImageCapabilities, mockOpenImageSession, mockDownloadBlob, mockRenderRedactExport } =
  vi.hoisted(() => ({
    mockValidateImageFile: vi.fn(),
    mockDetectImageCapabilities: vi.fn(),
    mockOpenImageSession: vi.fn(),
    mockDownloadBlob: vi.fn(),
    mockRenderRedactExport: vi.fn()
  }));

vi.mock('../../../shared/image/fileValidation', () => ({
  validateImageFile: mockValidateImageFile
}));

vi.mock('../../../shared/image/capabilities', () => ({
  detectImageCapabilities: mockDetectImageCapabilities
}));

vi.mock('../../../shared/image/session', () => ({
  openImageSession: mockOpenImageSession
}));

vi.mock('../../../shared/image/download', () => ({
  downloadBlob: mockDownloadBlob
}));

vi.mock('../renderRedactExport', () => ({
  renderRedactExport: mockRenderRedactExport
}));

vi.mock('../fabric/RedactCanvas', () => ({
  RedactCanvas: ({
    effect,
    mode,
    previewSize
  }: {
    effect: string;
    mode: string;
    previewSize: { width: number; height: number };
  }) => (
    <div
      aria-label="Redact canvas"
      data-effect={effect}
      data-mode={mode}
      data-preview-size={`${previewSize.width}x${previewSize.height}`}
    />
  )
}));

function createMockSession(file: File, close = vi.fn()): ImageSession {
  return {
    file,
    mimeType: file.type,
    naturalSize: { width: 1600, height: 900 },
    orientation: 1,
    capabilities: mockCapabilities,
    resource: {
      image: document.createElement('img'),
      objectUrl: 'blob:mock-redact-preview',
      orientation: 1,
      naturalSize: { width: 1600, height: 900 }
    },
    close
  };
}

function setupMocks(close?: ReturnType<typeof vi.fn>) {
  mockValidateImageFile.mockReturnValue({ ok: true });
  mockDetectImageCapabilities.mockReturnValue(mockCapabilities);
  mockOpenImageSession.mockImplementation(async (file: File) => createMockSession(file, close));
  mockRenderRedactExport.mockResolvedValue({
    blob: new Blob(['redacted'], { type: 'image/png' }),
    mimeType: 'image/png'
  });
}

function renderRedactPage() {
  window.localStorage.setItem('web-image-toolkit:locale', 'en');

  return render(
    <I18nProvider>
      <MemoryRouter>
        <RedactPage />
      </MemoryRouter>
    </I18nProvider>
  );
}

async function uploadImage(user: ReturnType<typeof userEvent.setup>, file = new File(['image'], 'photo.jpg', { type: 'image/jpeg' })) {
  await user.upload(screen.getByLabelText(/select image file/i), file);

  return file;
}

afterEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  document.documentElement.removeAttribute('lang');
});

describe('RedactPage', () => {
  it('shows redact mode and effect controls after upload', async () => {
    const user = userEvent.setup();
    setupMocks();

    renderRedactPage();

    expect(screen.getByRole('button', { name: /export/i })).toBeDisabled();
    const file = await uploadImage(user);

    expect(await screen.findByRole('button', { name: /rectangle/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /brush/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /blur/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /mosaic/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/redact canvas/i)).toHaveAttribute('data-mode', 'rectangle');
    expect(screen.getByLabelText(/redact canvas/i)).toHaveAttribute('data-effect', 'blur');
    expect(screen.getByRole('button', { name: /export/i })).toBeEnabled();
    expect(mockDetectImageCapabilities).toHaveBeenCalledTimes(1);
    expect(mockOpenImageSession).toHaveBeenCalledWith(file, mockCapabilities);
  });

  it('shows an accessible error when validation rejects the upload', async () => {
    const user = userEvent.setup({ applyAccept: false });
    mockValidateImageFile.mockReturnValue({
      ok: false,
      code: 'unsupported-type',
      message: 'Unsupported test image.'
    });

    renderRedactPage();

    await uploadImage(user, new File(['image'], 'photo.heic', { type: 'image/heic' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Unsupported test image.');
    expect(mockOpenImageSession).not.toHaveBeenCalled();
  });

  it('closes the image session on unmount', async () => {
    const user = userEvent.setup();
    const close = vi.fn();
    setupMocks(close);

    const { unmount } = renderRedactPage();

    await uploadImage(user);
    expect(await screen.findByLabelText(/redact canvas/i)).toBeInTheDocument();

    unmount();

    expect(close).toHaveBeenCalledTimes(1);
  });

  it('exports through the original-pixel redact renderer', async () => {
    const user = userEvent.setup();
    setupMocks();

    renderRedactPage();

    await uploadImage(user);
    expect(await screen.findByLabelText(/redact canvas/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /export/i }));
    await user.click(screen.getByRole('button', { name: /download/i }));

    await waitFor(() => {
      expect(mockRenderRedactExport).toHaveBeenCalledWith(
        expect.objectContaining({
          instructions: [],
          format: 'original',
          quality: 0.92
        })
      );
    });
    expect(mockDownloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'photo-redacted.png');
  });
});
