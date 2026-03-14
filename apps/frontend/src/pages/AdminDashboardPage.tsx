import type {
  AdminGameEntry,
  AdminOverview,
  AdminUserEntry,
  ModeSplit,
  TimeSeriesPoint,
  TopPlayer,
} from '@ft-transcendence/shared-types';
import type { ApexOptions } from 'apexcharts';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Chart from 'react-apexcharts';
import { useEffect, useMemo, useRef, useState } from 'react';

import { Card } from '../components/ui/Card';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../hooks/useTranslation';
import { api } from '../lib/api';

function AreaChart({
  data,
  color = '#3b82f6',
  seriesName = 'Series',
}: {
  data: TimeSeriesPoint[];
  color?: string;
  seriesName?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const updateWidth = () => {
      const nextWidth = Math.round(element.getBoundingClientRect().width);
      setContainerWidth((prev) => (prev === nextWidth ? prev : nextWidth));
    };

    updateWidth();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateWidth);
      return () => window.removeEventListener('resize', updateWidth);
    }

    const observer = new ResizeObserver(updateWidth);
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  const viewportWidth = Math.max(containerWidth, 320);
  const isMobile = viewportWidth < 640;
  const isNarrowMobile = viewportWidth < 420;
  const chartHeight = isMobile ? 170 : 190;
  const categories = useMemo(() => data.map((d) => d.date.slice(5)), [data]);
  const seriesData = useMemo(() => data.map((d) => d.count), [data]);
  const tickCapacity = Math.max(2, Math.floor((viewportWidth - 24) / (isMobile ? 72 : 90)));
  const tickAmount = Math.min(Math.max(categories.length - 1, 1), tickCapacity);

  const options = useMemo<ApexOptions>(
    () => ({
      chart: {
        type: 'area',
        height: chartHeight,
        maxWidth: '100%',
        fontFamily: 'Inter, sans-serif',
        toolbar: { show: false },
        dropShadow: { enabled: false },
        redrawOnParentResize: true,
        redrawOnWindowResize: true,
        parentHeightOffset: 0,
      },
      tooltip: {
        enabled: true,
        x: { show: true },
      },
      fill: {
        type: 'gradient',
        gradient: {
          opacityFrom: 0.45,
          opacityTo: 0,
          shade: 'light',
          gradientToColors: [color],
        },
      },
      dataLabels: { enabled: false },
      stroke: {
        width: isMobile ? 3 : 4,
        curve: 'smooth',
      },
      grid: {
        show: true,
        borderColor: '#e5e7eb',
        strokeDashArray: 4,
        padding: {
          left: isNarrowMobile ? 0 : 4,
          right: 2,
          top: -6,
          bottom: 0,
        },
      },
      colors: [color],
      markers: {
        size: 0,
        hover: { sizeOffset: 4 },
      },
      xaxis: {
        categories,
        labels: {
          show: true,
          rotate: 0,
          hideOverlappingLabels: true,
          style: {
            fontSize: isNarrowMobile ? '9px' : '10px',
            colors: '#9ca3af',
          },
        },
        axisBorder: { show: false },
        axisTicks: { show: false },
        tickAmount,
      },
      yaxis: {
        labels: {
          show: !isNarrowMobile,
          style: {
            fontSize: '10px',
            colors: '#9ca3af',
          },
        },
        min: 0,
      },
      responsive: [],
    }),
    [categories, chartHeight, color, isMobile, isNarrowMobile, tickAmount]
  );

  const series = useMemo(
    () => [
      {
        name: seriesName,
        data: seriesData,
      },
    ],
    [seriesData, seriesName]
  );

  return (
    <div ref={containerRef} className="w-full min-w-0">
      <div className="h-[170px] w-full sm:h-[190px]">
        <Chart options={options} series={series} type="area" height="100%" width="100%" />
      </div>
    </div>
  );
}

// ─── Flowbite-style pie chart (ApexCharts) ────────────────────────────────────

const DONUT_COLORS = ['#3b82f6', '#6366f1', '#f59e0b', '#10b981'];

