import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, vi } from 'vitest';
import { I18nProvider } from '../../i18n/I18nProvider';
import { ExportSheet } from '../ExportSheet';

const formats = [
  { label: 'Original format', value: 'original' as const },
  { label: 'PNG', value: 'png' as const },
  { label: 'WebP', value: 'webp' as const }
];

function renderExportSheet(
  props: Partial<React.ComponentProps<typeof ExportSheet>> = {}
) {
  return render(
    <I18nProvider>
      <ExportSheet
        open
        defaultFormat="png"
        resolutionLabel="1200 x 800"
        formats={formats}
        formatHint="Choose the file format for this export."
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        {...props}
      />
    </I18nProvider>
  );
}

describe('ExportSheet', () => {
  beforeEach(() => {
    window.localStorage.setItem('web-image-toolkit:locale', 'en');
  });

  afterEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('lang');
  });

  it('hides quality for PNG and shows quality after switching to WebP', async () => {
    const user = userEvent.setup();
    renderExportSheet();

    expect(screen.queryByLabelText(/quality/i)).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/format/i), 'webp');

    expect(screen.getByLabelText(/quality/i)).toBeInTheDocument();
  });

  it('renders nothing when closed', () => {
    renderExportSheet({ open: false });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('submits PNG without quality', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderExportSheet({ onSubmit });

    await user.click(screen.getByRole('button', { name: /download/i }));

    expect(onSubmit).toHaveBeenCalledWith({ format: 'png', quality: undefined });
  });

  it('submits WebP with decimal quality', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderExportSheet({ onSubmit });

    await user.selectOptions(screen.getByLabelText(/format/i), 'webp');
    await user.click(screen.getByRole('button', { name: /download/i }));

    expect(onSubmit).toHaveBeenCalledWith({ format: 'webp', quality: 0.92 });
  });

  it('uses the first available format when defaultFormat is unavailable', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderExportSheet({
      defaultFormat: 'original',
      formats: [
        { label: 'PNG', value: 'png' },
        { label: 'WebP', value: 'webp' }
      ],
      onSubmit
    });

    expect(screen.getByLabelText(/format/i)).toHaveValue('png');

    await user.click(screen.getByRole('button', { name: /download/i }));

    expect(onSubmit).toHaveBeenCalledWith({ format: 'png', quality: undefined });
  });

  it('closes on Escape and restores focus to the opening control', async () => {
    const user = userEvent.setup();

    function ExportSheetHarness() {
      const [open, setOpen] = useState(false);

      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open export
          </button>
          <ExportSheet
            open={open}
            defaultFormat="png"
            resolutionLabel="1200 x 800"
            formats={formats}
            formatHint="Choose the file format for this export."
            onClose={() => setOpen(false)}
            onSubmit={vi.fn()}
          />
        </>
      );
    }

    render(
      <I18nProvider>
        <ExportSheetHarness />
      </I18nProvider>
    );

    const openButton = screen.getByRole('button', { name: /open export/i });
    await user.click(openButton);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByLabelText(/format/i)).toHaveFocus();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(openButton).toHaveFocus();
  });

  it('updates the selected format when defaultFormat changes while open', () => {
    const { rerender } = renderExportSheet({ defaultFormat: 'png' });

    rerender(
      <I18nProvider>
        <ExportSheet
          open
          defaultFormat="webp"
          resolutionLabel="1200 x 800"
          formats={formats}
          formatHint="Choose the file format for this export."
          onClose={vi.fn()}
          onSubmit={vi.fn()}
        />
      </I18nProvider>
    );

    expect(screen.getByLabelText(/format/i)).toHaveValue('webp');
    expect(screen.getByLabelText(/quality/i)).toBeInTheDocument();
  });
});
