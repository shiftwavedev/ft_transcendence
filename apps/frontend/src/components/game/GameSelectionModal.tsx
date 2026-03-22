import type { CreateGame, CreateGameResponse } from '@ft-transcendence/shared-types';
import Box from '@mui/material/Box';
import Modal from '@mui/material/Modal';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useTranslation } from '../../hooks/useTranslation';
import { api } from '../../lib/api';
import { ApiError } from '../../lib/apiError';
import { queryClient } from '../../lib/queryClient';
import { Button } from '../ui/Button';

interface GameSelectionModalProps {
  open: boolean;
  userName: string;
  onClose: () => void;
}

export function GameSelectionModal({ open, userName, onClose }: GameSelectionModalProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submitMutation = useMutation({
    mutationFn: api.createGame,
    onSuccess: (data: CreateGameResponse['data']) => {
      setErrorMessage(null);
      queryClient.invalidateQueries({ queryKey: ['mode'] });
      sessionStorage.setItem('gameMode', data.mode);
      sessionStorage.setItem('roomName', data.roomName);
      navigate(`/game/${data.roomId}`);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        const msg = t('pages.home.gameSelection.errors.roomNameTaken');
        setErrorMessage(Array.isArray(msg) ? msg[0] : msg);
      } else {
        const msg = t('pages.home.gameSelection.errors.createFailed');
        setErrorMessage(Array.isArray(msg) ? msg[0] : msg);
      }
      console.error(error);
    },
  });

  const onCreateGame = () => {
    const form = document.getElementById('myFormGame') as HTMLFormElement | null;
    if (!form) return;

    const formData = new FormData(form);
    const values = {
      mode: formData.get('Mode') as '1v1' | '1v1v1',
      visibility: formData.get('Visibility') as 'public' | 'private',
      roomName: (formData.get('roomName') as string) || userName,
    };
    const infosRoom: CreateGame = values as CreateGame;
    return submitMutation.mutate(infosRoom);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      aria-labelledby="modal-modal-title"
      aria-describedby="modal-modal-description"
    >
      <Box className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-11/12 max-w-[500px] bg-game-surface rounded-xl shadow-2xl p-6 border border-game-border outline-none">
        <h3 className="text-xl font-bold font-display text-game-primary mb-6 text-center">
          {t('pages.home.gameSelection.title')}
        </h3>

        <form
          className="space-y-6"
          id="myFormGame"
          onSubmit={(e) => {
            e.preventDefault();
            onCreateGame();
          }}
        >
          <fieldset className="border border-game-border rounded-lg p-4">
            <legend className="text-sm font-semibold text-game-primary px-2">
              {t('pages.home.gameSelection.mode.title')}
            </legend>
            <div className="flex gap-4 mt-2">
              <div className="flex items-center">
                <input
                  type="radio"
                  id="1v1"
                  name="Mode"
                  value="1v1"
                  className="w-4 h-4 accent-[var(--color-accent-primary)] border-game-border focus:ring-game-accent"
                  defaultChecked
                />
                <label htmlFor="1v1" className="ml-2 text-sm text-game-primary">
                  {t('pages.home.gameSelection.mode.oneVsOne')}
                </label>
              </div>
              <div className="flex items-center">
                <input
                  type="radio"
                  id="1v1v1"
                  name="Mode"
                  value="1v1v1"
                  className="w-4 h-4 accent-[var(--color-accent-primary)] border-game-border focus:ring-game-accent"
                />
                <label htmlFor="1v1v1" className="ml-2 text-sm text-game-primary">
                  {t('pages.home.gameSelection.mode.battleRoyale')}
                </label>
              </div>
            </div>
          </fieldset>

          <fieldset className="border border-game-border rounded-lg p-4">
            <legend className="text-sm font-semibold text-game-primary px-2">
              {t('pages.home.gameSelection.visibility.title')}
            </legend>
            <div className="flex gap-4 mt-2">
              <div className="flex items-center">
                <input
                  type="radio"
                  id="private"
                  name="Visibility"
                  value="private"
                  className="w-4 h-4 accent-[var(--color-accent-primary)] border-game-border focus:ring-game-accent"
                />
                <label htmlFor="private" className="ml-2 text-sm text-game-primary">
                  {t('pages.home.gameSelection.visibility.private')}
                </label>
              </div>
              <div className="flex items-center">
                <input
                  type="radio"
                  id="public"
                  name="Visibility"
                  value="public"
                  className="w-4 h-4 accent-[var(--color-accent-primary)] border-game-border focus:ring-game-accent"
                  defaultChecked
                />
                <label htmlFor="public" className="ml-2 text-sm text-game-primary">
                  {t('pages.home.gameSelection.visibility.public')}
                </label>
              </div>
            </div>
          </fieldset>

          <div className="border border-game-border rounded-lg p-4">
            <label
              htmlFor="roomName"
              className="block text-sm font-semibold text-game-primary mb-2"
            >
              {t('pages.home.gameSelection.roomName')}
            </label>
            <input
              type="text"
              id="roomName"
              name="roomName"
              required
              minLength={1}
              maxLength={50}
              className="w-full px-3 py-2 border border-game-border bg-game-elevated text-game-primary placeholder:text-game-muted rounded-md focus:outline-none focus:ring-2 focus:ring-game-accent"
              placeholder={userName}
              onChange={() => setErrorMessage(null)}
            />
          </div>

          {errorMessage && (
            <div className="bg-game-danger/10 border border-game-danger/30 rounded-lg p-3">
              <p className="text-sm text-game-danger">{errorMessage}</p>
            </div>
          )}

          <div className="pt-4 flex justify-end">
            <Button
              type="button"
              variant="primary"
              onClick={(e) => {
                e.preventDefault();
                onCreateGame();
              }}
              fullWidth
            >
              {t('pages.home.gameSelection.submit')}
            </Button>
          </div>
        </form>
      </Box>
    </Modal>
  );
}
