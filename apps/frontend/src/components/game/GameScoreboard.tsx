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
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
        <h3 className="text-xl font-bold mb-6 text-slate-800 border-b border-slate-100 pb-4">
          {t('pages.game.scoreboard.title')}
        </h3>
        <div className="space-y-3">
          {gameState.players.map((p, index) => {
            const isActive = index === gameState.currentPlayer && gameState.status === 'playing';
            return (
              <div
                key={p.userId}
                className={`relative p-4 rounded-xl transition-all duration-300 ${
                  isActive
                    ? 'bg-indigo-50 border-2 border-indigo-500 shadow-md transform scale-105'
                    : 'bg-slate-50 border border-slate-100 hover:border-slate-300'
                }`}
              >
                {isActive && (
                  <div className="absolute -right-2 -top-2 w-6 h-6 bg-indigo-500 rounded-full flex items-center justify-center text-white text-xs shadow-sm animate-bounce">
                    {t('pages.game.scoreboard.wait')}
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <div className="flex flex-col items-start">
                    <span
                      className={`font-bold ${isActive ? 'text-indigo-900' : 'text-slate-700'}`}
                    >
                      {p.username}
                    </span>
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      {t('pages.game.scoreboard.symbol')}{' '}
                      <span
                        className={`font-black text-lg ${p.symbol === 'X' ? 'text-indigo-500' : p.symbol === 'O' ? 'text-rose-500' : 'text-emerald-500'}`}
                      >
                        {p.symbol}
                      </span>
                    </span>
                  </div>
                  <div className="text-3xl font-black text-slate-800">{p.score || 0}</div>
                </div>
              </div>
            );
          })}
        </div>

        {gameState.status === 'finished' && (
          <div className="mt-6 p-4 bg-gradient-to-r from-emerald-100 to-teal-100 text-emerald-900 rounded-xl text-center border border-emerald-200 shadow-inner animate-pulse">
            <p className="font-black text-lg">{t('pages.game.status.matchFinished')}</p>
            {/* The individual winner message can be handled here or in overlay, but keeping score context here is fine */}
          </div>
        )}
      </div>
    </div>
  );
}
