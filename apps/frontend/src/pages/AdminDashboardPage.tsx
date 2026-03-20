import type {
  AdminGameEntry,
  AdminOverview,
  AdminUserEntry,
  ModeSplit,
  TimeSeriesPoint,
  TopPlayer,
} from '@ft-transcendence/shared-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { Card } from '../components/ui/Card';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../hooks/useTranslation';
import { api } from '../lib/api';
import { AreaChart, ModePieChart } from './admin-dashboard/AdminDashboardCharts';
import { GamesTable, TopPlayersTable, UsersTable } from './admin-dashboard/AdminDashboardTables';
import { KpiCard, Section } from './admin-dashboard/AdminDashboardUi';

const PAGE_SIZE = 20;

type PaginatedResult<T> = {
  data: T[];
  total: number;
};

export function AdminDashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [gamesPage, setGamesPage] = useState(0);
  const [usersPage, setUsersPage] = useState(0);

  const { data: overview } = useQuery<AdminOverview>({
    queryKey: ['adminOverview'],
    queryFn: api.getAdminOverview,
    refetchInterval: 30_000,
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
    queryFn: () => api.getAdminTopPlayers(10),
  });

  const { data: usersResult } = useQuery<PaginatedResult<AdminUserEntry>>({
    queryKey: ['adminUsers', usersPage],
    queryFn: () => api.getAdminUsers(PAGE_SIZE, usersPage * PAGE_SIZE),
  });

  const { data: gamesResult } = useQuery<PaginatedResult<AdminGameEntry>>({
    queryKey: ['adminGames', gamesPage],
    queryFn: () => api.getAdminGames(PAGE_SIZE, gamesPage * PAGE_SIZE),
  });

  const roleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: number; role: 'user' | 'admin' }) =>
      api.setAdminUserRole(userId, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
    },
  });

  const getGameStatusLabel = (status: string): string => {
    if (status === 'finished') return t('admin.tables.statusValues.finished') as string;
    if (status === 'playing') return t('admin.tables.statusValues.playing') as string;
    if (status === 'abandoned') return t('admin.tables.statusValues.abandoned') as string;
    if (status === 'waiting') return t('admin.tables.statusValues.waiting') as string;

    return status;
  };

  const handleToggleRole = (targetUser: AdminUserEntry): void => {
    roleMutation.mutate({
      userId: targetUser.id,
      role: targetUser.role === 'admin' ? 'user' : 'admin',
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold font-display text-game-primary">
          {t('admin.dashboard.title')}
        </h1>
        <span className="rounded-full bg-game-accent/15 px-2 py-0.5 text-xs font-semibold text-game-accent">
          {t('admin.badge')}
        </span>
      </div>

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

      <div className="grid gap-6 md:grid-cols-2">
        {gamesOverTime && (
          <Section title={t('admin.charts.gamesPerDay')}>
            <Card variant="bordered" className="p-3 sm:p-6">
              <AreaChart data={gamesOverTime} color="#3b82f6" seriesName="Games" />
            </Card>
          </Section>
        )}
        {regsOverTime && (
          <Section title={t('admin.charts.registrationsPerDay')}>
            <Card variant="bordered" className="p-3 sm:p-6">
              <AreaChart data={regsOverTime} color="#6366f1" seriesName="Registrations" />
            </Card>
          </Section>
        )}
      </div>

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
            <TopPlayersTable players={topPlayers} t={t} />
          </Section>
        )}
      </div>

      {usersResult && (
        <Section title={t('admin.tables.users')}>
          <UsersTable
            usersResult={usersResult}
            usersPage={usersPage}
            pageSize={PAGE_SIZE}
            currentUserId={user?.id}
            isRoleMutationPending={roleMutation.isPending}
            onToggleRole={handleToggleRole}
            onUsersPageChange={setUsersPage}
            t={t}
          />
        </Section>
      )}

      {gamesResult && (
        <Section title={t('admin.tables.games')}>
          <GamesTable
            gamesResult={gamesResult}
            gamesPage={gamesPage}
            pageSize={PAGE_SIZE}
            getGameStatusLabel={getGameStatusLabel}
            onGamesPageChange={setGamesPage}
            t={t}
          />
        </Section>
      )}
    </div>
  );
}
