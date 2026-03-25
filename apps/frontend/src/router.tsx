import { createBrowserRouter, RouterProvider } from 'react-router-dom';

import { AdminRoute, ProtectedRoute, RootLayout } from './components/layout';
import { AboutPage } from './pages/AboutPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { GameLobbyPage } from './pages/GameLobbyPage';
import { GamePage } from './pages/GamePage';
import { HomePage } from './pages/HomePage.tsx';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { TermsOfServicePage } from './pages/TermsOfServicePage';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { RegisterPage } from './pages/RegisterPage';
import { SettingsPage } from './pages/SettingsPage';

/**
 * Application router configuration with layouts
 */
export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: 'login',
        element: <LoginPage />,
      },
      {
        path: 'register',
        element: <RegisterPage />,
      },
      {
        path: 'game',
        element: <ProtectedRoute />,
        children: [
          {
            index: true,
            element: <GameLobbyPage />,
          },
          {
            path: ':roomId',
            element: <GamePage />,
          },
        ],
      },
      {
        path: 'about',
        element: <AboutPage />,
      },
      {
        path: 'privacy',
        element: <PrivacyPolicyPage />,
      },
      {
        path: 'terms',
        element: <TermsOfServicePage />,
      },
      {
        path: 'profile',
        element: <ProtectedRoute />,
        children: [
          {
            index: true,
            element: <SettingsPage />,
          },
        ],
      },
      {
        path: 'users/:username',
        element: <ProtectedRoute />,
        children: [
          {
            index: true,
            element: <ProfilePage />,
          },
        ],
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
      {
        path: 'admin',
        element: <AdminRoute />,
        children: [
          {
            path: 'dashboard',
            element: <AdminDashboardPage />,
          },
        ],
      },
    ],
  },
]);

/**
 * Router provider component
 */
export function Router() {
  return <RouterProvider router={router} />;
}
