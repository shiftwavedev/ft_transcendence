import { Link } from 'react-router-dom';

import { Button } from '../components/ui/Button';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useTranslation } from '../hooks/useTranslation';

/**
 * 404 Not Found page
 */
export function NotFoundPage() {
  const { t } = useTranslation();
  useDocumentTitle(t('pages.notFound.title') as string);

  return (
    <div className="flex-1 flex items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-6xl font-bold font-display text-game-accent mb-4">404</h1>
        <h2 className="text-2xl font-semibold text-game-primary mb-2">Page Not Found</h2>
        <p className="text-game-secondary mb-8">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link to="/">
          <Button variant="primary">Go back home</Button>
        </Link>
      </div>
    </div>
  );
}
