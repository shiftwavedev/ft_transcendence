import type { AdminGameEntry, AdminUserEntry, TopPlayer } from '@ft-transcendence/shared-types';
import { useNavigate } from 'react-router-dom';

import { useTranslation } from '../../hooks/useTranslation';
import { Card } from '../../components/ui/Card';

export interface PaginatedResult<T> {
  data: T[];
  total: number;
}

interface TopPlayersTableProps {
  players: TopPlayer[];
}

export function TopPlayersTable({ players }: TopPlayersTableProps) {
  const { t } = useTranslation();
  return (
    <Card variant="bordered" className="overflow-hidden p-0">
      <div className="overflow-x-auto">
        <table className="w-full min-w-130 text-xs sm:text-sm">
          <thead className="bg-game-elevated text-[11px] uppercase text-game-muted sm:text-xs">
            <tr>
              <th scope="col" className="px-2 py-2 text-left sm:px-4">
                #
              </th>
              <th scope="col" className="px-2 py-2 text-left sm:px-4">
                {t('admin.tables.player')}
              </th>
              <th scope="col" className="px-2 py-2 text-right sm:px-4">
                {t('admin.tables.played')}
              </th>
              <th scope="col" className="px-2 py-2 text-right sm:px-4">
                {t('admin.tables.won')}
              </th>
              <th scope="col" className="px-2 py-2 text-right sm:px-4">
                {t('admin.tables.winRate')}
              </th>
            </tr>
          </thead>
          <tbody>
            {players.map((player, index) => (
              <tr
                key={player.userId}
                className="border-t border-game-border hover:bg-game-elevated"
              >
                <td className="px-2 py-2 text-game-muted sm:px-4">{index + 1}</td>
                <td className="px-2 py-2 font-medium text-game-primary sm:px-4">
                  {player.username}
                </td>
                <td className="px-2 py-2 text-right text-game-secondary sm:px-4">
                  {player.gamesPlayed}
                </td>
                <td className="px-2 py-2 text-right text-game-secondary sm:px-4">
                  {player.gamesWon}
                </td>
                <td className="px-2 py-2 text-right font-semibold text-game-accent sm:px-4">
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
  onEdit: (user: AdminUserEntry) => void;
  onDelete: (user: AdminUserEntry) => void;
  onUsersPageChange: (nextPage: number) => void;
}

export function UsersTable({
  usersResult,
  usersPage,
  pageSize,
  currentUserId,
  onEdit,
  onDelete,
  onUsersPageChange,
}: UsersTableProps) {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <Card variant="bordered" className="overflow-hidden p-0">
      <div className="overflow-x-auto">
        <table className="w-full min-w-190 text-xs sm:text-sm">
          <thead className="bg-game-elevated text-[11px] uppercase text-game-muted sm:text-xs">
            <tr>
              <th scope="col" className="px-2 py-2 text-left sm:px-4">
                ID
              </th>
              <th scope="col" className="px-2 py-2 text-left sm:px-4">
                {t('admin.tables.username')}
              </th>
              <th scope="col" className="px-2 py-2 text-left sm:px-4">
                {t('admin.tables.email')}
              </th>
              <th scope="col" className="px-2 py-2 text-center sm:px-4">
                {t('admin.tables.role')}
              </th>
              <th scope="col" className="px-2 py-2 text-right sm:px-4">
                {t('admin.tables.played')}
              </th>
              <th scope="col" className="px-2 py-2 text-center sm:px-4">
                {t('admin.tables.actions')}
              </th>
            </tr>
          </thead>
          <tbody>
            {usersResult.data.map((user) => (
              <tr key={user.id} className="border-t border-game-border hover:bg-game-elevated">
                <td className="px-2 py-2 text-game-muted sm:px-4">{user.id}</td>
                <td className="px-2 py-2 font-medium text-game-primary sm:px-4">{user.username}</td>
                <td className="px-2 py-2 text-game-secondary sm:px-4">{user.email}</td>
                <td className="px-2 py-2 text-center sm:px-4">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      user.role === 'admin'
                        ? 'bg-game-accent text-game-on-accent'
                        : 'bg-game-elevated text-game-secondary border border-game-border'
                    }`}
                  >
                    {user.role}
                  </span>
                </td>
                <td className="px-2 py-2 text-right text-game-secondary sm:px-4">
                  {user.gamesPlayed}
                </td>
                <td className="px-2 py-2 text-center sm:px-4">
                  <div className="flex items-center justify-center gap-3">
                    <button
                      onClick={() => navigate(`/users/${user.username}`)}
                      className="inline-flex items-center justify-center p-2 rounded text-game-secondary hover:text-game-primary transition-colors"
                      title={String(t('admin.tables.view'))}
                      aria-label={String(t('admin.tables.view'))}
                    >
                      <span className="text-sm leading-none">👁</span>
                    </button>
                    <button
                      onClick={() => onEdit(user)}
                      className="inline-flex items-center justify-center p-2 rounded text-game-accent hover:text-game-primary transition-colors"
                      title={String(t('admin.tables.edit'))}
                      aria-label={String(t('admin.tables.edit'))}
                    >
                      <span className="text-sm leading-none">✏️</span>
                    </button>
                    <button
                      onClick={() => onDelete(user)}
                      disabled={currentUserId === user.id}
                      className="inline-flex items-center justify-center p-2 rounded text-game-danger hover:opacity-80 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
                      title={String(t('admin.tables.delete'))}
                      aria-label={String(t('admin.tables.delete'))}
                    >
                      <span className="text-sm leading-none">🗑</span>
                    </button>
                  </div>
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
}

export function GamesTable({
  gamesResult,
  gamesPage,
  pageSize,
  getGameStatusLabel,
  onGamesPageChange,
}: GamesTableProps) {
  const { t } = useTranslation();
  return (
    <Card variant="bordered" className="overflow-hidden p-0">
      <div className="overflow-x-auto">
        <table className="w-full min-w-230 text-xs sm:text-sm">
          <thead className="bg-game-elevated text-[11px] uppercase text-game-muted sm:text-xs">
            <tr>
              <th scope="col" className="px-2 py-2 text-left sm:px-4">
                ID
              </th>
              <th scope="col" className="px-2 py-2 text-left sm:px-4">
                {t('admin.tables.room')}
              </th>
              <th scope="col" className="px-2 py-2 text-center sm:px-4">
                {t('admin.tables.mode')}
              </th>
              <th scope="col" className="px-2 py-2 text-center sm:px-4">
                {t('admin.tables.status')}
              </th>
              <th scope="col" className="px-2 py-2 text-left sm:px-4">
                {t('admin.tables.players')}
              </th>
              <th scope="col" className="px-2 py-2 text-left sm:px-4">
                {t('admin.tables.winner')}
              </th>
              <th scope="col" className="px-2 py-2 text-right sm:px-4">
                {t('admin.tables.createdAt')}
              </th>
            </tr>
          </thead>
          <tbody>
            {gamesResult.data.map((game) => (
              <tr key={game.id} className="border-t border-game-border hover:bg-game-elevated">
                <td className="px-2 py-2 text-game-muted sm:px-4">{game.id}</td>
                <td className="max-w-28 truncate px-2 py-2 font-medium text-game-primary sm:px-4">
                  {game.roomName}
                </td>
                <td className="px-2 py-2 text-center sm:px-4">
                  <span className="rounded bg-game-elevated px-1.5 py-0.5 text-xs text-game-secondary border border-game-border">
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
                <td className="px-2 py-2 text-game-secondary sm:px-4">
                  {game.players.map((player) => player.username).join(', ')}
                </td>
                <td className="px-2 py-2 text-game-secondary sm:px-4">
                  {game.winnerUsername ?? '—'}
                </td>
                <td className="px-2 py-2 text-right text-game-muted sm:px-4">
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
    <div className="flex items-center justify-between border-t border-game-border px-4 py-2 text-sm text-game-muted">
      <span>
        {rangeStart}–{rangeEnd} / {total}
      </span>
      <div className="flex gap-2">
        <button
          disabled={page === 0}
          onClick={() => onPageChange(page - 1)}
          className="rounded border border-game-border px-2 py-1 hover:bg-game-elevated disabled:opacity-40 text-game-secondary"
        >
          ‹
        </button>
        <button
          disabled={(page + 1) * pageSize >= total}
          onClick={() => onPageChange(page + 1)}
          className="rounded border border-game-border px-2 py-1 hover:bg-game-elevated disabled:opacity-40 text-game-secondary"
        >
          ›
        </button>
      </div>
    </div>
  );
}

function getStatusBadgeClass(status: string): string {
  if (status === 'finished') return 'ring-1 ring-inset ring-game-success/50 text-game-success';
  if (status === 'playing') return 'bg-game-accent text-game-on-accent';
  if (status === 'abandoned') return 'ring-1 ring-inset ring-game-danger/50 text-game-danger';

  return 'bg-game-elevated text-game-secondary';
}
