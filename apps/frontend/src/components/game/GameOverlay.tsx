import type { GameState } from '@ft-transcendence/shared-types';

interface GameOverlayProps {
  gameState: GameState | null;
  currentUserId?: number;
}

export function GameOverlay({ gameState, currentUserId }: GameOverlayProps) {
  if (!gameState) return null;

  // Round Winner Logic
  if (gameState.winner && gameState.status === 'playing') {
    return (
      <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/60 backdrop-blur-[2px] rounded-2xl animate-in fade-in duration-300">
        <div className="bg-white p-6 rounded-2xl shadow-2xl border-4 border-indigo-100 transform animate-bounce-short">
          <p className="text-2xl font-black text-slate-800 text-center mb-2">Round Finished!</p>
          <p className="text-lg font-bold text-indigo-600 text-center">
            {gameState.winner === currentUserId
              ? 'You win the round!'
              : `${gameState.players.find((p) => p.userId === gameState.winner)?.username} wins the round!`}
          </p>
          <p className="text-sm text-slate-400 text-center mt-4 font-medium">
            Next round starting soon...
          </p>
        </div>
      </div>
    );
  }

  // Match Winner logic could also go here if we wanted an overlay instead of just a banner
  return null;
}
