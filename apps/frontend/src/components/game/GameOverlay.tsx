import type { GameState } from '@ft-transcendence/shared-types';

import { useTranslation } from '../../hooks/useTranslation';

interface GameOverlayProps {
  gameState: GameState | null;
  currentUserId?: number;
}

export function GameOverlay({ gameState, currentUserId }: GameOverlayProps) {
  const { t } = useTranslation();

  if (!gameState) return null;

  // Round Winner Logic
  if (gameState.winner && gameState.status === 'playing') {
    return (
      <div className="absolute inset-0 z-10 flex items-center justify-center bg-game-base/60 backdrop-blur-[2px] rounded-2xl animate-in fade-in duration-300">
        <div className="bg-game-surface p-6 rounded-2xl shadow-2xl border-4 border-game-border-accent transform animate-bounce-short">
          <p className="text-2xl font-black font-display text-game-primary text-center mb-2">
            {t('pages.game.status.roundFinished')}
          </p>
          <p className="text-lg font-bold text-game-accent text-center">
            {gameState.winner === currentUserId
              ? t('pages.game.status.youWinRound')
              : t('pages.game.status.playerWinsRound', {
                  username:
                    gameState.players.find((p) => p.userId === gameState.winner)?.username || '',
                })}
          </p>
          <p className="text-sm text-game-muted text-center mt-4 font-medium">
            {t('pages.game.status.nextRound')}
          </p>
        </div>
      </div>
    );
  }

  // Match Winner logic could also go here if we wanted an overlay instead of just a banner
  return null;
}
