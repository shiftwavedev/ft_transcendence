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
    <div className="flex-1 bg-gradient-to-br from-slate-50 to-slate-200 min-h-screen">
      <div className="max-w-6xl mx-auto px-4 py-12">
        <Header
          title={roomName || t('pages.game.title')}
          subtitle={
            user?.username
              ? `${t('pages.game.player')}: ${user.username}`
              : t('pages.game.subtitle')
          }
          level={1}
          className="mb-12"
          headingClassName="text-slate-800 tracking-tight"
        />

        <Card
          variant="elevated"
          className="text-center p-8 shadow-2xl border border-white/50 bg-white/80 backdrop-blur-sm rounded-2xl"
        >
          {/* Connection status messages - Moved to top for better layout */}
          <div className="mb-8 min-h-[3rem] flex items-center justify-center">
            {status === 'connecting' && (
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-100 text-slate-600 font-medium text-sm animate-pulse">
                Connecting...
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
                    Waiting for players... ({gameState ? gameState.players.length : 1}/
                    {gameMode === '1v1v1' ? 3 : 2})
                  </span>
                )}
                {gameState && gameState.status === 'playing' && (
                  <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-bolder shadow-sm">
                    Turn: {gameState.players[gameState.currentPlayer]?.username}
                  </span>
                )}
              </div>
            )}
            {status === 'error' && (
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-50 text-red-600 border border-red-200 font-medium">
                Error: {error}
              </span>
            )}
          </div>

          <div className="flex flex-col lg:flex-row gap-12 items-center justify-center">
            {/* Left Sidebar: Score & Players */}
            <div className="w-full lg:w-72 flex flex-col gap-6">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                <h3 className="text-xl font-bold mb-6 text-slate-800 border-b border-slate-100 pb-4">
                  Scores (BO3)
                </h3>
                <div className="space-y-3">
                  {gameState?.players.map((p, index) => {
                    const isActive =
                      index === gameState.currentPlayer && gameState.status === 'playing';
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
                            Wait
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
                              Symbol:{' '}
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

                {gameState?.status === 'finished' && (
                  <div className="mt-6 p-4 bg-gradient-to-r from-emerald-100 to-teal-100 text-emerald-900 rounded-xl text-center border border-emerald-200 shadow-inner animate-pulse">
                    <p className="font-black text-lg">🎉 Match Finished!</p>
                    <p className="mt-2 font-medium">
                      {gameState.winner === user?.id
                        ? '🏆 You are the Champion!'
                        : `🏆 ${gameState.players.find((p) => p.userId === gameState.winner)?.username} wins!`}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Right Side: Game Board */}
            <div className="flex-1 flex flex-col items-center justify-center">
              <div className="flex justify-center w-full relative">
                {/* Round Winner Overlay */}
                {gameState?.winner && gameState.status === 'playing' && (
                  <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/60 backdrop-blur-[2px] rounded-2xl animate-in fade-in duration-300">
                    <div className="bg-white p-6 rounded-2xl shadow-2xl border-4 border-indigo-100 transform animate-bounce-short">
                      <p className="text-2xl font-black text-slate-800 text-center mb-2">
                        Round Finished!
                      </p>
                      <p className="text-lg font-bold text-indigo-600 text-center">
                        {gameState.players.find((p) => p.userId === gameState.winner)?.username}{' '}
                        wins the round!
                      </p>
                      <p className="text-sm text-slate-400 text-center mt-4 font-medium">
                        Next round starting soon...
                      </p>
                    </div>
                  </div>
                )}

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
