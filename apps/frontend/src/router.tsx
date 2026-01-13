import { createBrowserRouter, RouterProvider } from 'react-router-dom';

// Temporay page during migration
function HomePage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">ft_transcendence v2</h1>
        <p className="text-gray-600">React configuration is working! 🎉</p>
        <p className="text-sm text-gray-500 mt-4">
          Phase 3.1.1 :: Configuration React + Vite completed
        </p>
      </div>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '*',
    element: (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">404 Page Not Found</h1>
          <p className="text-gray-600">The page you are looking for does not exist.</p>
          <a href="/" className="mt-4 inline-block text-blue-600 hover:text-blue-800">
            Go back to home
          </a>
        </div>
      </div>
    ),
  },
]);

export function Router() {
  return <RouterProvider router={router} />;
}
