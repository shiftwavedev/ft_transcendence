import { useParams } from 'react-router-dom';

import { GameCanvas } from '../components/game/GameCanvas';
import { GameOverlay } from '../components/game/GameOverlay';
import { GameScoreboard } from '../components/game/GameScoreboard';
import { GameStatistics } from '../components/game/GameStatistics';
import { GameStatus } from '../components/game/GameStatus';
import { Card } from '../components/ui/Card';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useGameRoom } from '../hooks/useGameRoom';
import { useTranslation } from '../hooks/useTranslation';

/**
 * Game page component
 */
export function GamePage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  useDocumentTitle(t('pages.game.pageTitle') as string);
  const { roomId } = useParams<{ roomId: string }>();

  // Get game mode and room name from sessionStorage (set by GameSelectionModal)
  const gameMode = sessionStorage.getItem('gameMode') as '1v1' | '1v1v1' | null;
  const roomName = sessionStorage.getItem('roomName');

  // Connect to game room via WebSocket
  const { gameState, sendMove, status, error, playerIndex } = useGameRoom({
    roomId: roomId || '',
    enabled: !!roomId,
  });

  return (
    <div className="flex-1 bg-game-base">
      <div className="max-w-6xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-display text-game-primary tracking-tight">
            {roomName || t('pages.game.title')}
          </h1>
          <p className="text-game-secondary mt-1 text-sm">
            {user?.username
              ? `${t('pages.game.player')}: ${user.username}`
              : t('pages.game.subtitle')}
          </p>
        </div>

        <Card variant="elevated" className="text-center p-8 shadow-2xl rounded-2xl">
          <GameStatus status={status} gameState={gameState} gameMode={gameMode} error={error} />

          <div className="flex flex-col xl:flex-row gap-8 items-center xl:items-start justify-center">
            {/* Left Sidebar: Score & Players */}
            <div className="w-full max-w-md xl:w-72 order-2 xl:order-1">
              <GameScoreboard gameState={gameState} />
            </div>

            {/* Center: Game Board */}
            <div className="flex-1 w-full order-1 xl:order-2 flex flex-col items-center">
              <div className="flex justify-center w-full relative">
                <GameOverlay gameState={gameState} currentUserId={user?.id} />

                <GameCanvas
                  roomId={roomId}
                  mode={gameMode}
                  gameState={gameState}
                  onCellClick={sendMove}
                  playerIndex={playerIndex}
                />
              </div>
            </div>

            {/* Right Sidebar: Statistics */}
            <div className="w-full max-w-md xl:w-72 order-3">
              <GameStatistics gameState={gameState} />
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
