import { lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { ROUTE_PATTERNS } from '@/routes';

const NovelsPage = lazy(() => import('@/pages/NovelsPage'));
const LibrariesPage = lazy(() => import('@/pages/LibrariesPage'));
const LibraryDetailPage = lazy(() => import('@/pages/LibraryDetailPage'));
const RequestsPage = lazy(() => import('@/pages/RequestsPage'));
const SourcesPage = lazy(() => import('@/pages/SourcesPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
const NovelPage = lazy(() => import('@/pages/NovelPage'));
const ReaderPage = lazy(() => import('@/pages/ReaderPage'));
const MergedReaderPage = lazy(() => import('@/pages/MergedReaderPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

export const router = createBrowserRouter([
  {
    path: ROUTE_PATTERNS.NOVELS,
    element: <Layout />,
    children: [
      {
        index: true,
        element: <NovelsPage />,
      },
      {
        path: 'libraries',
        element: <LibrariesPage />,
      },
      {
        path: 'libraries/:libraryId',
        element: <LibraryDetailPage />,
      },
      {
        path: 'requests',
        element: <RequestsPage />,
      },
      {
        path: 'sources',
        element: <SourcesPage />,
      },
      {
        path: 'settings',
        element: <SettingsPage />,
      },
      {
        path: 'novels/:novelId',
        element: <NovelPage />,
      },
      {
        path: 'chapters/:chapterId',
        element: <ReaderPage />,
      },
      {
        path: 'merged-chapters/:mergedId',
        element: <MergedReaderPage />,
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
]);
