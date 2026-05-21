import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, vi } from 'vitest';
import type { ImageCapabilities, ImageSession } from '../../../shared/image/types';
import { I18nProvider } from '../../../shared/i18n/I18nProvider';
import StitchPage from '../StitchPage';

const mockCapabilities: ImageCapabilities = {
  exportSurfaceKind: 'html-canvas',
  canUseCreateImageBitmap: false,
  supportedExportMimes: ['image/jpeg', 'image/png', 'image/webp'],
  maxCanvasSide: 4096,
  maxCanvasArea: 16_777_216
};

const { mockValidateImageFile, mockDetectImageCapabilities, mockOpenImageSession, mockDownloadBlob, mockRenderStitchExport } =
  vi.hoisted(() => ({
    mockValidateImageFile: vi.fn(),
    mockDetectImageCapabilities: vi.fn(),
    mockOpenImageSession: vi.fn(),
    mockDownloadBlob: vi.fn(),
    mockRenderStitchExport: vi.fn()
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

vi.mock('../renderStitchExport', () => ({
  renderStitchExport: mockRenderStitchExport
}));

const sizeByName: Record<string, { width: number; height: number }> = {
  'first.jpg': { width: 400, height: 300 },
  'second.png': { width: 250, height: 500 },
  'third.webp': { width: 120, height: 160 }
};

function createMockSession(file: File): ImageSession {
  const naturalSize = sizeByName[file.name] ?? { width: 320, height: 240 };

  return {
    file,
    mimeType: file.type,
    naturalSize,
    orientation: 1,
    capabilities: mockCapabilities,
    resource: {
      image: document.createElement('img'),
      objectUrl: `blob:${file.name}`,
      orientation: 1,
      naturalSize
    },
    close: vi.fn()
  };
}

function setupMocks() {
  mockValidateImageFile.mockReturnValue({ ok: true });
  mockDetectImageCapabilities.mockReturnValue(mockCapabilities);
  mockOpenImageSession.mockImplementation(async (file: File) => createMockSession(file));
  mockRenderStitchExport.mockResolvedValue({
    blob: new Blob(['stitched'], { type: 'image/png' }),
    mimeType: 'image/png'
  });
}

function renderStitchPage() {
  window.localStorage.setItem('web-image-toolkit:locale', 'en');

  return render(
    <I18nProvider>
      <MemoryRouter>
        <StitchPage />
      </MemoryRouter>
    </I18nProvider>
  );
}

async function uploadImages(user: ReturnType<typeof userEvent.setup>, files: File[]) {
  await user.upload(screen.getByLabelText(/add image files/i), files);
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  window.localStorage.clear();
  document.documentElement.removeAttribute('lang');
});

describe('StitchPage', () => {
  it('adds multiple images in selection order and exports dragged vertical crops', async () => {
    const user = userEvent.setup();
    const first = new File(['first'], 'first.jpg', { type: 'image/jpeg' });
    const second = new File(['second'], 'second.png', { type: 'image/png' });
    setupMocks();

    renderStitchPage();

    expect(screen.getByRole('button', { name: /export/i })).toBeDisabled();

    await uploadImages(user, [first, second]);

    expect(await screen.findByRole('img', { name: /image 1: first\.jpg/i })).toHaveAttribute('src', 'blob:first.jpg');
    expect(screen.getByRole('img', { name: /image 2: second\.png/i })).toHaveAttribute('src', 'blob:second.png');
    expect(screen.getByText(/2 images stitched vertical/i)).toHaveTextContent('400 x 800 px');
    expect(screen.getByRole('button', { name: /export/i })).toBeEnabled();
    expect(mockDetectImageCapabilities).toHaveBeenCalledTimes(1);
    expect(mockOpenImageSession).toHaveBeenNthCalledWith(1, first, mockCapabilities);
    expect(mockOpenImageSession).toHaveBeenNthCalledWith(2, second, mockCapabilities);

    const previewFrame = screen.getByRole('img', { name: /image 1: first\.jpg/i }).parentElement as HTMLElement;
    vi.spyOn(previewFrame, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 200,
      bottom: 100,
      width: 200,
      height: 100,
      toJSON: () => undefined
    } as DOMRect);

    fireEvent.mouseDown(screen.getByRole('button', { name: /drag top crop line for first\.jpg/i }), {
      clientX: 100,
      clientY: 25
    });
    fireEvent.mouseUp(window);

    expect(await screen.findByRole('spinbutton', { name: /top crop first\.jpg/i })).toHaveValue(75);

    await user.click(screen.getByRole('button', { name: /export/i }));
    await user.click(screen.getByRole('button', { name: /download/i }));

    await waitFor(() => {
      expect(mockRenderStitchExport).toHaveBeenCalledWith(
        expect.objectContaining({
          direction: 'vertical',
          format: 'png',
          items: [
            expect.objectContaining({ session: expect.objectContaining({ file: first }), crop: expect.objectContaining({ top: 75 }) }),
            expect.objectContaining({ session: expect.objectContaining({ file: second }), crop: expect.objectContaining({ top: 0 }) })
          ]
        })
      );
    });
    expect(mockDownloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'first-stitch.png');
  });

  it('switches to horizontal mode and exports left and right crops', async () => {
    const user = userEvent.setup();
    const first = new File(['first'], 'first.jpg', { type: 'image/jpeg' });
    const second = new File(['second'], 'second.png', { type: 'image/png' });
    setupMocks();

    renderStitchPage();

    await uploadImages(user, [first, second]);
    expect(await screen.findByRole('img', { name: /image 1: first\.jpg/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /horizontal/i }));
    fireEvent.change(screen.getByRole('spinbutton', { name: /left crop second\.png/i }), { target: { value: '30' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: /right crop second\.png/i }), { target: { value: '20' } });

    expect(screen.getByText(/2 images stitched horizontal/i)).toHaveTextContent('600 x 500 px');

    await user.click(screen.getByRole('button', { name: /export/i }));
    await user.click(screen.getByRole('button', { name: /download/i }));

    await waitFor(() => {
      expect(mockRenderStitchExport).toHaveBeenCalledWith(
        expect.objectContaining({
          direction: 'horizontal',
          items: [
            expect.objectContaining({ crop: expect.objectContaining({ left: 0, right: 0 }) }),
            expect.objectContaining({ crop: expect.objectContaining({ left: 30, right: 20 }) })
          ]
        })
      );
    });
  });
});
