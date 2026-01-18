import { Card } from '../components/ui/Card';
import { useTranslation } from '../hooks/useTranslation';

/**
 * About page with project information
 */
export function AboutPage() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center justify-center p-8">
      <h1 className="text-4xl font-bold text-gray-900 mb-8">{t('pages.about.title')}</h1>
      <Card className="mb-8 max-w-2xl">
        <h2 className="text-2xl font-semibold text-gray-900 mb-4">ft_transcendence</h2>
        <p className="text-center text-lg text-gray-700">{t('pages.about.description')}</p>
      </Card>
    </div>
  );
}
