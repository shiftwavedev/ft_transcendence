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
    <div className="mb-6 min-h-[3rem] flex items-center justify-center px-4">
      {status === 'connecting' && (
        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-game-elevated text-game-secondary font-medium text-sm animate-pulse max-w-full">
          {t('pages.game.status.connecting')}
        </span>
      )}
      {status === 'connected' && (
        <div className="w-full flex flex-col items-center gap-2">
          {(!gameState || gameState.status === 'waiting') && (
            <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-game-elevated border border-game-border w-full max-w-sm">
              <span className="relative flex h-3 w-3 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-game-accent opacity-60"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-game-accent"></span>
              </span>
              <span className="text-game-primary font-medium text-sm leading-snug">
                {t('pages.game.status.waitingForPlayers', {
                  current: (gameState ? gameState.players.length : 1).toString(),
                  max: (gameMode === '1v1v1' ? 3 : 2).toString(),
                })}
              </span>
            </div>
          )}
          {gameState && gameState.status === 'playing' && (
            <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-game-accent/15 text-game-accent border border-game-accent/30 font-semibold shadow-sm text-sm max-w-full text-center">
              {t('pages.game.status.turn', {
                username: gameState.players[gameState.currentPlayer]?.username,
              })}
            </span>
          )}
        </div>
      )}
      {status === 'error' && (
        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-game-danger/10 text-game-danger border border-game-danger/30 font-medium text-sm max-w-full text-center">
          {t('pages.game.status.error', { message: error || '' })}
        </span>
      )}
    </div>
  );
}
