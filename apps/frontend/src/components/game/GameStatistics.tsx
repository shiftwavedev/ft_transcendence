import type { GameState } from '@ft-transcendence/shared-types';
import { useEffect, useState } from 'react';

import { useTranslation } from '../../hooks/useTranslation';

interface GameStatisticsProps {
  gameState: GameState | null;
}

export function GameStatistics({ gameState }: GameStatisticsProps) {
  const { t } = useTranslation();
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!gameState || gameState.status === 'waiting') {
      setElapsed(0);
      return;
    }

    const startTime = gameState.createdAt || Date.now();

    if (gameState.status == 'finished') {
      const endTime = gameState.lastMoveAt || Date.now();
      setElapsed(endTime - startTime);
      return;
    }
    // Initial update
    setElapsed(Date.now() - startTime);

    const interval = setInterval(() => {
      // If game is finished, we could stop updating, but for now let's keep it live or freeze it?
      // Let's keep it simpler: always show time since start if active or finished
      setElapsed(Date.now() - startTime);
    }, 1000);

    return () => clearInterval(interval);
  }, [gameState?.status, gameState?.createdAt, gameState?.lastMoveAt]);

  // Format time as MM:SS
  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const movesCount = gameState?.moveHistory?.length || 0;

  if (!gameState) return null;

  return (
    <div className="w-full xl:w-72 flex flex-col gap-6">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
        <h3 className="text-xl font-bold mb-6 text-slate-800 border-b border-slate-100 pb-4">
          {t('pages.game.statistics.title')}
        </h3>

        <div className="space-y-4">
          <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
            <span className="text-slate-500 font-medium">
              {t('pages.game.statistics.movesPlayed')}
            </span>
            <span className="text-slate-800 font-bold">{movesCount}</span>
          </div>

          <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
            <span className="text-slate-500 font-medium">
              {t('pages.game.statistics.timeElapsed')}
            </span>
            <span className="text-slate-800 font-bold font-mono">{formatTime(elapsed)}</span>
          </div>

          {gameState.status === 'playing' && (
            <div className="mt-4 p-4 rounded-lg bg-indigo-50 border border-indigo-100 animate-fade-in">
              <p className="text-xs text-indigo-600 font-semibold uppercase tracking-wider mb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
                {t('pages.game.statistics.liveAnalysis')}
              </p>
              <p className="text-sm text-indigo-800">
                {t('pages.game.statistics.matchInProgress')}
                {movesCount > 5
                  ? ` ${t('pages.game.statistics.tacticsEvolving')}`
                  : ` ${t('pages.game.statistics.earlyGame')}`}
              </p>
            </div>
          )}

          {gameState.status === 'finished' && (
            <div className="mt-4 p-4 rounded-lg bg-emerald-50 border border-emerald-100">
              <p className="text-xs text-emerald-600 font-semibold uppercase tracking-wider mb-2">
                {t('pages.game.statistics.matchComplete')}
              </p>
              <p className="text-sm text-emerald-800">
                {t('pages.game.statistics.finalDuration', { time: formatTime(elapsed) })}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
