import type { GameState } from '@ft-transcendence/shared-types';

import { useTranslation } from '../../hooks/useTranslation';

interface GameStatusProps {
  status: 'connecting' | 'connected' | 'error' | 'disconnected';
  gameState: GameState | null;
  gameMode: '1v1' | '1v1v1' | null;
  error: string | null;
}

export function GameStatus({ status, gameState, gameMode, error }: GameStatusProps) {
  const { t } = useTranslation();

  return (
    <div className="mb-8 min-h-[3rem] flex items-center justify-center">
      {status === 'connecting' && (
        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-100 text-slate-600 font-medium text-sm animate-pulse">
          {t('pages.game.status.connecting')}
        </span>
      )}
      {status === 'connected' && (
        <div className="space-y-2">
          {(!gameState || gameState.status === 'waiting') && (
            <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-medium shadow-sm">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
              </span>
              {t('pages.game.status.waitingForPlayers', {
                current: (gameState ? gameState.players.length : 1).toString(),
                max: (gameMode === '1v1v1' ? 3 : 2).toString(),
              })}
            </span>
          )}
          {gameState && gameState.status === 'playing' && (
            <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-bolder shadow-sm">
              {t('pages.game.status.turn', {
                username: gameState.players[gameState.currentPlayer]?.username,
              })}
            </span>
          )}
        </div>
      )}
      {status === 'error' && (
        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-50 text-red-600 border border-red-200 font-medium">
          {t('pages.game.status.error', { message: error || '' })}
        </span>
      )}
    </div>
  );
}
