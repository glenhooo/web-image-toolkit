import { render, screen } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach } from 'vitest';
import { routes } from '../../../app/router';

describe('app shell routes', () => {
  beforeEach(() => {
    window.localStorage.setItem('web-image-toolkit:locale', 'en');
  });

  afterEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('lang');
  });

  it('shows a return path for unknown routes', async () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ['/missing'],
    });

    render(<RouterProvider router={router} />);

    expect(
      await screen.findByRole('link', { name: /return home/i }),
    ).toHaveAttribute('href', '/');
  });

  it('shows local-only trust bullets on the home page', async () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ['/'],
    });

    render(<RouterProvider router={router} />);

    expect(await screen.findByText(/local only/i)).toBeInTheDocument();
    expect(screen.getByText(/high-quality export/i)).toBeInTheDocument();
    expect(screen.getByText(/mobile-friendly/i)).toBeInTheDocument();
  });

  it('lazy-loads the crop tool route through the real router', async () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ['/crop'],
    });

    render(<RouterProvider router={router} />);

    expect(await screen.findByRole('heading', { name: /drop an image to crop/i })).toBeInTheDocument();
  });

  it('lazy-loads the redact tool route through the real router', async () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ['/redact'],
    });

    render(<RouterProvider router={router} />);

    expect(await screen.findByRole('heading', { name: /drop an image to redact/i })).toBeInTheDocument();
  });

  it('lazy-loads the watermark tool route through the real router', async () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ['/watermark'],
    });

    render(<RouterProvider router={router} />);

    expect(await screen.findByRole('heading', { name: /drop an image to watermark/i })).toBeInTheDocument();
  });

  it('lazy-loads the stitch tool route through the real router', async () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ['/stitch'],
    });

    render(<RouterProvider router={router} />);

    expect(await screen.findByRole('heading', { name: /add images to stitch/i })).toBeInTheDocument();
  });
});
