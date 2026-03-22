import { useEffect } from 'react';

/**
 * Sets the document title for the current page.
 * Appends "— ft_transcendence" as a suffix so every page is identifiable in browser tabs and by screen readers.
 *
 * @param title - Page-specific title (e.g. "Login"). Pass an empty string to use the app name only.
 */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} :: ft_transcendence` : 'ft_transcendence';
    return () => {
      document.title = 'ft_transcendence';
    };
  }, [title]);
}
