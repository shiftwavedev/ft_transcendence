import type { AvailableRoom, CreateGame, CreateGameResponse } from '@ft-transcendence/shared-types';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useTranslation } from '../hooks/useTranslation';
import { api } from '../lib/api';
import { ApiError } from '../lib/apiError';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

// ─── Create Game Panel ────────────────────────────────────────────────────────

function CreateGamePanel() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'1v1' | '1v1v1'>('1v1');
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [roomName, setRoomName] = useState('');

  const createMutation = useMutation({
    mutationFn: api.createGame,
    onSuccess: (data: CreateGameResponse['data']) => {
      setError(null);
      sessionStorage.setItem('gameMode', data.mode);
      sessionStorage.setItem('roomName', data.roomName);
      navigate(`/game/${data.roomId}`);
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 409) {
        setError(t('pages.lobby.create.errors.roomNameTaken') as string);
      } else {
        setError(t('pages.lobby.create.errors.createFailed') as string);
      }
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const payload: CreateGame = {
      mode,
      visibility,
      roomName: roomName.trim() || (user?.username ?? 'room'),
    };
    createMutation.mutate(payload);
  };

  return (
    <Card variant="bordered" className="p-6 h-full">
      <h2 className="text-lg font-bold font-display text-game-primary mb-6">
        {t('pages.lobby.create.title')}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Mode */}
        <fieldset className="border border-game-border rounded-lg p-4">
          <legend className="text-xs font-semibold text-game-primary px-2 uppercase tracking-wider">
            {t('pages.lobby.create.mode.title')}
          </legend>
          <div className="flex flex-col gap-3 mt-2">
            {(['1v1', '1v1v1'] as const).map((m) => (
              <label key={m} className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="radio"
                  name="mode"
                  value={m}
                  checked={mode === m}
                  onChange={() => setMode(m)}
                  className="w-4 h-4 accent-(--color-accent-primary) border-game-border focus:ring-game-accent"
                />
                <span className="text-sm text-game-primary group-hover:text-game-accent transition-colors">
                  {m === '1v1'
                    ? t('pages.lobby.create.mode.oneVsOne')
                    : t('pages.lobby.create.mode.battleRoyale')}
                </span>
                <span className="ml-auto text-xs font-mono text-game-muted">
                  {m === '1v1' ? '2p' : '3p'}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {/* Visibility */}
        <fieldset className="border border-game-border rounded-lg p-4">
          <legend className="text-xs font-semibold text-game-primary px-2 uppercase tracking-wider">
            {t('pages.lobby.create.visibility.title')}
          </legend>
          <div className="flex gap-6 mt-2">
            {(['public', 'private'] as const).map((v) => (
              <label key={v} className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="radio"
                  name="visibility"
                  value={v}
                  checked={visibility === v}
                  onChange={() => setVisibility(v)}
                  className="w-4 h-4 accent-(--color-accent-primary) border-game-border focus:ring-game-accent"
                />
                <span className="text-sm text-game-primary group-hover:text-game-accent transition-colors">
                  {v === 'public'
                    ? t('pages.lobby.create.visibility.public')
                    : t('pages.lobby.create.visibility.private')}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {/* Room name */}
        <div>
          <label
            htmlFor="lobbyRoomName"
            className="block text-xs font-semibold text-game-primary uppercase tracking-wider mb-2"
          >
            {t('pages.lobby.create.roomName')}
          </label>
          <input
            id="lobbyRoomName"
            type="text"
            value={roomName}
            onChange={(e) => {
              setRoomName(e.target.value);
              setError(null);
            }}
            maxLength={50}
            placeholder={user?.username ?? ''}
            className="w-full px-3 py-2 border border-game-border bg-game-elevated text-game-primary placeholder:text-game-muted rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-game-accent"
          />
        </div>

        {error && (
          <div className="bg-game-danger/10 border border-game-danger/30 rounded-lg p-3">
            <p className="text-sm text-game-danger">{error}</p>
          </div>
        )}

        <Button type="submit" variant="primary" fullWidth disabled={createMutation.isPending}>
          {createMutation.isPending
            ? t('pages.lobby.create.creating')
            : t('pages.lobby.create.submit')}
        </Button>
      </form>
    </Card>
  );
}

// ─── Room Row ─────────────────────────────────────────────────────────────────

function RoomRow({ room }: { room: AvailableRoom }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isFull = room.players >= room.maxPlayers;

  const handleJoin = () => {
    sessionStorage.setItem('gameMode', room.mode);
    sessionStorage.setItem('roomName', room.roomName);
    navigate(`/game/${room.roomId}`);
  };

  return (
    <div className="flex items-center gap-3 px-4 py-3 border-b border-game-border last:border-0 hover:bg-game-elevated transition-colors">
      {/* Room name */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-game-primary truncate">{room.roomName}</p>
        <p className="text-xs text-game-muted mt-0.5">
          {room.mode === '1v1' ? t('pages.lobby.rooms.mode1v1') : t('pages.lobby.rooms.mode1v1v1')}
        </p>
      </div>

      {/* Players badge */}
      <span
        className={`text-xs font-mono px-2 py-1 rounded-md ${
          isFull ? 'bg-game-danger/10 text-game-danger' : 'bg-game-accent/10 text-game-accent'
        }`}
      >
        {(t('pages.lobby.rooms.players') as string)
          .replace('{current}', String(room.players))
          .replace('{max}', String(room.maxPlayers))}
      </span>

      {/* Join button */}
      <Button
        type="button"
        variant="secondary"
        disabled={isFull}
        onClick={handleJoin}
        className="shrink-0"
      >
        {isFull ? t('pages.lobby.rooms.full') : t('pages.lobby.rooms.join')}
      </Button>
    </div>
  );
}

// ─── Public Rooms Panel ───────────────────────────────────────────────────────

function PublicRoomsPanel() {
  const { t } = useTranslation();

  const {
    data: rooms = [],
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['publicRooms'],
    queryFn: api.getPublicRooms,
    refetchInterval: 5000,
    staleTime: 3000,
  });

  return (
    <Card variant="bordered" className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-game-border">
        <h2 className="text-lg font-bold font-display text-game-primary">
          {t('pages.lobby.rooms.title')}
        </h2>
        <div className="flex items-center gap-3">
          {/* Live dot */}
          <span className="flex items-center gap-1.5 text-xs text-game-muted">
            <span
              className={`w-2 h-2 rounded-full ${
                isFetching ? 'bg-game-cta animate-pulse' : 'bg-game-success'
              }`}
            />
            {rooms.length > 0 && <span className="font-mono">{rooms.length}</span>}
          </span>

          <button
            onClick={() => void refetch()}
            disabled={isFetching}
            className="text-xs text-game-secondary hover:text-game-accent transition-colors disabled:opacity-50 border border-game-border rounded px-2 py-1"
            type="button"
          >
            {t('pages.lobby.rooms.refresh')}
          </button>
        </div>
      </div>

      {/* Room list */}
      <div className="flex-1 overflow-y-auto">
        {rooms.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-16 px-6 text-center">
            {/* Empty board icon */}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="w-12 h-12 text-game-border mb-4"
              stroke="currentColor"
              strokeWidth={1}
            >
              <rect x="2" y="2" width="9" height="9" rx="1" />
              <rect x="13" y="2" width="9" height="9" rx="1" />
              <rect x="2" y="13" width="9" height="9" rx="1" />
              <rect x="13" y="13" width="9" height="9" rx="1" />
            </svg>
            <p className="text-sm text-game-muted">{t('pages.lobby.rooms.empty')}</p>
          </div>
        ) : (
          rooms.map((room) => <RoomRow key={room.roomId} room={room} />)
        )}
      </div>
    </Card>
  );
}

// ─── Game Lobby Page ──────────────────────────────────────────────────────────

/**
 * @brief Game lobby — create a new game or join a public room
 * @access Protected (authenticated users only)
 */
export function GameLobbyPage() {
  const { t } = useTranslation();
  useDocumentTitle(t('pages.lobby.title') as string);

  return (
    <div className="flex-1 bg-game-base">
      <div className="max-w-6xl mx-auto px-4 py-10">
        {/* Page heading */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-display text-game-primary tracking-tight">
            {t('pages.lobby.title')}
          </h1>
          <p className="text-game-secondary mt-1 text-sm">{t('pages.lobby.subtitle')}</p>
        </div>

        {/* Two-panel layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6 items-start">
          <CreateGamePanel />
          <PublicRoomsPanel />
        </div>
      </div>
    </div>
  );
}
