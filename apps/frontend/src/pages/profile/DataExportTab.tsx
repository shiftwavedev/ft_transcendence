import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import { Button } from '../../components/ui/Button.tsx';
import { Card } from '../../components/ui/Card.tsx';
import { api } from '../../lib/api';

/**
 * Data Export tab component
 */
export function DataExportTab() {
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
      setMessage({ text: 'Data exported successfully', isError: false });
    },
    onError: (error: Error) => {
      setMessage({ text: error.message || 'Failed to export data', isError: true });
    },
  });

  return (
    <Card className="w-full">
      {message && (
        <div
          className={`mb-4 p-3 rounded ${message.isError ? 'bg-red-50 text-red-800 border border-red-200' : 'bg-green-50 text-green-800 border border-green-200'}`}
        >
          {message.text}
        </div>
      )}
      <h2 className="text-xl font-semibold mb-2">Data Export</h2>
      <p className="text-sm text-gray-600 mb-6">
        Download all your personal data in JSON format. This includes your profile information,
        settings, and activity history.
      </p>
      <Button
        type="button"
        variant="primary"
        fullWidth
        onClick={() => exportMutation.mutate()}
        disabled={exportMutation.isPending}
      >
        {exportMutation.isPending ? 'Exporting...' : 'Export My Data'}
      </Button>
    </Card>
  );
}
