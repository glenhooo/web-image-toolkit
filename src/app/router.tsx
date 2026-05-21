import { Suspense, lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from './AppShell';
import { useI18n } from '../shared/i18n/I18nProvider';
import { HomePage } from '../routes/home/HomePage';
import { NotFoundPage } from '../routes/not-found/NotFoundPage';

const CropPage = lazy(() => import('../routes/crop/CropPage'));
const RedactPage = lazy(() => import('../routes/redact/RedactPage'));
const StitchPage = lazy(() => import('../routes/stitch/StitchPage'));
const WatermarkPage = lazy(() => import('../routes/watermark/WatermarkPage'));

function ToolFallback() {
  const { copy } = useI18n();

  return (
    <div role="status" aria-live="polite" aria-label={copy.common.loadingTool}>
      {copy.common.loadingTool}...
    </div>
  );
}

export const routes = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      {
        path: 'crop',
        element: (
          <Suspense fallback={<ToolFallback />}>
            <CropPage />
          </Suspense>
        ),
      },
      {
        path: 'redact',
        element: (
          <Suspense fallback={<ToolFallback />}>
            <RedactPage />
          </Suspense>
        ),
      },
      {
        path: 'watermark',
        element: (
          <Suspense fallback={<ToolFallback />}>
            <WatermarkPage />
          </Suspense>
        ),
      },
      {
        path: 'stitch',
        element: (
          <Suspense fallback={<ToolFallback />}>
            <StitchPage />
          </Suspense>
        ),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
