import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import { Button } from '../../components/ui/Button.tsx';
import { Card } from '../../components/ui/Card.tsx';
import { useTranslation } from '../../hooks/useTranslation';
import { api } from '../../lib/api';

/**
 * Data Export tab component
 */
export function DataExportTab() {
  const { t } = useTranslation();
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const exportMutation = useMutation({
    mutationFn: api.exportUserData,
    onSuccess: (data) => {
      const jsonString = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const dateStr = new Date().toISOString().split('T')[0];
      link.href = url;
      link.download = `gdpr-export-${dateStr}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setMessage({
        text: t('pages.profil.dataExport.exportSuccess') as string,
        isError: false,
      });
    },
    onError: (error: Error) => {
      setMessage({ text: error.message || 'Failed to export data', isError: true });
    },
  });

  return (
    <Card className="w-full">
      {message && (
        <div
          className={`mb-4 p-3 rounded ${message.isError ? 'bg-game-danger/10 text-game-danger border border-game-danger/30' : 'bg-game-success/10 text-game-success border border-game-success/30'}`}
        >
          {message.text}
        </div>
      )}
      <h2 className="text-xl font-semibold mb-2">{t('pages.profil.dataExport.title')}</h2>
      <p className="text-sm text-game-secondary mb-6">{t('pages.profil.dataExport.description')}</p>
      <Button
        type="button"
        variant="primary"
        fullWidth
        onClick={() => exportMutation.mutate()}
        disabled={exportMutation.isPending}
      >
        {exportMutation.isPending
          ? (t('pages.profil.dataExport.exporting') as string)
          : (t('pages.profil.dataExport.exportButton') as string)}
      </Button>
    </Card>
  );
}
