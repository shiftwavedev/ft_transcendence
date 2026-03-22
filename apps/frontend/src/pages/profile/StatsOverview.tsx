import type { PlayerStats } from '@ft-transcendence/shared-types';

import { Card } from '../../components/ui/Card';
import { useTranslation } from '../../hooks/useTranslation';

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string | number;
  icon?: string;
}) {
  return (
    <div className="bg-game-elevated rounded-lg p-4 text-center">
      {icon && <div className="text-3xl mb-2">{icon}</div>}
      <p className="text-game-secondary text-sm">{label}</p>
      <p className="text-2xl font-bold font-mono text-game-primary">{value}</p>
    </div>
  );
}

export function StatsOverview({ stats }: { stats: PlayerStats }) {
  const { t } = useTranslation();

  return (
    <Card className="w-full">
      <h2 className="text-2xl font-bold mb-6 text-game-primary border-b border-game-border pb-2">
        {t('userProfile.stats.title')}
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label={String(t('userProfile.stats.gamesPlayed'))}
          value={stats.gamesPlayed}
          icon="🎮"
        />
        <StatCard
          label={String(t('userProfile.stats.gamesWon'))}
          value={stats.gamesWon}
          icon="🏆"
        />
        <StatCard
          label={String(t('userProfile.stats.gamesLost'))}
          value={stats.gamesLost}
          icon="💔"
        />
        <StatCard
          label={String(t('userProfile.stats.gamesDrawn'))}
          value={stats.gamesDraw}
          icon="🤝"
        />
      </div>
      <div className="mt-6 text-center">
        <p className="text-game-secondary">{t('userProfile.stats.winRate')}</p>
        <p className="text-4xl font-bold">{stats.winRate?.toFixed(1)}%</p>
      </div>
    </Card>
  );
}
