import { Card } from '../components/ui/Card';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useTranslation } from '../hooks/useTranslation';

/**
 * Terms of Service page available in all languages
 */
export function TermsOfServicePage() {
  const { t, tArray } = useTranslation();
  useDocumentTitle(t('pages.tos.title'));

  return (
    <div className="flex flex-col items-center p-8">
      <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold font-display text-game-primary mb-8 text-center">
        {t('pages.tos.title')}
      </h1>

      <div className="w-full max-w-4xl space-y-6">
        <Card variant="bordered">
          <div className="prose prose-sm max-w-none">
            <p className="text-game-secondary">{t('pages.tos.sections.introduction')}</p>
          </div>
        </Card>

        <Card variant="bordered">
          <h2 className="mb-4 text-xl font-semibold text-game-primary">
            {t('pages.tos.sections.acceptance.title')}
          </h2>
          <div className="prose prose-sm max-w-none">
            <p className="text-game-secondary">{t('pages.tos.sections.acceptance.content')}</p>
          </div>
        </Card>

        <Card variant="bordered">
          <h2 className="mb-4 text-xl font-semibold text-game-primary">
            {t('pages.tos.sections.description.title')}
          </h2>
          <div className="prose prose-sm max-w-none">
            <p className="text-game-secondary mb-3">{t('pages.tos.sections.description.intro')}</p>
            <ul className="list-disc list-inside text-game-secondary space-y-2">
              {tArray('pages.tos.sections.description.items').map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        </Card>

        <Card variant="bordered">
          <h2 className="mb-4 text-xl font-semibold text-game-primary">
            {t('pages.tos.sections.accounts.title')}
          </h2>
          <div className="prose prose-sm max-w-none">
            <p className="text-game-secondary mb-3">{t('pages.tos.sections.accounts.intro')}</p>
            <ul className="list-disc list-inside text-game-secondary space-y-2">
              {tArray('pages.tos.sections.accounts.items').map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        </Card>

        <Card variant="bordered">
          <h2 className="mb-4 text-xl font-semibold text-game-primary">
            {t('pages.tos.sections.conduct.title')}
          </h2>
          <div className="prose prose-sm max-w-none">
            <p className="text-game-secondary mb-3">{t('pages.tos.sections.conduct.intro')}</p>
            <ul className="list-disc list-inside text-game-secondary space-y-2">
              {tArray('pages.tos.sections.conduct.items').map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        </Card>

        <Card variant="bordered">
          <h2 className="mb-4 text-xl font-semibold text-game-primary">
            {t('pages.tos.sections.ip.title')}
          </h2>
          <div className="prose prose-sm max-w-none">
            <p className="text-game-secondary">{t('pages.tos.sections.ip.content')}</p>
          </div>
        </Card>

        <Card variant="bordered">
          <h2 className="mb-4 text-xl font-semibold text-game-primary">
            {t('pages.tos.sections.liability.title')}
          </h2>
          <div className="prose prose-sm max-w-none">
            <p className="text-game-secondary">{t('pages.tos.sections.liability.content')}</p>
          </div>
        </Card>

        <Card variant="bordered">
          <h2 className="mb-4 text-xl font-semibold text-game-primary">
            {t('pages.tos.sections.termination.title')}
          </h2>
          <div className="prose prose-sm max-w-none">
            <p className="text-game-secondary">{t('pages.tos.sections.termination.content')}</p>
          </div>
        </Card>

        <Card variant="bordered">
          <h2 className="mb-4 text-xl font-semibold text-game-primary">
            {t('pages.tos.sections.changes.title')}
          </h2>
          <div className="prose prose-sm max-w-none">
            <p className="text-game-secondary">{t('pages.tos.sections.changes.content')}</p>
          </div>
        </Card>

        <Card variant="bordered">
          <h2 className="mb-4 text-xl font-semibold text-game-primary">
            {t('pages.tos.sections.contact.title')}
          </h2>
          <div className="prose prose-sm max-w-none">
            <p className="text-game-secondary">{t('pages.tos.sections.contact.content')}</p>
          </div>
        </Card>
      </div>
    </div>
  );
}
