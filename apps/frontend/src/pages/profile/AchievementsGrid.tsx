import type { AchievementEntry } from '@ft-transcendence/shared-types';
import { useState } from 'react';

import { Card } from '../../components/ui/Card';
import { useTranslation } from '../../hooks/useTranslation';

export function AchievementsGrid({ achievements }: { achievements: AchievementEntry[] }) {
  const { t } = useTranslation();
  const recentThresholdMs = 60_000;
  const now = Date.now();

  const [dismissed, setDismissed] = useState<Set<string>>(() => {
    const stored = sessionStorage.getItem('seenAchievements');
    return new Set(stored ? JSON.parse(stored) : []);
  });

  const newlyUnlocked = achievements.filter(
    (a) =>
      a.unlockedAtMs !== null && now - a.unlockedAtMs < recentThresholdMs && !dismissed.has(a.key)
  );

  const dismiss = (key: string) => {
    const next = new Set(dismissed).add(key);
    setDismissed(next);
    sessionStorage.setItem('seenAchievements', JSON.stringify([...next]));
  };

  return (
    <div className="w-full flex flex-col gap-4">
      {newlyUnlocked.map((a) => (
        <div
          key={a.key}
          className="flex items-center justify-between gap-4 px-5 py-4 rounded-xl border border-game-border-accent bg-game-elevated shadow-lg"
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl">{a.icon}</span>
            <div>
              <p className="text-sm font-semibold text-game-accent">
                {t('userProfile.achievements.unlocked')}
              </p>
              <p className="font-bold text-game-primary">
                {String(t(`userProfile.achievements.list.${a.key}.name`))}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => dismiss(a.key)}
            className="text-game-muted hover:text-game-primary transition-colors text-xl leading-none"
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      ))}

      <Card className="w-full">
        <h2 className="text-2xl font-bold mb-6 text-game-primary border-b border-game-border pb-2">
          {t('userProfile.achievements.title')}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {achievements.map((a) => {
            const unlocked = a.unlockedAtMs !== null;
            const name = String(t(`userProfile.achievements.list.${a.key}.name`));
            const description = String(t(`userProfile.achievements.list.${a.key}.description`));
            return (
              <div
                key={a.key}
                title={description}
                className={`flex flex-col items-center gap-2 rounded-xl p-4 text-center transition-colors border ${
                  unlocked
                    ? 'border-game-border-accent bg-game-elevated'
                    : 'border-game-border bg-game-base grayscale'
                }`}
              >
                <span className="text-3xl">{a.icon}</span>
                <p
                  className={`text-xs font-semibold leading-tight ${unlocked ? 'text-game-primary' : 'text-game-muted'}`}
                >
                  {name}
                </p>
                {unlocked && (
                  <p className="text-xs text-game-muted">
                    {new Date(a.unlockedAtMs!).toLocaleDateString()}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
