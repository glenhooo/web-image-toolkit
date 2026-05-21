import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, vi } from 'vitest';
import type { ImageCapabilities, ImageSession } from '../../../shared/image/types';
import { I18nProvider } from '../../../shared/i18n/I18nProvider';
import WatermarkPage from '../WatermarkPage';

const mockCapabilities: ImageCapabilities = {
  exportSurfaceKind: 'html-canvas',
  canUseCreateImageBitmap: false,
  supportedExportMimes: ['image/jpeg', 'image/png', 'image/webp'],
  maxCanvasSide: 4096,
  maxCanvasArea: 16_777_216
};

const { mockValidateImageFile, mockDetectImageCapabilities, mockOpenImageSession, mockDownloadBlob, mockRenderWatermarkExport } =
  vi.hoisted(() => ({
    mockValidateImageFile: vi.fn(),
    mockDetectImageCapabilities: vi.fn(),
    mockOpenImageSession: vi.fn(),
    mockDownloadBlob: vi.fn(),
    mockRenderWatermarkExport: vi.fn()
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

vi.mock('../renderWatermarkExport', () => ({
  renderWatermarkExport: mockRenderWatermarkExport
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
      objectUrl: 'blob:mock-watermark-preview',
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
  mockRenderWatermarkExport.mockResolvedValue({
    blob: new Blob(['watermarked'], { type: 'image/png' }),
    mimeType: 'image/png'
  });
}

function renderWatermarkPage() {
  window.localStorage.setItem('web-image-toolkit:locale', 'en');

  return render(
    <I18nProvider>
      <MemoryRouter>
        <WatermarkPage />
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

describe('WatermarkPage', () => {
  it('shows watermark controls after upload', async () => {
    const user = userEvent.setup();
    setupMocks();

    renderWatermarkPage();

    expect(screen.getByRole('button', { name: /export/i })).toBeDisabled();
    const file = await uploadImage(user);

    expect(await screen.findByRole('img', { name: /watermark preview/i })).toHaveAttribute('src', 'blob:mock-watermark-preview');
    expect(screen.getByLabelText(/watermark text/i)).toHaveValue('Watermark');
    expect(screen.getByRole('button', { name: /center/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('checkbox', { name: /repeat watermark/i })).not.toBeChecked();
    expect(screen.getByRole('button', { name: /export/i })).toBeEnabled();
    expect(mockDetectImageCapabilities).toHaveBeenCalledTimes(1);
    expect(mockOpenImageSession).toHaveBeenCalledWith(file, mockCapabilities);
  });

  it('exports customized text watermark settings', async () => {
    const user = userEvent.setup();
    setupMocks();

    renderWatermarkPage();

    await uploadImage(user);
    await screen.findByRole('img', { name: /watermark preview/i });

    await user.clear(screen.getByLabelText(/watermark text/i));
    await user.type(screen.getByLabelText(/watermark text/i), 'Demo Mark');
    await user.click(screen.getByRole('button', { name: /bottom right/i }));
    await user.click(screen.getByRole('checkbox', { name: /repeat watermark/i }));
    fireEvent.change(screen.getByLabelText(/horizontal spacing/i), { target: { value: '320' } });
    fireEvent.change(screen.getByLabelText(/vertical spacing/i), { target: { value: '220' } });
    fireEvent.change(screen.getByLabelText(/^angle/i), { target: { value: '45' } });

    await user.click(screen.getByRole('button', { name: /export/i }));
    await user.click(screen.getByRole('button', { name: /download/i }));

    await waitFor(() => {
      expect(mockRenderWatermarkExport).toHaveBeenCalledWith(
        expect.objectContaining({
          format: 'original',
          quality: 0.92,
          settings: expect.objectContaining({
            text: 'Demo Mark',
            xPercent: 82,
            yPercent: 84,
            repeat: true,
            spacingX: 320,
            spacingY: 220,
            angle: 45
          })
        })
      );
    });
    expect(mockDownloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'photo-watermark.png');
  });

  it('renders a PNG preview without opening the export sheet', async () => {
    const user = userEvent.setup();
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;
    const createObjectURL = vi.fn(() => 'blob:rendered-preview');
    const revokeObjectURL = vi.fn();
    setupMocks();

    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: createObjectURL
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: revokeObjectURL
    });

    try {
      renderWatermarkPage();

      await uploadImage(user);
      await screen.findByRole('img', { name: /watermark preview/i });
      await user.click(screen.getByRole('button', { name: /^preview$/i }));

      expect(await screen.findByRole('dialog', { name: /image preview/i })).toBeInTheDocument();
      expect(screen.getByRole('img', { name: /rendered preview/i })).toHaveAttribute('src', 'blob:rendered-preview');
      expect(screen.queryByRole('dialog', { name: /download image/i })).not.toBeInTheDocument();
      expect(mockRenderWatermarkExport).toHaveBeenCalledWith(
        expect.objectContaining({
          format: 'png'
        })
      );
      expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));

      await user.click(screen.getByRole('button', { name: /close/i }));
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:rendered-preview');
    } finally {
      Object.defineProperty(URL, 'createObjectURL', {
        configurable: true,
        writable: true,
        value: originalCreateObjectURL
      });
      Object.defineProperty(URL, 'revokeObjectURL', {
        configurable: true,
        writable: true,
        value: originalRevokeObjectURL
      });
    }
  });

  it('shows an accessible error when validation rejects the upload', async () => {
    const user = userEvent.setup({ applyAccept: false });
    mockValidateImageFile.mockReturnValue({
      ok: false,
      code: 'unsupported-type',
      message: 'Unsupported test image.'
    });

    renderWatermarkPage();

    await uploadImage(user, new File(['image'], 'photo.heic', { type: 'image/heic' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Unsupported test image.');
    expect(mockOpenImageSession).not.toHaveBeenCalled();
  });
});