function DonutChart({ data }: { data: ModeSplit[] }) {
  const series = useMemo(() => data.map((d) => d.count), [data]);
  const labels = useMemo(() => data.map((d) => d.mode), [data]);
  const total = data.reduce((s, d) => s + d.count, 0) || 1;
  const colors = useMemo(
    () => labels.map((_, i) => DONUT_COLORS[i % DONUT_COLORS.length]),
    [labels]
  );

  const options = useMemo<ApexOptions>(
    () => ({
      chart: {
        type: 'pie',
        width: '100%',
        height: 320,
        fontFamily: 'Inter, sans-serif',
        toolbar: { show: false },
      },
      labels,
      colors,
      stroke: {
        colors: ['#ffffff'],
        width: 2,
        lineCap: 'butt',
      },
      plotOptions: {
        pie: {
          expandOnClick: false,
          dataLabels: {
            offset: -18,
          },
        },
      },
      dataLabels: {
        enabled: true,
        formatter: (value: number) => `${Math.round(value)}%`,
        style: {
          fontFamily: 'Inter, sans-serif',
          fontSize: '11px',
          fontWeight: 600,
        },
        dropShadow: { enabled: false },
      },
      legend: {
        position: 'bottom',
        fontFamily: 'Inter, sans-serif',
        fontSize: '12px',
        itemMargin: {
          horizontal: 8,
          vertical: 4,
        },
      },
      tooltip: {
        y: {
          formatter: (value: number) => `${value} games`,
        },
      },
      responsive: [
        {
          breakpoint: 640,
          options: {
            chart: {
              height: 260,
            },
            dataLabels: {
              style: {
                fontSize: '10px',
              },
            },
            legend: {
              fontSize: '11px',
            },
          },
        },
      ],
    }),
    [colors, labels]
  );

  return (
    <div className="w-full min-w-0">
      <div className="mb-3 flex items-center justify-between border-b border-gray-100 pb-3">
        <span className="text-sm text-gray-500">Total games by mode</span>
        <span className="text-sm font-semibold text-gray-900">{total}</span>
      </div>
      <div className="h-[260px] w-full sm:h-[320px]">
        <Chart options={options} series={series} type="pie" height="100%" width="100%" />
      </div>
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
    <section className="min-w-0">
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
  const getGameStatusLabel = (status: string): string => {
    if (status === 'finished') return t('admin.tables.statusValues.finished') as string;
    if (status === 'playing') return t('admin.tables.statusValues.playing') as string;
    if (status === 'abandoned') return t('admin.tables.statusValues.abandoned') as string;
    if (status === 'waiting') return t('admin.tables.statusValues.waiting') as string;

    return status;
  };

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
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-xs sm:text-sm">
                  <thead className="bg-gray-50 text-[11px] sm:text-xs text-gray-500 uppercase">
                    <tr>
                      <th className="px-2 py-2 text-left sm:px-4">#</th>
                      <th className="px-2 py-2 text-left sm:px-4">{t('admin.tables.player')}</th>
                      <th className="px-2 py-2 text-right sm:px-4">{t('admin.tables.played')}</th>
                      <th className="px-2 py-2 text-right sm:px-4">{t('admin.tables.won')}</th>
                      <th className="px-2 py-2 text-right sm:px-4">{t('admin.tables.winRate')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topPlayers.map((p, i) => (
                      <tr key={p.userId} className="border-t border-gray-100 hover:bg-gray-50">
                        <td className="px-2 py-2 text-gray-400 sm:px-4">{i + 1}</td>
                        <td className="px-2 py-2 font-medium text-gray-800 sm:px-4">
                          {p.username}
                        </td>
                        <td className="px-2 py-2 text-right text-gray-600 sm:px-4">
                          {p.gamesPlayed}
                        </td>
                        <td className="px-2 py-2 text-right text-gray-600 sm:px-4">{p.gamesWon}</td>
                        <td className="px-2 py-2 text-right font-semibold text-blue-600 sm:px-4">
                          {p.winRate}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </Section>
        )}
      </div>

      {/* Users table */}
      {usersResult && (
        <Section title={t('admin.tables.users')}>
          <Card variant="bordered" className="p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-xs sm:text-sm">
                <thead className="bg-gray-50 text-[11px] sm:text-xs text-gray-500 uppercase">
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
                  {usersResult.data.map((u) => (
                    <tr key={u.id} className="border-t border-gray-100 hover:bg-gray-50">
                      <td className="px-2 py-2 text-gray-400 sm:px-4">{u.id}</td>
                      <td className="px-2 py-2 font-medium text-gray-800 sm:px-4">{u.username}</td>
                      <td className="px-2 py-2 text-gray-500 sm:px-4">{u.email}</td>
                      <td className="px-2 py-2 text-center sm:px-4">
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
                      <td className="px-2 py-2 text-right text-gray-600 sm:px-4">
                        {u.gamesPlayed}
                      </td>
                      <td className="px-2 py-2 text-center sm:px-4">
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
                          {u.role === 'admin'
                            ? t('admin.tables.demote')
                            : t('admin.tables.promote')}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-xs sm:text-sm">
                <thead className="bg-gray-50 text-[11px] sm:text-xs text-gray-500 uppercase">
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
                  {gamesResult.data.map((g) => (
                    <tr key={g.id} className="border-t border-gray-100 hover:bg-gray-50">
                      <td className="px-2 py-2 text-gray-400 sm:px-4">{g.id}</td>
                      <td className="px-2 py-2 font-medium text-gray-800 max-w-28 truncate sm:px-4">
                        {g.roomName}
                      </td>
                      <td className="px-2 py-2 text-center sm:px-4">
                        <span className="px-1.5 py-0.5 bg-gray-100 rounded text-xs text-gray-600">
                          {g.mode}
                        </span>
                      </td>
                      <td className="px-2 py-2 text-center sm:px-4">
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
                          {getGameStatusLabel(g.status)}
                        </span>
                      </td>
                      <td className="px-2 py-2 text-gray-600 sm:px-4">
                        {g.players.map((p) => p.username).join(', ')}
                      </td>
                      <td className="px-2 py-2 text-gray-600 sm:px-4">{g.winnerUsername ?? '—'}</td>
                      <td className="px-2 py-2 text-right text-gray-400 sm:px-4">
                        {fmtDate(g.createdAtMs)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
