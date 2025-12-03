import { getLanguage, setLanguage, type Language } from '../../translate';
import { createElement, type ComponentProps } from '../utils';

export interface LanguageSwitcherProps extends ComponentProps {
  className?: string;
}

export function LanguageSwitcher({ className = '', ...props }: LanguageSwitcherProps): HTMLElement {
  const currentLang = getLanguage();
  const languages: { code: Language; label: string }[] = [
    { code: 'en', label: 'EN' },
    { code: 'fr', label: 'FR' },
    { code: 'es', label: 'ES' },
  ];

  const currentLanguage = languages.find((lang) => lang.code === currentLang) ?? languages[0]!;

  const container = createElement('div', {
    className: `relative ${className}`.trim(),
    ...props,
  });

  // Main button
  const button = createElement('button', {
    type: 'button',
    className:
      'flex items-center gap-2 px-3 py-2 rounded-md bg-white border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors shadow-sm',
    onClick: (e: Event) => {
      e.stopPropagation();
      const dropdown = container.querySelector('.language-dropdown');
      if (dropdown) {
        const isHidden = dropdown.classList.contains('hidden');
        if (isHidden) {
          dropdown.classList.remove('hidden');
        } else {
          dropdown.classList.add('hidden');
        }
      }
    },
  });

  const labelSpan = createElement('span', {});
  labelSpan.appendChild(document.createTextNode(currentLanguage.label));
  button.appendChild(labelSpan);

  const chevron = createElement('span', {
    className: 'text-gray-500',
  });
  chevron.appendChild(document.createTextNode('▼'));
  button.appendChild(chevron);

  container.appendChild(button);

  // Dropdown menu
  const dropdown = createElement('div', {
    className:
      'language-dropdown absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-md shadow-lg z-50 hidden',
  });

  languages.forEach((lang) => {
    const menuItem = createElement('button', {
      type: 'button',
      className: `w-full flex items-center gap-3 px-4 py-2 text-sm text-left transition-colors ${
        currentLang === lang.code
          ? 'bg-blue-50 text-blue-700 font-medium'
          : 'text-gray-700 hover:bg-gray-50'
      } ${lang === languages[0] ? 'rounded-t-md' : ''} ${lang === languages[languages.length - 1] ? 'rounded-b-md' : ''}`,
      onClick: () => {
        if (currentLang !== lang.code) {
          setLanguage(lang.code);
          window.location.reload();
        }
        dropdown.classList.add('hidden');
      },
    });

    const label = createElement('span', {});
    label.appendChild(document.createTextNode(lang.label));
    menuItem.appendChild(label);

    if (currentLang === lang.code) {
      const checkmark = createElement('span', {
        className: 'ml-auto text-blue-600',
      });
      checkmark.appendChild(document.createTextNode('✓'));
      menuItem.appendChild(checkmark);
    }

    dropdown.appendChild(menuItem);
  });

  container.appendChild(dropdown);

  // Close dropdown when clicking outside
  const handleClickOutside = (event: MouseEvent) => {
    const target = event.target as HTMLElement;
    if (!container.contains(target)) {
      dropdown.classList.add('hidden');
    }
  };

  document.addEventListener('click', handleClickOutside);

  return container;
}
