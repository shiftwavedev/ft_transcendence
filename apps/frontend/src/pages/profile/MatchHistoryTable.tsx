import type { MatchHistoryEntry } from '@ft-transcendence/shared-types';

import { Card } from '../../components/ui/Card';
import { useTranslation } from '../../hooks/useTranslation';

export function MatchHistoryTable({ history }: { history: MatchHistoryEntry[] }) {
  const { t } = useTranslation();

  const formatDate = (ms: number) => {
    return new Date(ms).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Card className="w-full">
      <h2 className="text-2xl font-bold mb-6 text-game-primary border-b border-game-border pb-2">
        {t('userProfile.matchHistory.title')}
      </h2>

      {history.length === 0 ? (
        <p className="text-game-muted text-center py-8">
          {t('userProfile.matchHistory.noMatches')}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-game-border">
                <th className="text-left py-2 px-4 text-game-secondary font-medium">
                  {t('userProfile.matchHistory.table.date')}
                </th>
                <th className="text-left py-2 px-4 text-game-secondary font-medium">
                  {t('userProfile.matchHistory.table.room')}
                </th>
                <th className="text-left py-2 px-4 text-game-secondary font-medium">
                  {t('userProfile.matchHistory.table.opponent')}
                </th>
                <th className="text-left py-2 px-4 text-game-secondary font-medium">
                  {t('userProfile.matchHistory.table.mode')}
                </th>
                <th className="text-left py-2 px-4 text-game-secondary font-medium">
                  {t('userProfile.matchHistory.table.result')}
                </th>
              </tr>
            </thead>
            <tbody>
              {history.map((match) => (
                <tr
                  key={match.gameId}
                  className="border-b border-game-border hover:bg-game-elevated"
                >
                  <td className="py-3 px-4 text-sm text-game-secondary">
                    {formatDate(match.playedAtMs)}
                  </td>
                  <td className="py-3 px-4 font-medium text-game-primary">{match.roomName}</td>
                  <td className="py-3 px-4 text-game-primary">{match.opponentUsername}</td>
                  <td className="py-3 px-4 text-sm text-game-secondary">
                    {match.mode === '1v1' ? '1 vs 1' : '1 vs 1 vs 1'}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-1 rounded text-sm font-medium ${
                        match.result === 'win'
                          ? 'ring-1 ring-inset ring-game-success/50 text-game-success'
                          : match.result === 'loss'
                            ? 'ring-1 ring-inset ring-game-danger/50 text-game-danger'
                            : 'bg-game-elevated text-game-secondary'
                      }`}
                    >
                      {match.result.toUpperCase()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
