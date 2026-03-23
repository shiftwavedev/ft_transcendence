import type {
  FriendsLeaderboardEntry,
  MatchHistoryEntry,
  PlayerStats,
} from '@ft-transcendence/shared-types';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';

import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { TttLogo } from '../components/ui/TttLogo';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useTranslation } from '../hooks/useTranslation';
import { api } from '../lib/api';

// ─── Icons ────────────────────────────────────────────────────────────────────

function MultiplayerIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9" cy="7" r="4" stroke="currentColor" strokeWidth="2" />
      <path
        d="M23 21v-2a4 4 0 0 0-3-3.87"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M16 3.13a4 4 0 0 1 0 7.75"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function LeaderboardIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M18 20V10M12 20V4M6 20v-6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ─── Feature Card ─────────────────────────────────────────────────────────────

function FeatureCard({
  title,
  desc,
  icon,
}: {
  title: string;
  desc: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="text-center px-4 py-6">
      <div className="flex justify-center mb-3 text-game-accent">{icon}</div>
      <p className="font-semibold font-display text-game-primary">{title}</p>
      <p className="text-sm text-game-muted mt-1">{desc}</p>
    </div>
  );
}

// ─── Stat Box ─────────────────────────────────────────────────────────────────

function StatBox({
  label,
  value,
  accent,
}: {
  label: string;
  value: string | number;
  accent?: string;
}) {
  return (
    <div className="bg-game-elevated rounded-lg p-3 text-center">
      <p className={`text-2xl font-bold font-mono ${accent ?? 'text-game-primary'}`}>{value}</p>
      <p className="text-xs text-game-muted mt-0.5">{label}</p>
    </div>
  );
}

// ─── Stats Panel ──────────────────────────────────────────────────────────────

function StatsPanel({
  stats,
  lastMatch,
  isLoading,
}: {
  stats: PlayerStats | null;
  lastMatch: MatchHistoryEntry | null;
  isLoading: boolean;
}) {
  const { t } = useTranslation();

  return (
    <Card variant="bordered">
      <h2 className="text-xs font-semibold text-game-muted uppercase tracking-wider mb-4">
        {t('pages.home.dashboard.stats.title')}
      </h2>

      {isLoading ? (
        <p className="text-game-muted text-sm">{t('common.loading')}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <StatBox
              label={t('pages.home.dashboard.stats.wins') as string}
              value={stats?.gamesWon ?? 0}
              accent="text-game-success"
            />
            <StatBox
              label={t('pages.home.dashboard.stats.losses') as string}
              value={stats?.gamesLost ?? 0}
              accent="text-game-danger"
            />
            <StatBox
              label={t('pages.home.dashboard.stats.draws') as string}
              value={stats?.gamesDraw ?? 0}
            />
            <StatBox
              label={t('pages.home.dashboard.stats.winRate') as string}
              value={`${stats?.gamesPlayed ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100) : 0}%`}
              accent="text-game-accent"
            />
          </div>

          <div className="border-t border-game-border pt-3">
            <p className="text-xs text-game-muted mb-2">
              {t('pages.home.dashboard.stats.lastMatch')}
            </p>
            {lastMatch ? (
              <div className="flex items-center gap-2">
                <span
                  className={`text-sm font-semibold ${
                    lastMatch.result === 'win'
                      ? 'text-game-success'
                      : lastMatch.result === 'loss'
                        ? 'text-game-danger'
                        : 'text-game-muted'
                  }`}
                >
                  {lastMatch.result === 'win'
                    ? t('pages.home.dashboard.stats.resultWin')
                    : lastMatch.result === 'loss'
                      ? t('pages.home.dashboard.stats.resultLoss')
                      : t('pages.home.dashboard.stats.resultDraw')}
                </span>
                <span className="text-sm text-game-secondary">
                  {(t('pages.home.dashboard.stats.vsOpponent') as string).replace(
                    '{opponent}',
                    lastMatch.opponentUsername
                  )}
                </span>
              </div>
            ) : (
              <p className="text-sm text-game-muted">{t('pages.home.dashboard.stats.noMatches')}</p>
            )}
          </div>
        </>
      )}
    </Card>
  );
}

// ─── Friends Leaderboard Panel ────────────────────────────────────────────────

