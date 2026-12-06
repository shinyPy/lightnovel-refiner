import { lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { ROUTE_PATTERNS } from '@/routes';

const LibraryPage = lazy(() => import('@/pages/LibraryPage'));
const NovelPage = lazy(() => import('@/pages/NovelPage'));
const ReaderPage = lazy(() => import('@/pages/ReaderPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

export const router = createBrowserRouter([
  {
    path: ROUTE_PATTERNS.LIBRARY,
    element: <Layout />,
    children: [
      {
        index: true,
        element: <LibraryPage />,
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
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
]);
