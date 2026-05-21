import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach } from 'vitest';
import { router } from '../router';

function renderAt(pathname: string) {
  const memoryRouter = createMemoryRouter(router.routes, {
    initialEntries: [pathname]
  });

  return render(<RouterProvider router={memoryRouter} />);
}

beforeEach(() => {
  window.localStorage.setItem('web-image-toolkit:locale', 'en');
});

afterEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute('lang');
});

describe('router smoke', () => {
  it('renders the home page with primary routes', async () => {
    renderAt('/');

    expect(await screen.findByRole('heading', { name: 'Local Image Toolkit' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /crop image/i })).toHaveAttribute('href', '/crop');
    expect(screen.getByRole('link', { name: /redact image/i })).toHaveAttribute('href', '/redact');
    expect(screen.getByRole('link', { name: /text watermark/i })).toHaveAttribute('href', '/watermark');
    expect(screen.getByRole('link', { name: /stitch images/i })).toHaveAttribute('href', '/stitch');
  });

  it('switches the shell and home page copy to Chinese', async () => {
    const user = userEvent.setup();
    renderAt('/');

    expect(await screen.findByRole('heading', { name: 'Local Image Toolkit' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /switch language to chinese/i }));

    expect(await screen.findByRole('heading', { name: '本地图像工具箱' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /裁剪图片/ })).toHaveAttribute('href', '/crop');
    expect(screen.getByRole('link', { name: /文字水印/ })).toHaveAttribute('href', '/watermark');
    expect(screen.getByRole('link', { name: /图片拼接/ })).toHaveAttribute('href', '/stitch');
    expect(screen.getByText('仅在本地处理')).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('lang', 'zh-CN');
  });

  it('renders the not-found experience for unknown routes', async () => {
    renderAt('/does-not-exist');

    expect(await screen.findByRole('heading', { name: 'Not found' })).toBeInTheDocument();
  });
});
