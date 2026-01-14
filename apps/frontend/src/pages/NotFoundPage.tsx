import { Link } from 'react-router-dom';

import { Button } from '../components/ui/Button';

/**
 * 404 Not Found page
 */
export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-gray-900 mb-4">404</h1>
        <h2 className="text-2xl font-semibold text-gray-700 mb-2">Page Not Found</h2>
        <p className="text-gray-600 mb-8">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link to="/">
          <Button variant="primary">Go back home</Button>
        </Link>
      </div>
    </div>
  );
}
