import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, vi } from 'vitest';
import type { ImageCapabilities, ImageSession } from '../../../shared/image/types';
import { I18nProvider } from '../../../shared/i18n/I18nProvider';
import CropPage from '../CropPage';

const mockCapabilities: ImageCapabilities = {
  exportSurfaceKind: 'html-canvas',
  canUseCreateImageBitmap: false,
  supportedExportMimes: ['image/jpeg', 'image/png', 'image/webp'],
  maxCanvasSide: 4096,
  maxCanvasArea: 16_777_216
};

const { mockValidateImageFile, mockDetectImageCapabilities, mockOpenImageSession } = vi.hoisted(() => ({
  mockValidateImageFile: vi.fn(),
  mockDetectImageCapabilities: vi.fn(),
  mockOpenImageSession: vi.fn()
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

vi.mock('react-easy-crop', async () => {
  const React = await import('react');

  return {
    default: ({
      cropSize,
      image,
      onCropComplete,
      setMediaSize,
      rotation,
      transform
    }: {
      cropSize?: { width: number; height: number };
      image: string;
      onCropComplete: (area: unknown, pixels: unknown) => void;
      setMediaSize?: (size: { width: number; height: number; naturalWidth: number; naturalHeight: number }) => void;
      rotation: number;
      transform: string;
    }) => {
      React.useEffect(() => {
        setMediaSize?.({ width: 640, height: 480, naturalWidth: 1200, naturalHeight: 800 });
      }, [setMediaSize]);

      return (
        <img
          alt="Crop preview"
          data-crop-size={cropSize ? `${cropSize.width}x${cropSize.height}` : 'preset'}
          data-rotation={rotation}
          data-transform={transform}
          src={image}
        />
      );
    }
  };
});

function createMockSession(file: File): ImageSession {
  return {
    file,
    mimeType: file.type,
    naturalSize: { width: 1200, height: 800 },
    orientation: 1,
    capabilities: mockCapabilities,
    resource: {
      image: document.createElement('img'),
      objectUrl: 'blob:mock-preview',
      orientation: 1,
      naturalSize: { width: 1200, height: 800 }
    },
    close: vi.fn()
  };
}

function setupMocks() {
  mockValidateImageFile.mockReturnValue({ ok: true });
  mockDetectImageCapabilities.mockReturnValue(mockCapabilities);
  mockOpenImageSession.mockImplementation(async (file: File) => createMockSession(file));
}

function renderCropPage() {
  window.localStorage.setItem('web-image-toolkit:locale', 'en');

  return render(
    <I18nProvider>
      <MemoryRouter>
        <CropPage />
      </MemoryRouter>
    </I18nProvider>
  );
}

async function uploadImage(user: ReturnType<typeof userEvent.setup>, file = new File(['image-bytes'], 'studio.jpg', { type: 'image/jpeg' })) {
  await user.upload(screen.getByLabelText(/select image file/i), file);

  return file;
}

afterEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  document.documentElement.removeAttribute('lang');
});

describe('CropPage', () => {
  it('loads an uploaded image and shows crop actions with export enabled', async () => {
    const user = userEvent.setup();
    setupMocks();

    renderCropPage();

    expect(screen.getByRole('button', { name: /export/i })).toBeDisabled();

    const file = await uploadImage(user);

    const preview = await screen.findByRole('img', { name: /crop preview/i });
    const editorStage = screen.getByLabelText(/crop editor/i);
    expect(preview).toHaveAttribute('src', 'blob:mock-preview');
    expect(preview).toHaveAttribute('data-crop-size', '486x278');
    expect(editorStage).toHaveStyle({ aspectRatio: '1200 / 800' });
    expect(mockDetectImageCapabilities).toHaveBeenCalledTimes(1);
    expect(mockOpenImageSession).toHaveBeenCalledWith(file, mockCapabilities);

    await user.click(screen.getByRole('button', { name: /rotate/i }));
    expect(await screen.findByRole('img', { name: /crop preview/i })).toHaveAttribute('data-rotation', '90');
    expect(editorStage).toHaveStyle({ aspectRatio: '800 / 1200' });

    const flipHorizontal = screen.getByRole('button', { name: /flip horizontal/i });
    expect(flipHorizontal).toHaveAttribute('aria-pressed', 'false');
    await user.click(flipHorizontal);
    expect(flipHorizontal).toHaveAttribute('aria-pressed', 'true');
    expect(await screen.findByRole('img', { name: /crop preview/i })).toHaveAttribute(
      'data-transform',
      expect.stringContaining('scaleX(-1)')
    );
    expect(screen.getByRole('button', { name: /export/i })).toBeEnabled();
  });

  it('lets free crop dimensions participate in undo history', async () => {
    const user = userEvent.setup();
    setupMocks();

    renderCropPage();

    await uploadImage(user);
    expect(await screen.findByRole('img', { name: /crop preview/i })).toHaveAttribute('data-crop-size', '486x278');

    fireEvent.change(screen.getByLabelText(/free crop width/i), { target: { value: '90' } });
    expect(await screen.findByRole('img', { name: /crop preview/i })).toHaveAttribute('data-crop-size', '576x278');

    await user.click(screen.getByRole('button', { name: /undo/i }));

    expect(await screen.findByRole('img', { name: /crop preview/i })).toHaveAttribute('data-crop-size', '486x278');
  });

  it('uses the displayed image as the maximum free crop size', async () => {
    const user = userEvent.setup();
    setupMocks();

    renderCropPage();

    await uploadImage(user);
    const preview = await screen.findByRole('img', { name: /crop preview/i });

    expect(screen.getByLabelText(/free crop width/i)).toHaveAttribute('max', '100');
    expect(screen.getByLabelText(/free crop height/i)).toHaveAttribute('max', '100');

    fireEvent.change(screen.getByLabelText(/free crop width/i), { target: { value: '100' } });
    fireEvent.change(screen.getByLabelText(/free crop height/i), { target: { value: '100' } });

    expect(preview).toHaveAttribute('data-crop-size', '640x480');
  });

  it('resizes the free crop frame from one side and commits a single undo step', async () => {
    const user = userEvent.setup();
    setupMocks();

    renderCropPage();

    await uploadImage(user);
    const preview = await screen.findByRole('img', { name: /crop preview/i });
    expect(preview).toHaveAttribute('data-crop-size', '486x278');

    const eastHandle = screen
      .getAllByRole('button')
      .find((button) => button.getAttribute('data-handle') === 'e');

    if (!eastHandle) {
      throw new Error('Expected the east resize handle to render.');
    }

    fireEvent.mouseDown(eastHandle, { clientX: 200, clientY: 120, buttons: 1 });
    fireEvent.mouseMove(window, { clientX: 100, clientY: 120, buttons: 1 });

    await waitFor(() => {
      expect(preview).toHaveAttribute('data-crop-size', '386x278');
      expect(document.querySelector('[data-crop-offset]')).toHaveAttribute('data-crop-offset', '-50,0');
    });

    fireEvent.mouseUp(window, { clientX: 100, clientY: 120, buttons: 0 });

    await user.click(screen.getByRole('button', { name: /undo/i }));

    expect(await screen.findByRole('img', { name: /crop preview/i })).toHaveAttribute('data-crop-size', '486x278');
    expect(document.querySelector('[data-crop-offset]')).toHaveAttribute('data-crop-offset', '0,0');
  });

  it('keeps the opposite edge fixed when resizing from the top handle', async () => {
    const user = userEvent.setup();
    setupMocks();

    renderCropPage();

    await uploadImage(user);
    const preview = await screen.findByRole('img', { name: /crop preview/i });
    const northHandle = screen
      .getAllByRole('button')
      .find((button) => button.getAttribute('data-handle') === 'n');

    if (!northHandle) {
      throw new Error('Expected the north resize handle to render.');
    }

    fireEvent.mouseDown(northHandle, { clientX: 200, clientY: 120, buttons: 1 });
    fireEvent.mouseMove(window, { clientX: 200, clientY: 150, buttons: 1 });

    await waitFor(() => {
      expect(preview).toHaveAttribute('data-crop-size', '486x248');
      expect(document.querySelector('[data-crop-offset]')).toHaveAttribute('data-crop-offset', '0,15');
    });

    fireEvent.mouseUp(window, { clientX: 200, clientY: 150, buttons: 0 });
  });

  it('moves the crop frame without dragging the source image', async () => {
    const user = userEvent.setup();
    setupMocks();

    renderCropPage();

    await uploadImage(user);
    const preview = await screen.findByRole('img', { name: /crop preview/i });
    await waitFor(() => {
      expect(document.querySelector('[data-crop-offset]')).toBeInTheDocument();
    });

    const frame = document.querySelector('[data-crop-offset]');

    if (!(frame instanceof HTMLElement)) {
      throw new Error('Expected the crop frame to render.');
    }

    expect(frame).toHaveAttribute('data-crop-offset', '0,0');

    fireEvent.mouseDown(frame, { clientX: 200, clientY: 120, buttons: 1 });
    fireEvent.mouseMove(window, { clientX: 230, clientY: 150, buttons: 1 });

    await waitFor(() => {
      expect(document.querySelector('[data-crop-offset]')).toHaveAttribute('data-crop-offset', '30,30');
    });
    expect(preview).toHaveAttribute('data-transform', expect.stringContaining('translate(0px, 0px)'));

    fireEvent.mouseUp(window, { clientX: 230, clientY: 150, buttons: 0 });
    await user.click(screen.getByRole('button', { name: /undo/i }));

    await waitFor(() => {
      expect(document.querySelector('[data-crop-offset]')).toHaveAttribute('data-crop-offset', '0,0');
    });
  });

  it('undoes interleaved editor and free-crop actions chronologically', async () => {
    const user = userEvent.setup();
    setupMocks();

    renderCropPage();

    await uploadImage(user);
    expect(await screen.findByRole('img', { name: /crop preview/i })).toHaveAttribute('data-crop-size', '486x278');

    fireEvent.change(screen.getByLabelText(/free crop width/i), { target: { value: '90' } });
    await user.click(screen.getByRole('button', { name: /rotate/i }));

    expect(await screen.findByRole('img', { name: /crop preview/i })).toHaveAttribute('data-rotation', '90');
    expect(await screen.findByRole('img', { name: /crop preview/i })).toHaveAttribute('data-crop-size', '432x371');

    await user.click(screen.getByRole('button', { name: /undo/i }));

    expect(await screen.findByRole('img', { name: /crop preview/i })).toHaveAttribute('data-rotation', '0');
    expect(await screen.findByRole('img', { name: /crop preview/i })).toHaveAttribute('data-crop-size', '576x278');

    await user.click(screen.getByRole('button', { name: /undo/i }));

    expect(await screen.findByRole('img', { name: /crop preview/i })).toHaveAttribute('data-crop-size', '486x278');
  });

  it('clears loading state when a newer invalid upload supersedes a pending load', async () => {
    const user = userEvent.setup({ applyAccept: false });
    let resolveSession: ((session: ImageSession) => void) | undefined;
    mockValidateImageFile
      .mockReturnValueOnce({ ok: true })
      .mockReturnValueOnce({
        ok: false,
        code: 'unsupported-type',
        message: 'Unsupported test image.'
      });
    mockDetectImageCapabilities.mockReturnValue(mockCapabilities);
    mockOpenImageSession.mockImplementation(
      async (file: File) =>
        await new Promise<ImageSession>((resolve) => {
          resolveSession = () => resolve(createMockSession(file));
        })
    );

    renderCropPage();

    await uploadImage(user, new File(['image-bytes'], 'pending.jpg', { type: 'image/jpeg' }));
    expect(await screen.findByRole('status')).toHaveTextContent(/opening image/i);

    await uploadImage(user, new File(['image-bytes'], 'studio.heic', { type: 'image/heic' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Unsupported test image.');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    resolveSession?.(createMockSession(new File(['image-bytes'], 'pending.jpg', { type: 'image/jpeg' })));
  });

  it('shows an accessible error when validation rejects the upload', async () => {
    const user = userEvent.setup({ applyAccept: false });
    mockValidateImageFile.mockReturnValue({
      ok: false,
      code: 'unsupported-type',
      message: 'Unsupported test image.'
    });

    renderCropPage();

    await uploadImage(user, new File(['image-bytes'], 'studio.heic', { type: 'image/heic' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Unsupported test image.');
    expect(mockValidateImageFile).toHaveBeenCalledWith(expect.objectContaining({ type: 'image/heic' }));
    expect(mockOpenImageSession).not.toHaveBeenCalled();
  });

  it('opens the export sheet with the current crop resolution', async () => {
    const user = userEvent.setup();
    setupMocks();

    renderCropPage();

    await uploadImage(user);
    await screen.findByRole('img', { name: /crop preview/i });
    await user.click(screen.getByRole('button', { name: /export/i }));

    expect(screen.getByRole('dialog', { name: /download image/i })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('911 x 521 px')).toBeInTheDocument();
    });
    expect(screen.getByLabelText(/format/i)).toHaveValue('original');
  });
});
