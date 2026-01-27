import { useParams } from 'react-router-dom';

import { GameCanvas } from '../components/game/GameCanvas';
import { Header } from '../components/layout/Header';
import { Card } from '../components/ui/Card';
import { useAuth } from '../hooks/useAuth';
import { useGameRoom } from '../hooks/useGameRoom';
import { useTranslation } from '../hooks/useTranslation';

/**
 * Game page component
 */
export function GamePage() {
  const { user } = useAuth();
  const { t } = useTranslation();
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
    <div className="flex-1">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <Header
          title={roomName || t('pages.game.title')}
          subtitle={
            user?.username
              ? `${t('pages.game.player')}: ${user.username}`
              : t('pages.game.subtitle')
          }
          level={1}
          className="mb-12"
        />

        <Card variant="elevated" className="text-center p-8">
          <h2 className="text-2xl font-bold mb-4">
            {t('pages.game.welcome')} {user?.username}
          </h2>

          {/* Connection status */}
          <div className="mb-4">
            {status === 'connecting' && <p className="text-blue-600">Connecting to game room...</p>}
            {status === 'connected' && gameState && (
              <div className="space-y-2">
                <p className="text-green-600">Connected! You are Player {playerIndex + 1}</p>
                {gameState.status === 'waiting' && (
                  <p className="text-yellow-600">
                    Waiting for players... ({gameState.players.length}/
                    {gameMode === '1v1v1' ? 3 : 2})
                  </p>
                )}
                {gameState.status === 'playing' && (
                  <p className="text-blue-600">
                    Game in progress - {gameState.players[gameState.currentPlayer]?.username}'s turn
                  </p>
                )}
                {gameState.status === 'finished' && (
                  <p className="text-purple-600 font-bold">
                    Game Over!{' '}
                    {gameState.winner !== null
                      ? `${gameState.players.find((p) => p.userId === gameState.winner)?.username} wins!`
                      : 'Draw!'}
                  </p>
                )}
              </div>
            )}
            {status === 'error' && <p className="text-red-600">Connection error: {error}</p>}
          </div>

          <div className="flex justify-center">
            <GameCanvas
              roomId={roomId}
              mode={gameMode}
              gameState={gameState}
              onCellClick={sendMove}
              playerIndex={playerIndex}
            />
          </div>
        </Card>
      </div>
    </div>
  );
}
