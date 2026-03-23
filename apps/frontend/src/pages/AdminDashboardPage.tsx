import type {
  AdminEditUserBody,
  AdminGameEntry,
  AdminOverview,
  ModeSplit,
  TimeSeriesPoint,
  TopPlayer,
} from '@ft-transcendence/shared-types';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { Card } from '../components/ui/Card';
import { useAdminUsers } from '../hooks/useAdminUsers';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useTranslation } from '../hooks/useTranslation';
import { api } from '../lib/api';
import { AreaChart, ModePieChart } from './admin-dashboard/AdminDashboardCharts';
import {
  GamesTable,
  TopPlayersTable,
  UsersTable,
  type PaginatedResult,
} from './admin-dashboard/AdminDashboardTables';
import { KpiCard, Section } from './admin-dashboard/AdminDashboardUi';

const PAGE_SIZE = 20;
const ADMIN_REFETCH_INTERVAL_MS = 30_000;
const TOP_PLAYERS_LIMIT = 10;

export function AdminDashboardPage() {
  const { t } = useTranslation();
  useDocumentTitle(t('admin.dashboard.title'));
  const { user } = useAuth();
  const [gamesPage, setGamesPage] = useState(0);
  const [usersPage, setUsersPage] = useState(0);

  const {
    usersResult,
    editTarget,
    setEditTarget,
    deleteTarget,
    setDeleteTarget,
    editForm,
    setEditForm,
    editError,
    editMutation,
    deleteMutation,
    handleOpenEdit,
    handleSubmitEdit,
  } = useAdminUsers(usersPage, PAGE_SIZE);

  const cssVars = getComputedStyle(document.documentElement);
  const chartColorAccent = cssVars.getPropertyValue('--color-chart-violet').trim();
  const chartColorWarn = cssVars.getPropertyValue('--color-chart-amber').trim();

  const { data: overview } = useQuery<AdminOverview>({
    queryKey: ['adminOverview'],
    queryFn: api.getAdminOverview,
    refetchInterval: ADMIN_REFETCH_INTERVAL_MS,
  });

  const { data: gamesOverTime } = useQuery<TimeSeriesPoint[]>({
    queryKey: ['adminGamesOverTime'],
    queryFn: () => api.getAdminGamesOverTime(30),
  });

  const { data: regsOverTime } = useQuery<TimeSeriesPoint[]>({
    queryKey: ['adminRegsOverTime'],
    queryFn: () => api.getAdminRegistrationsOverTime(30),
  });

  const { data: modeData } = useQuery<ModeSplit[]>({
    queryKey: ['adminModeDistribution'],
    queryFn: api.getAdminModeDistribution,
  });

  const { data: topPlayers } = useQuery<TopPlayer[]>({
    queryKey: ['adminTopPlayers'],
    queryFn: () => api.getAdminTopPlayers(TOP_PLAYERS_LIMIT),
  });

  const { data: gamesResult } = useQuery<PaginatedResult<AdminGameEntry>>({
    queryKey: ['adminGames', gamesPage],
    queryFn: () => api.getAdminGames(PAGE_SIZE, gamesPage * PAGE_SIZE),
  });

  const getGameStatusLabel = (status: string): string => {
    if (status === 'finished') return t('admin.tables.statusValues.finished');
    if (status === 'playing') return t('admin.tables.statusValues.playing');
    if (status === 'abandoned') return t('admin.tables.statusValues.abandoned');
    if (status === 'waiting') return t('admin.tables.statusValues.waiting');
    return status;
  };

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold font-display text-game-primary">
          {t('admin.dashboard.title')}
        </h1>
      </div>

      {/* KPI Overview */}
      {overview && (
        <Section title={t('admin.dashboard.overview')}>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <KpiCard label={t('admin.kpi.totalUsers')} value={overview.totalUsers} />
            <KpiCard label={t('admin.kpi.totalGames')} value={overview.totalGames} />
            <KpiCard label={t('admin.kpi.finished')} value={overview.finishedGames} />
            <KpiCard
              label={t('admin.kpi.active')}
              value={overview.activeGames}
              sub={t('admin.kpi.activeSub')}
            />
            <KpiCard label={t('admin.kpi.messages')} value={overview.totalMessages} />
            <KpiCard
              label={t('admin.kpi.sessions')}
              value={overview.activeSessions}
              sub={t('admin.kpi.sessionsSub')}
            />
          </div>
        </Section>
      )}

      {/* Charts */}
      <div className="grid gap-6 md:grid-cols-2">
        {gamesOverTime && (
          <Section title={t('admin.charts.gamesPerDay')}>
            <Card variant="bordered" className="p-3 sm:p-6">
              <AreaChart data={gamesOverTime} color={chartColorAccent} seriesName="Games" />
            </Card>
          </Section>
        )}
        {regsOverTime && (
          <Section title={t('admin.charts.registrationsPerDay')}>
            <Card variant="bordered" className="p-3 sm:p-6">
              <AreaChart data={regsOverTime} color={chartColorWarn} seriesName="Registrations" />
            </Card>
          </Section>
        )}
      </div>

      {/* Mode Distribution & Top Players */}
      <div className="grid gap-6 md:grid-cols-2">
        {modeData && modeData.length > 0 && (
          <Section title={t('admin.charts.modeDistribution')}>
            <Card variant="bordered">
              <ModePieChart data={modeData} />
            </Card>
          </Section>
        )}
        {topPlayers && topPlayers.length > 0 && (
          <Section title={t('admin.tables.topPlayers')}>
            <TopPlayersTable players={topPlayers} />
          </Section>
        )}
      </div>

      {/* Users Table */}
      {usersResult && (
        <Section title={t('admin.tables.users')}>
          <UsersTable
            usersResult={usersResult}
            usersPage={usersPage}
            pageSize={PAGE_SIZE}
            currentUserId={user?.id}
            onEdit={handleOpenEdit}
            onDelete={setDeleteTarget}
            onUsersPageChange={setUsersPage}
          />
        </Section>
      )}

      {/* Games Table */}
      {gamesResult && (
        <Section title={t('admin.tables.games')}>
          <GamesTable
            gamesResult={gamesResult}
            gamesPage={gamesPage}
            pageSize={PAGE_SIZE}
            getGameStatusLabel={getGameStatusLabel}
            onGamesPageChange={setGamesPage}
          />
        </Section>
      )}

      {/* ── Edit Modal ─────────────────────────────────────────────────────── */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <div className="w-full max-w-md rounded-2xl border border-game-border bg-game-surface p-6 shadow-2xl">
            <h2 className="mb-5 text-lg font-bold text-game-primary">
              {t('admin.modals.editTitle')} — {editTarget.username}
            </h2>

            <div className="flex flex-col gap-3">
              {(
                [
                  { key: 'username', label: t('admin.modals.username') },
                  { key: 'firstname', label: t('admin.modals.firstname') },
                  { key: 'lastname', label: t('admin.modals.lastname') },
                  { key: 'email', label: t('admin.modals.email') },
                ] as { key: keyof AdminEditUserBody; label: string | string[] }[]
              ).map(({ key, label }) => (
                <div key={key} className="flex flex-col gap-1">
                  <label className="text-xs text-game-muted">{String(label)}</label>
                  <input
                    type={key === 'email' ? 'email' : 'text'}
                    value={(editForm[key] as string) ?? ''}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, [key]: e.target.value }))}
                    className="rounded-lg border border-game-border bg-game-elevated px-3 py-2 text-sm text-game-primary outline-none focus:border-game-accent"
                  />
                </div>
              ))}

              <div className="flex flex-col gap-1">
                <label className="text-xs text-game-muted">{t('admin.modals.role')}</label>
                <select
                  value={editForm.role ?? 'user'}
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev,
                      role: e.target.value as 'user' | 'admin',
                    }))
                  }
                  className="rounded-lg border border-game-border bg-game-elevated px-3 py-2 text-sm text-game-primary outline-none focus:border-game-accent"
                  disabled={editTarget.id === user?.id}
                >
                  <option value="user">user</option>
                  <option value="admin">admin</option>
                </select>
              </div>

              {editError && <p className="text-xs text-game-danger">{editError}</p>}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setEditTarget(null)}
                className="rounded-lg border border-game-border px-4 py-2 text-sm text-game-secondary hover:bg-game-elevated transition-colors"
              >
                {t('admin.modals.cancel')}
              </button>
              <button
                onClick={handleSubmitEdit}
                disabled={editMutation.isPending}
                className="rounded-lg bg-game-accent px-4 py-2 text-sm font-semibold text-game-base hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                {editMutation.isPending ? '…' : String(t('admin.modals.save'))}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Confirmation Modal ──────────────────────────────────────── */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <div className="w-full max-w-sm rounded-2xl border border-game-border bg-game-surface p-6 shadow-2xl">
            <h2 className="mb-2 text-lg font-bold text-game-primary">
              {t('admin.modals.deleteTitle')}
            </h2>
            <p className="mb-6 text-sm text-game-secondary">
              {String(t('admin.modals.deleteConfirm')).replace('{username}', deleteTarget.username)}
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-game-border px-4 py-2 text-sm text-game-secondary hover:bg-game-elevated transition-colors"
              >
                {t('admin.modals.cancel')}
              </button>
              <button
                onClick={() => deleteMutation.mutate(deleteTarget.id)}
                disabled={deleteMutation.isPending}
                className="rounded-lg bg-game-danger px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                {deleteMutation.isPending ? '…' : String(t('admin.modals.delete'))}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
