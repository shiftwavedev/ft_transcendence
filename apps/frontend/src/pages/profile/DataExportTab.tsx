import { useMutation } from '@tanstack/react-query';

import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button.tsx';
import { Card } from '../../components/ui/Card.tsx';
import { useFormMessage } from '../../hooks/useFormMessage';
import { useTranslation } from '../../hooks/useTranslation';
import { api } from '../../lib/api';

/**
 * Data Export tab component
 */
export function DataExportTab() {
  const { t } = useTranslation();
  const { message, setSuccess, setError } = useFormMessage();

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
      setSuccess(t('pages.profil.dataExport.exportSuccess') as string);
    },
    onError: (error: Error) => {
      setError(error.message || 'Failed to export data');
    },
  });

  return (
    <Card className="w-full">
      {message && (
        <Alert variant={message.isError ? 'error' : 'success'} className="mb-4">
          {message.text}
        </Alert>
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
