import type { GameState } from '@ft-transcendence/shared-types';

import { useTranslation } from '../../hooks/useTranslation';

interface GameScoreboardProps {
  gameState: GameState | null;
}

export function GameScoreboard({ gameState }: GameScoreboardProps) {
  const { t } = useTranslation();

  if (!gameState) return null;

  return (
    <div className="w-full xl:w-72 flex flex-col gap-6">
      <div className="bg-game-surface p-6 rounded-xl shadow-sm border border-game-border">
        <h2 className="text-xl font-bold mb-6 text-game-primary border-b border-game-border pb-4">
          {t('pages.game.scoreboard.title')}
        </h2>
        <div className="space-y-3">
          {gameState.players.map((p, index) => {
            const isActive = index === gameState.currentPlayer && gameState.status === 'playing';
            return (
              <div
                key={p.userId}
                className={`relative p-4 rounded-xl transition-all duration-300 ${
                  isActive
                    ? 'bg-game-elevated border-2 border-game-accent shadow-md transform scale-105'
                    : 'bg-game-elevated border border-game-border hover:border-game-border-accent'
                }`}
              >
                {isActive && (
                  <div className="absolute -right-3 -top-3 px-2 py-0.5 bg-game-accent rounded-full flex items-center justify-center text-game-on-accent text-[10px] font-bold shadow-sm animate-bounce whitespace-nowrap">
                    {t('pages.game.scoreboard.wait')}
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <div className="flex flex-col items-start">
                    <span
                      className={`font-bold ${isActive ? 'text-game-accent' : 'text-game-primary'}`}
                    >
                      {p.username}
                    </span>
                    <span className="text-xs text-game-muted flex items-center gap-1">
                      {t('pages.game.scoreboard.symbol')}{' '}
                      <span
                        className={`font-black text-lg ${p.symbol === 'X' ? 'text-game-accent' : p.symbol === 'O' ? 'text-game-cta' : 'text-game-success'}`}
                      >
                        {p.symbol}
                      </span>
                    </span>
                  </div>
                  <div className="text-3xl font-black font-mono text-game-primary">
                    {p.score || 0}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {gameState.status === 'finished' && (
          <div className="mt-6 p-4 bg-game-success/15 text-game-success rounded-xl text-center border border-game-success/30 shadow-inner animate-pulse">
            <p className="font-black text-lg">{t('pages.game.status.matchFinished')}</p>
            {/* The individual winner message can be handled here or in overlay, but keeping score context here is fine */}
          </div>
        )}
      </div>
    </div>
  );
}
