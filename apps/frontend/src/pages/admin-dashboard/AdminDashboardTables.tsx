import type { AdminGameEntry, AdminUserEntry, TopPlayer } from '@ft-transcendence/shared-types';

import { Card } from '../../components/ui/Card';

type TranslateFn = (key: string, params?: Record<string, string>) => string | string[];

interface PaginatedResult<T> {
  data: T[];
  total: number;
}

interface TopPlayersTableProps {
  players: TopPlayer[];
  t: TranslateFn;
}

export function TopPlayersTable({ players, t }: TopPlayersTableProps) {
  return (
    <Card variant="bordered" className="overflow-hidden p-0">
      <div className="overflow-x-auto">
        <table className="w-full min-w-130 text-xs sm:text-sm">
          <thead className="bg-gray-50 text-[11px] uppercase text-gray-500 sm:text-xs">
            <tr>
              <th className="px-2 py-2 text-left sm:px-4">#</th>
              <th className="px-2 py-2 text-left sm:px-4">{t('admin.tables.player')}</th>
              <th className="px-2 py-2 text-right sm:px-4">{t('admin.tables.played')}</th>
              <th className="px-2 py-2 text-right sm:px-4">{t('admin.tables.won')}</th>
              <th className="px-2 py-2 text-right sm:px-4">{t('admin.tables.winRate')}</th>
            </tr>
          </thead>
          <tbody>
            {players.map((player, index) => (
              <tr key={player.userId} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-2 py-2 text-gray-400 sm:px-4">{index + 1}</td>
                <td className="px-2 py-2 font-medium text-gray-800 sm:px-4">{player.username}</td>
                <td className="px-2 py-2 text-right text-gray-600 sm:px-4">{player.gamesPlayed}</td>
                <td className="px-2 py-2 text-right text-gray-600 sm:px-4">{player.gamesWon}</td>
                <td className="px-2 py-2 text-right font-semibold text-blue-600 sm:px-4">
                  {player.winRate}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

interface UsersTableProps {
  usersResult: PaginatedResult<AdminUserEntry>;
  usersPage: number;
  pageSize: number;
  currentUserId?: number;
  isRoleMutationPending: boolean;
  onToggleRole: (user: AdminUserEntry) => void;
  onUsersPageChange: (nextPage: number) => void;
  t: TranslateFn;
}

export function UsersTable({
  usersResult,
  usersPage,
  pageSize,
  currentUserId,
  isRoleMutationPending,
  onToggleRole,
  onUsersPageChange,
  t,
}: UsersTableProps) {
  return (
    <Card variant="bordered" className="overflow-hidden p-0">
      <div className="overflow-x-auto">
        <table className="w-full min-w-190 text-xs sm:text-sm">
          <thead className="bg-gray-50 text-[11px] uppercase text-gray-500 sm:text-xs">
            <tr>
              <th className="px-2 py-2 text-left sm:px-4">ID</th>
              <th className="px-2 py-2 text-left sm:px-4">{t('admin.tables.username')}</th>
              <th className="px-2 py-2 text-left sm:px-4">{t('admin.tables.email')}</th>
              <th className="px-2 py-2 text-center sm:px-4">{t('admin.tables.role')}</th>
              <th className="px-2 py-2 text-right sm:px-4">{t('admin.tables.played')}</th>
              <th className="px-2 py-2 text-center sm:px-4">{t('admin.tables.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {usersResult.data.map((user) => (
              <tr key={user.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-2 py-2 text-gray-400 sm:px-4">{user.id}</td>
                <td className="px-2 py-2 font-medium text-gray-800 sm:px-4">{user.username}</td>
                <td className="px-2 py-2 text-gray-500 sm:px-4">{user.email}</td>
                <td className="px-2 py-2 text-center sm:px-4">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      user.role === 'admin'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {user.role}
                  </span>
                </td>
                <td className="px-2 py-2 text-right text-gray-600 sm:px-4">{user.gamesPlayed}</td>
                <td className="px-2 py-2 text-center sm:px-4">
                  <button
                    onClick={() => onToggleRole(user)}
                    className="text-xs text-blue-600 hover:underline disabled:cursor-not-allowed disabled:no-underline disabled:opacity-40"
                    disabled={isRoleMutationPending || currentUserId === user.id}
                  >
                    {user.role === 'admin' ? t('admin.tables.demote') : t('admin.tables.promote')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <PaginationFooter
        page={usersPage}
        total={usersResult.total}
        pageSize={pageSize}
        onPageChange={onUsersPageChange}
      />
    </Card>
  );
}

interface GamesTableProps {
  gamesResult: PaginatedResult<AdminGameEntry>;
  gamesPage: number;
  pageSize: number;
  getGameStatusLabel: (status: string) => string;
  onGamesPageChange: (nextPage: number) => void;
  t: TranslateFn;
}

export function GamesTable({
  gamesResult,
  gamesPage,
  pageSize,
  getGameStatusLabel,
  onGamesPageChange,
  t,
}: GamesTableProps) {
  return (
    <Card variant="bordered" className="overflow-hidden p-0">
      <div className="overflow-x-auto">
        <table className="w-full min-w-230 text-xs sm:text-sm">
          <thead className="bg-gray-50 text-[11px] uppercase text-gray-500 sm:text-xs">
            <tr>
              <th className="px-2 py-2 text-left sm:px-4">ID</th>
              <th className="px-2 py-2 text-left sm:px-4">{t('admin.tables.room')}</th>
              <th className="px-2 py-2 text-center sm:px-4">{t('admin.tables.mode')}</th>
              <th className="px-2 py-2 text-center sm:px-4">{t('admin.tables.status')}</th>
              <th className="px-2 py-2 text-left sm:px-4">{t('admin.tables.players')}</th>
              <th className="px-2 py-2 text-left sm:px-4">{t('admin.tables.winner')}</th>
              <th className="px-2 py-2 text-right sm:px-4">{t('admin.tables.createdAt')}</th>
            </tr>
          </thead>
          <tbody>
            {gamesResult.data.map((game) => (
              <tr key={game.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-2 py-2 text-gray-400 sm:px-4">{game.id}</td>
                <td className="max-w-28 truncate px-2 py-2 font-medium text-gray-800 sm:px-4">
                  {game.roomName}
                </td>
                <td className="px-2 py-2 text-center sm:px-4">
                  <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">
                    {game.mode}
                  </span>
                </td>
                <td className="px-2 py-2 text-center sm:px-4">
                  <span
                    className={`rounded px-1.5 py-0.5 text-xs font-medium ${getStatusBadgeClass(game.status)}`}
                  >
                    {getGameStatusLabel(game.status)}
                  </span>
                </td>
                <td className="px-2 py-2 text-gray-600 sm:px-4">
                  {game.players.map((player) => player.username).join(', ')}
                </td>
                <td className="px-2 py-2 text-gray-600 sm:px-4">{game.winnerUsername ?? '—'}</td>
                <td className="px-2 py-2 text-right text-gray-400 sm:px-4">
                  {new Date(game.createdAtMs).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <PaginationFooter
        page={gamesPage}
        total={gamesResult.total}
        pageSize={pageSize}
        onPageChange={onGamesPageChange}
      />
    </Card>
  );
}

interface PaginationFooterProps {
  page: number;
  total: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
}

function PaginationFooter({ page, total, pageSize, onPageChange }: PaginationFooterProps) {
  const rangeStart = total === 0 ? 0 : page * pageSize + 1;
  const rangeEnd = Math.min((page + 1) * pageSize, total);

  return (
    <div className="flex items-center justify-between border-t border-gray-100 px-4 py-2 text-sm text-gray-500">
      <span>
        {rangeStart}–{rangeEnd} / {total}
      </span>
      <div className="flex gap-2">
        <button
          disabled={page === 0}
          onClick={() => onPageChange(page - 1)}
          className="rounded border border-gray-200 px-2 py-1 hover:bg-gray-50 disabled:opacity-40"
        >
          ‹
        </button>
        <button
          disabled={(page + 1) * pageSize >= total}
          onClick={() => onPageChange(page + 1)}
          className="rounded border border-gray-200 px-2 py-1 hover:bg-gray-50 disabled:opacity-40"
        >
          ›
        </button>
      </div>
    </div>
  );
}

function getStatusBadgeClass(status: string): string {
  if (status === 'finished') return 'bg-green-100 text-green-700';
  if (status === 'playing') return 'bg-blue-100 text-blue-700';
  if (status === 'abandoned') return 'bg-red-100 text-red-600';

  return 'bg-gray-100 text-gray-600';
}
