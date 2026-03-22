import { Card } from '../components/ui/Card';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useTranslation } from '../hooks/useTranslation';

/**
 * Privacy Policy page with data protection information
 */
export function PrivacyPolicyPage() {
  const { t } = useTranslation();
  useDocumentTitle(t('pages.privacy.title') as string);

  return (
    <div className="flex flex-col items-center p-8">
      <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold font-display text-game-primary mb-8 text-center">
        {t('pages.privacy.title')}
      </h1>

      <div className="w-full max-w-4xl space-y-6">
        <Card variant="bordered">
          <div className="prose prose-sm max-w-none">
            <p className="text-game-secondary">{t('pages.privacy.sections.introduction')}</p>
          </div>
        </Card>

        <Card variant="bordered">
          <h2 className="mb-4 text-xl font-semibold text-game-primary">
            {t('pages.privacy.sections.dataCollection.title')}
          </h2>
          <div className="prose prose-sm max-w-none">
            <p className="text-game-secondary mb-3">
              {t('pages.privacy.sections.dataCollection.intro')}
            </p>
            <ul className="list-disc list-inside text-game-secondary space-y-2">
              {(t('pages.privacy.sections.dataCollection.items') as string[]).map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        </Card>

        <Card variant="bordered">
          <h2 className="mb-4 text-xl font-semibold text-game-primary">
            {t('pages.privacy.sections.dataUsage.title')}
          </h2>
          <div className="prose prose-sm max-w-none">
            <p className="text-game-secondary mb-3">
              {t('pages.privacy.sections.dataUsage.intro')}
            </p>
            <ul className="list-disc list-inside text-game-secondary space-y-2">
              {(t('pages.privacy.sections.dataUsage.items') as string[]).map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        </Card>

        <Card variant="bordered">
          <h2 className="mb-4 text-xl font-semibold text-game-primary">
            {t('pages.privacy.sections.userRights.title')}
          </h2>
          <div className="prose prose-sm max-w-none">
            <p className="text-game-secondary mb-3">
              {t('pages.privacy.sections.userRights.intro')}
            </p>
            <ul className="list-disc list-inside text-game-secondary space-y-2">
              {(t('pages.privacy.sections.userRights.items') as string[]).map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        </Card>

        <Card variant="bordered">
          <h2 className="mb-4 text-xl font-semibold text-game-primary">
            {t('pages.privacy.sections.dataRetention.title')}
          </h2>
          <div className="prose prose-sm max-w-none">
            <p className="text-game-secondary mb-3">
              {t('pages.privacy.sections.dataRetention.intro')}
            </p>
            <ul className="list-disc list-inside text-game-secondary space-y-2">
              {(t('pages.privacy.sections.dataRetention.items') as string[]).map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
            <p className="text-game-secondary mt-3">
              {t('pages.privacy.sections.dataRetention.outro')}
            </p>
          </div>
        </Card>

        <Card variant="bordered">
          <h2 className="mb-4 text-xl font-semibold text-game-primary">
            {t('pages.privacy.sections.contact.title')}
          </h2>
          <div className="prose prose-sm max-w-none">
            <p className="text-game-secondary mb-3">{t('pages.privacy.sections.contact.intro')}</p>
            <ul className="list-disc list-inside text-game-secondary space-y-2">
              {(t('pages.privacy.sections.contact.items') as string[]).map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        </Card>
      </div>
    </div>
  );
}
