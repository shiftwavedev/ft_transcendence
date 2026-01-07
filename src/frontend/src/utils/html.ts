import { translate } from '../translate';

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function buildListHTML(itemsKey: string): string {
  try {
    const itemsText = translate(itemsKey);
    if (itemsText && itemsText !== itemsKey && itemsText.trim() !== '') {
      const items = JSON.parse(itemsText) as string[];
      if (Array.isArray(items) && items.length > 0) {
        const listItems = items
          .filter((item) => item && typeof item === 'string')
          .map((item) => `<li class="text-gray-700">${escapeHtml(item)}</li>`)
          .join('');
        return `<ul class="list-disc list-inside space-y-1 mt-2 text-gray-700">${listItems}</ul>`;
      }
    }
  } catch (error) {
    console.error(`Error building list for key ${itemsKey}:`, error);
  }
  return '';
}
