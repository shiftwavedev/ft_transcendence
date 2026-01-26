import { GameCanvas } from '../components/game/GameCanvas';
import { Header } from '../components/layout/Header';
import { Card } from '../components/ui/Card';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../hooks/useTranslation';

/**
 * Game page component
 */
export function GamePage() {
  const { user } = useAuth();
  const { t } = useTranslation();

  return (
    <div className="flex-1">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <Header
          title={t('pages.game.title')}
          subtitle={t('pages.game.subtitle')}
          level={1}
          className="mb-12"
        />

        <Card variant="elevated" className="text-center p-8">
          <h2 className="text-2xl font-bold mb-4">
            {t('pages.game.welcome')} {user?.username}
          </h2>
          <p className="text-gray-600 mb-6"></p>
          <div className="flex justify-center">
            <GameCanvas />
          </div>
        </Card>
      </div>
    </div>
  );
}
