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
          <div className="flex flex-col md:flex-row gap-8">
            {/* Left Sidebar: Score & Players */}
            <div className="w-full md:w-64 bg-slate-50 p-4 rounded-lg shadow-sm h-fit">
              <h3 className="text-xl font-bold mb-4 border-b pb-2">Scores (BO3)</h3>
              {gameState?.players.map((p, index) => (
                <div
                  key={p.userId}
                  className={`flex justify-between items-center p-3 mb-2 rounded ${
                    index === gameState.currentPlayer && gameState.status === 'playing'
                      ? 'bg-blue-100 border-l-4 border-blue-500'
                      : 'bg-white'
                  }`}
                >
                  <div>
                    <span className="font-semibold block">{p.username}</span>
                    <span className="text-xs text-slate-500">
                      Symbol: <span className="font-bold text-lg inline-block w-4">{p.symbol}</span>
                    </span>
                  </div>
                  <div className="text-2xl font-bold text-slate-700">{p.score || 0}</div>
                </div>
              ))}

              {gameState?.status === 'finished' && (
                <div className="mt-4 p-3 bg-purple-100 text-purple-800 rounded text-center">
                  <p className="font-bold">Match Finished!</p>
                  <p className="text-sm mt-1">
                    {gameState.winner === user?.id
                      ? '🏆 You are the Champion!'
                      : `🏆 ${gameState.players.find((p) => p.userId === gameState.winner)?.username} wins!`}
                  </p>
                </div>
              )}
            </div>

            {/* Right Side: Game Board */}
            <div className="flex-1 flex flex-col items-center">
              {/* Connection status messages */}
              <div className="mb-4 text-center">
                {status === 'connecting' && (
                  <p className="text-blue-600">Connecting to game room...</p>
                )}
                {status === 'connected' && (
                  <div className="space-y-2">
                    {/* Show waiting message if gameState is null (game hasn't started) OR status is waiting */}
                    {(!gameState || gameState.status === 'waiting') && (
                      <p className="text-yellow-600">
                        Waiting for players... ({gameState ? gameState.players.length : 1}/
                        {gameMode === '1v1v1' ? 3 : 2})
                      </p>
                    )}
                    {gameState && gameState.status === 'playing' && (
                      <p className="text-blue-600 font-medium">
                        Round in progress - {gameState.players[gameState.currentPlayer]?.username}'s
                        turn
                      </p>
                    )}
                  </div>
                )}
                {status === 'error' && <p className="text-red-600">Connection error: {error}</p>}
              </div>

              <div className="flex justify-center w-full">
                <GameCanvas
                  roomId={roomId}
                  mode={gameMode}
                  gameState={gameState}
                  onCellClick={sendMove}
                  playerIndex={playerIndex}
                />
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