function FriendsLeaderboardPanel({
  entries,
  currentUserId,
  isLoading,
}: {
  entries: FriendsLeaderboardEntry[];
  currentUserId: number;
  isLoading: boolean;
}) {
  const { t } = useTranslation();
  const maxWinRate = entries.length > 0 ? entries[0].winRate : 100;

  return (
    <Card variant="bordered">
      <h2 className="text-xs font-semibold text-game-muted uppercase tracking-wider mb-4">
        {t('pages.home.dashboard.leaderboard.title')}
      </h2>

      {isLoading ? (
        <p className="text-game-muted text-sm">{t('common.loading')}</p>
      ) : entries.length === 0 ? (
        <p className="text-sm text-game-muted">{t('pages.home.dashboard.leaderboard.noFriends')}</p>
      ) : (
        <ol className="space-y-3">
          {entries.map((entry, index) => {
            const isCurrentUser = entry.userId === currentUserId;
            const barWidth = maxWinRate > 0 ? Math.round((entry.winRate / maxWinRate) * 100) : 0;

            return (
              <li key={entry.userId} className="flex items-center gap-3">
                <span className="w-5 shrink-0 text-right text-sm text-game-muted font-mono">
                  {index + 1}.
                </span>

                <span
                  className={`w-24 shrink-0 truncate text-sm font-medium ${isCurrentUser ? 'text-game-accent' : 'text-game-primary'}`}
                >
                  {entry.username}
                  {isCurrentUser && (
                    <span className="ml-1 text-xs text-game-muted font-normal">
                      ({t('pages.home.dashboard.leaderboard.you')})
                    </span>
                  )}
                </span>

                <div className="flex-1 h-2 bg-game-elevated rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${isCurrentUser ? 'bg-game-accent' : 'bg-game-border-accent'}`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>

                <span className="w-10 shrink-0 text-right text-sm font-mono text-game-secondary">
                  {Math.round(entry.winRate)}%
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}

// ─── Unauthenticated View ─────────────────────────────────────────────────────

function UnauthenticatedView() {
  const { t } = useTranslation();

  return (
    <div className="flex-1">
      {/* Hero */}
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="flex justify-center items-center gap-3 mb-4">
          <TttLogo size={48} />
          <h1 className="text-4xl font-bold font-display text-game-primary tracking-tight">
            ft_transcendence
          </h1>
        </div>
        <p className="text-lg text-game-secondary mb-8">{t('pages.home.tagline')}</p>
        <div className="flex justify-center gap-4">
          <Link to="/register">
            <Button variant="primary">{t('pages.home.createAccount')}</Button>
          </Link>
          <Link to="/login">
            <Button variant="secondary">{t('pages.home.signIn')}</Button>
          </Link>
        </div>
      </div>

      {/* Feature cards */}
      <div className="max-w-3xl mx-auto px-4 pb-16 border-t border-game-border">
        <div className="grid grid-cols-1 sm:grid-cols-3">
          <FeatureCard
            title={t('pages.home.features.multiplayer.title') as string}
            desc={t('pages.home.features.multiplayer.desc') as string}
            icon={<MultiplayerIcon />}
          />
          <FeatureCard
            title={t('pages.home.features.leaderboard.title') as string}
            desc={t('pages.home.features.leaderboard.desc') as string}
            icon={<LeaderboardIcon />}
          />
          <FeatureCard
            title={t('pages.home.features.liveChat.title') as string}
            desc={t('pages.home.features.liveChat.desc') as string}
            icon={<ChatIcon />}
          />
        </div>
      </div>
    </div>
  );
}

// ─── Authenticated View ───────────────────────────────────────────────────────

function AuthenticatedView() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const { data: stats, isLoading: statsLoading } = useQuery<PlayerStats>({
    queryKey: ['myStats'],
    queryFn: api.getMyStats,
    staleTime: 60_000,
  });

  const { data: lastMatches } = useQuery<MatchHistoryEntry[]>({
    queryKey: ['myMatchHistory', 1],
    queryFn: () => api.getMyMatchHistory(1),
    staleTime: 60_000,
  });

  const { data: leaderboard = [], isLoading: lbLoading } = useQuery<FriendsLeaderboardEntry[]>({
    queryKey: ['friendsLeaderboard'],
    queryFn: api.getFriendsLeaderboard,
    staleTime: 60_000,
  });

  return (
    <div className="flex-1">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header row */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold font-display text-game-primary tracking-tight">
            {(t('pages.home.welcomeBack') as string).replace('{username}', user?.username ?? '')}
          </h1>
          <Button variant="primary" onClick={() => navigate('/game')}>
            {t('pages.home.dashboard.playNow')}
          </Button>
        </div>

        {/* Dashboard grid */}
        <div className="grid md:grid-cols-2 gap-6">
          <StatsPanel
            stats={stats ?? null}
            lastMatch={lastMatches?.[0] ?? null}
            isLoading={statsLoading}
          />
          <FriendsLeaderboardPanel
            entries={leaderboard}
            currentUserId={user?.id ?? 0}
            isLoading={lbLoading}
          />
        </div>
      </div>
    </div>
  );
}

// ─── HomePage ─────────────────────────────────────────────────────────────────

/**
 * @brief Home page — hero for guests, personal dashboard for authenticated users
 */
export function HomePage() {
  const { isAuthenticated } = useAuth();
  const { t } = useTranslation();
  useDocumentTitle(t('pages.home.pageTitle') as string);
  return isAuthenticated ? <AuthenticatedView /> : <UnauthenticatedView />;
}
