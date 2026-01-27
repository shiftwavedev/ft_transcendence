// import type { CreateGame } from '@ft-transcendence/shared-types';
import Box from '@mui/material/Box';
import Modal from '@mui/material/Modal';
// import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';

// import { useAuth } from '../../hooks/useAuth';
import { useTranslation } from '../../hooks/useTranslation';
import { api } from '../../lib/api';
import { queryClient } from '../../lib/queryClient';
import { Button } from '../ui/Button';

interface GameSelectionModalProps {
  open: boolean;
  onSubmit: () => void;
}

export function GameSelectionModal({ open, onSubmit }: GameSelectionModalProps) {
  const { t } = useTranslation();
  // const { user: currentUser } = useAuth();

  const submitMutation = useMutation({
    mutationFn: api.getSettings,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
    onError: (error) => {
      const errorMessage = error instanceof Error ? error.message : 'erreur de submit function';
      console.error(errorMessage);
    },
  });

  return (
    <Modal
      open={open}
      onSubmit={onSubmit}
      aria-labelledby="modal-modal-title"
      aria-describedby="modal-modal-description"
    >
      <Box className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] bg-white rounded-xl shadow-2xl p-6 border border-gray-100 outline-none">
        <h3 className="text-xl font-bold text-gray-900 mb-6 text-center">
          {t('pages.home.gameSelection.title')}
        </h3>

        <div className="space-y-6">
          <fieldset className="border border-gray-200 rounded-lg p-4">
            <legend className="text-sm font-semibold text-gray-700 px-2">
              {t('pages.home.gameSelection.mode.title')}
            </legend>
            <div className="flex gap-4 mt-2">
              <div className="flex items-center">
                <input
                  type="radio"
                  id="1v1"
                  name="Mode"
                  value="1v1"
                  className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                  defaultChecked
                />
                <label htmlFor="1v1" className="ml-2 text-sm text-gray-700">
                  {t('pages.home.gameSelection.mode.oneVsOne')}
                </label>
              </div>
              <div className="flex items-center">
                <input
                  type="radio"
                  id="1v1v1"
                  name="Mode"
                  value="1v1v1"
                  className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                />
                <label htmlFor="1v1v1" className="ml-2 text-sm text-gray-700">
                  {t('pages.home.gameSelection.mode.battleRoyale')}
                </label>
              </div>
            </div>
          </fieldset>

          <fieldset className="border border-gray-200 rounded-lg p-4">
            <legend className="text-sm font-semibold text-gray-700 px-2">
              {t('pages.home.gameSelection.visibility.title')}
            </legend>
            <div className="flex gap-4 mt-2">
              <div className="flex items-center">
                <input
                  type="radio"
                  id="Private"
                  name="Visibility"
                  value="Private"
                  className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                />
                <label htmlFor="Private" className="ml-2 text-sm text-gray-700">
                  {t('pages.home.gameSelection.visibility.private')}
                </label>
              </div>
              <div className="flex items-center">
                <input
                  type="radio"
                  id="Public"
                  name="Visibility"
                  value="Public"
                  className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                  defaultChecked
                />
                <label htmlFor="Public" className="ml-2 text-sm text-gray-700">
                  {t('pages.home.gameSelection.visibility.public')}
                </label>
              </div>
            </div>
          </fieldset>

          <div className="pt-4 flex justify-end">
            <Link to="/game">
              <Button variant="primary" onClick={() => submitMutation.mutate()} fullWidth>
                {t('pages.home.gameSelection.submit')}
              </Button>
            </Link>
          </div>
        </div>
      </Box>
    </Modal>
  );
}
