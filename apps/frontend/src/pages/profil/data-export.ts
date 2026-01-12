import { translate } from '../../translate';

import { exportUserData } from './api';
import { showMessage } from './utils';

export const getDataExportHTML = (): string => {
  return `
    <Card id="data-export-panel" class="tab-panel w-full hidden">
      <div id="data-export-message" class="hidden"></div>
      <h2 class="text-xl font-semibold mb-2">${translate('pages.profil.dataExport.title')}</h2>
      <p class="text-sm text-gray-600 mb-6">${translate('pages.profil.dataExport.description')}</p>
      <Button
        type="button"
        variant="primary"
        id="export-data-btn"
        className="w-full"
        children="${translate('pages.profil.dataExport.exportButton')}"
      />
    </Card>
  `;
};

const downloadJSON = (data: unknown, filename: string): void => {
  const jsonString = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const generateFilename = (): string => {
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  return `gdpr-export-${dateStr}.json`;
};

export const setupDataExport = (container: HTMLElement): void => {
  const exportBtn = container.querySelector('#export-data-btn') as HTMLButtonElement | null;
  if (!exportBtn) return;

  exportBtn.addEventListener('click', async () => {
    const originalText = exportBtn.textContent;
    exportBtn.disabled = true;
    exportBtn.textContent = translate('pages.profil.dataExport.exporting');

    const result = await exportUserData();

    exportBtn.disabled = false;
    if (originalText) {
      exportBtn.textContent = originalText;
    }

    if (!result.success) {
      showMessage(
        container,
        'data-export-message',
        translate('pages.profil.dataExport.exportError').replace(
          '{message}',
          result.error || 'Failed to export data'
        ),
        true
      );
      return;
    }

    if (result.data) {
      downloadJSON(result.data, generateFilename());
      showMessage(
        container,
        'data-export-message',
        translate('pages.profil.dataExport.exportSuccess'),
        false
      );
    }
  });
};
