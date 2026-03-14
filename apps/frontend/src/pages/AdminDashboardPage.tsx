import type {
  AdminGameEntry,
  AdminOverview,
  AdminUserEntry,
  ModeSplit,
  TimeSeriesPoint,
  TopPlayer,
} from '@ft-transcendence/shared-types';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { Card } from '../components/ui/Card';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../hooks/useTranslation';
import { api } from '../lib/api';

// ─── Simple bar chart (pure SVG, no deps) ────────────────────────────────────

function BarChart({ data, color = '#3b82f6' }: { data: TimeSeriesPoint[]; color?: string }) {
  const maxVal = Math.max(...data.map((d) => d.count), 1);
  const w = 600;
  const h = 120;
  const barW = Math.max(2, Math.floor(w / data.length) - 1);
  const labelStep = Math.ceil(data.length / 8);

  return (
    <svg viewBox={`0 0 ${w} ${h + 20}`} className="w-full" aria-label="bar chart" role="img">
      {data.map((d, i) => {
        const barH = Math.max(1, Math.round((d.count / maxVal) * h));
        const x = Math.round((i / data.length) * w);
        return (
          <g key={d.date}>
            <rect x={x} y={h - barH} width={barW} height={barH} fill={color} opacity={0.85} rx={1}>
              <title>
                {d.date}: {d.count}
              </title>
            </rect>
            {i % labelStep === 0 && (
              <text x={x + barW / 2} y={h + 14} textAnchor="middle" fontSize={9} fill="#9ca3af">
                {d.date.slice(5)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

// ─── Donut chart ──────────────────────────────────────────────────────────────

const DONUT_COLORS = ['#3b82f6', '#6366f1', '#f59e0b', '#10b981'];

function DonutChart({ data }: { data: ModeSplit[] }) {
  const total = data.reduce((s, d) => s + d.count, 0) || 1;
  const r = 40;
  const cx = 60;
  const cy = 60;
  const stroke = 20;

  let offset = 0;
  const circ = 2 * Math.PI * r;

  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 120 120" className="w-28 h-28 shrink-0" aria-label="donut chart" role="img">
        {data.map((d, i) => {
          const pct = d.count / total;
          const dash = pct * circ;
          const gap = circ - dash;
          const el = (
            <circle
              key={d.mode}
              r={r}
              cx={cx}
              cy={cy}
              fill="none"
              stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
              strokeWidth={stroke}
              strokeDasharray={`${dash} ${gap}`}
              strokeDashoffset={-offset * circ}
              style={{ transform: 'rotate(-90deg)', transformOrigin: '50% 50%' }}
            >
              <title>
                {d.mode}: {d.count}
              </title>
            </circle>
          );
          offset += pct;
          return el;
        })}
        <text x={cx} y={cy + 4} textAnchor="middle" fontSize={11} fill="#374151" fontWeight="600">
          {total}
        </text>
        <text x={cx} y={cy + 15} textAnchor="middle" fontSize={7} fill="#9ca3af">
          games
        </text>
      </svg>
      <ul className="space-y-1 text-sm">
        {data.map((d, i) => (
          <li key={d.mode} className="flex items-center gap-2">
            <span
              className="inline-block w-3 h-3 rounded-full shrink-0"
              style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }}
            />
            <span className="text-gray-700">
              {d.mode} — <strong>{d.count}</strong> ({Math.round((d.count / total) * 100)}%)
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ─── KPI card ─────────────────────────────────────────────────────────────────

function KpiCard({
  label,
  value,
  sub,
}: {
  label: string | string[];
  value: number | string;
  sub?: string | string[];
}) {
  return (
    <Card variant="bordered" className="flex flex-col gap-1">
      <span className="text-xs text-gray-500 uppercase tracking-wide">{label}</span>
      <span className="text-3xl font-bold text-gray-900">{value}</span>
      {sub && <span className="text-xs text-gray-400">{sub}</span>}
    </Card>
  );
}

// ─── Section wrapper ──────────────────────────────────────────────────────────

function Section({ title, children }: { title: string | string[]; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">{title}</h2>
      {children}
    </section>
  );
}

// ─── Main page ─────────────────────────────────────────────────────────────────

export function AdminDashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [gamesPage, setGamesPage] = useState(0);
  const [usersPage, setUsersPage] = useState(0);
  const PAGE_SIZE = 20;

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

  const { data: gamesResult } = useQuery<{ data: AdminGameEntry[]; total: number }>({
    queryKey: ['adminGames', gamesPage],
    queryFn: () => api.getAdminGames(PAGE_SIZE, gamesPage * PAGE_SIZE),
  });

  const { data: usersResult } = useQuery<{ data: AdminUserEntry[]; total: number }>({
    queryKey: ['adminUsers', usersPage],
    queryFn: () => api.getAdminUsers(PAGE_SIZE, usersPage * PAGE_SIZE),
  });

  const roleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: number; role: 'user' | 'admin' }) =>
      api.setAdminUserRole(userId, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
    },
  });

  const fmtDate = (ms: number) => new Date(ms).toLocaleDateString();

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-10">
      {/* Header */}
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold text-gray-900">{t('admin.dashboard.title')}</h1>
        <span className="px-2 py-0.5 text-xs font-semibold bg-blue-100 text-blue-700 rounded-full">
          {t('admin.badge')}
        </span>
      </div>

      {/* KPIs */}
      {overview && (
        <Section title={t('admin.dashboard.overview')}>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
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

      {/* Time-series charts */}
      <div className="grid md:grid-cols-2 gap-6">
        {gamesOverTime && (
          <Section title={t('admin.charts.gamesPerDay')}>
            <Card variant="bordered">
              <BarChart data={gamesOverTime} color="#3b82f6" />
            </Card>
          </Section>
        )}
        {regsOverTime && (
          <Section title={t('admin.charts.registrationsPerDay')}>
            <Card variant="bordered">
              <BarChart data={regsOverTime} color="#6366f1" />
            </Card>
          </Section>
        )}
      </div>

      {/* Mode distribution + top players */}
      <div className="grid md:grid-cols-2 gap-6">
        {modeData && modeData.length > 0 && (
          <Section title={t('admin.charts.modeDistribution')}>
            <Card variant="bordered">
              <DonutChart data={modeData} />
            </Card>
          </Section>
        )}
        {topPlayers && topPlayers.length > 0 && (
          <Section title={t('admin.tables.topPlayers')}>
            <Card variant="bordered" className="p-0 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                  <tr>
                    <th className="px-4 py-2 text-left">#</th>
                    <th className="px-4 py-2 text-left">{t('admin.tables.player')}</th>
                    <th className="px-4 py-2 text-right">{t('admin.tables.played')}</th>
                    <th className="px-4 py-2 text-right">{t('admin.tables.won')}</th>
                    <th className="px-4 py-2 text-right">{t('admin.tables.winRate')}</th>
                  </tr>
                </thead>
                <tbody>
                  {topPlayers.map((p, i) => (
                    <tr key={p.userId} className="border-t border-gray-100 hover:bg-gray-50">
                      <td className="px-4 py-2 text-gray-400">{i + 1}</td>
                      <td className="px-4 py-2 font-medium text-gray-800">{p.username}</td>
                      <td className="px-4 py-2 text-right text-gray-600">{p.gamesPlayed}</td>
                      <td className="px-4 py-2 text-right text-gray-600">{p.gamesWon}</td>
                      <td className="px-4 py-2 text-right font-semibold text-blue-600">
                        {p.winRate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </Section>
        )}
      </div>

      {/* Users table */}
      {usersResult && (
        <Section title={t('admin.tables.users')}>
          <Card variant="bordered" className="p-0 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-2 text-left">ID</th>
                  <th className="px-4 py-2 text-left">{t('admin.tables.username')}</th>
                  <th className="px-4 py-2 text-left">{t('admin.tables.email')}</th>
                  <th className="px-4 py-2 text-center">{t('admin.tables.role')}</th>
                  <th className="px-4 py-2 text-right">{t('admin.tables.played')}</th>
                  <th className="px-4 py-2 text-center">{t('admin.tables.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {usersResult.data.map((u) => (
                  <tr key={u.id} className="border-t border-gray-100 hover:bg-gray-50">
                    <td className="px-4 py-2 text-gray-400">{u.id}</td>
                    <td className="px-4 py-2 font-medium text-gray-800">{u.username}</td>
                    <td className="px-4 py-2 text-gray-500">{u.email}</td>
                    <td className="px-4 py-2 text-center">
                      <span
                        className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                          u.role === 'admin'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-right text-gray-600">{u.gamesPlayed}</td>
                    <td className="px-4 py-2 text-center">
                      <button
                        onClick={() =>
                          roleMutation.mutate({
                            userId: u.id,
                            role: u.role === 'admin' ? 'user' : 'admin',
                          })
                        }
                        className="text-xs text-blue-600 hover:underline disabled:cursor-not-allowed disabled:no-underline disabled:opacity-40"
                        disabled={roleMutation.isPending || user?.id === u.id}
                      >
                        {u.role === 'admin' ? t('admin.tables.demote') : t('admin.tables.promote')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center justify-between px-4 py-2 border-t border-gray-100 text-sm text-gray-500">
              <span>
                {usersPage * PAGE_SIZE + 1}–
                {Math.min((usersPage + 1) * PAGE_SIZE, usersResult.total)} / {usersResult.total}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={usersPage === 0}
                  onClick={() => setUsersPage((p) => p - 1)}
                  className="px-2 py-1 rounded border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
                >
                  ‹
                </button>
                <button
                  disabled={(usersPage + 1) * PAGE_SIZE >= usersResult.total}
                  onClick={() => setUsersPage((p) => p + 1)}
                  className="px-2 py-1 rounded border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
                >
                  ›
                </button>
              </div>
            </div>
          </Card>
        </Section>
      )}

      {/* Games table */}
      {gamesResult && (
        <Section title={t('admin.tables.games')}>
          <Card variant="bordered" className="p-0 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-2 text-left">ID</th>
                  <th className="px-4 py-2 text-left">{t('admin.tables.room')}</th>
                  <th className="px-4 py-2 text-center">{t('admin.tables.mode')}</th>
                  <th className="px-4 py-2 text-center">{t('admin.tables.status')}</th>
                  <th className="px-4 py-2 text-left">{t('admin.tables.players')}</th>
                  <th className="px-4 py-2 text-left">{t('admin.tables.winner')}</th>
                  <th className="px-4 py-2 text-right">{t('admin.tables.createdAt')}</th>
                </tr>
              </thead>
              <tbody>
                {gamesResult.data.map((g) => (
                  <tr key={g.id} className="border-t border-gray-100 hover:bg-gray-50">
                    <td className="px-4 py-2 text-gray-400">{g.id}</td>
                    <td className="px-4 py-2 font-medium text-gray-800 max-w-28 truncate">
                      {g.roomName}
                    </td>
                    <td className="px-4 py-2 text-center">
                      <span className="px-1.5 py-0.5 bg-gray-100 rounded text-xs text-gray-600">
                        {g.mode}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-center">
                      <span
                        className={`px-1.5 py-0.5 rounded text-xs font-medium ${
                          g.status === 'finished'
                            ? 'bg-green-100 text-green-700'
                            : g.status === 'playing'
                              ? 'bg-blue-100 text-blue-700'
                              : g.status === 'abandoned'
                                ? 'bg-red-100 text-red-600'
                                : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {g.status}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-gray-600">
                      {g.players.map((p) => p.username).join(', ')}
                    </td>
                    <td className="px-4 py-2 text-gray-600">{g.winnerUsername ?? '—'}</td>
                    <td className="px-4 py-2 text-right text-gray-400">{fmtDate(g.createdAtMs)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center justify-between px-4 py-2 border-t border-gray-100 text-sm text-gray-500">
              <span>
                {gamesPage * PAGE_SIZE + 1}–
                {Math.min((gamesPage + 1) * PAGE_SIZE, gamesResult.total)} / {gamesResult.total}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={gamesPage === 0}
                  onClick={() => setGamesPage((p) => p - 1)}
                  className="px-2 py-1 rounded border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
                >
                  ‹
                </button>
                <button
                  disabled={(gamesPage + 1) * PAGE_SIZE >= gamesResult.total}
                  onClick={() => setGamesPage((p) => p + 1)}
                  className="px-2 py-1 rounded border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
                >
                  ›
                </button>
              </div>
            </div>
          </Card>
        </Section>
      )}
    </div>
  );
}
