import { renderHTML, Navigation, Footer } from '../components';
import type { RouteParams } from '../router';
import { translate, getLanguage } from '../translate';
import { escapeHtml, buildListHTML } from '../utils/html';

export const PrivacyPolicyPage = (_params: RouteParams): HTMLElement => {
  const navigationLinks = [
    { href: '/', text: translate('nav.home') },
    { href: '/about', text: translate('nav.about') },
  ];

  const currentLang = getLanguage();
  const showDisclaimer = currentLang !== 'fr';
  const disclaimerText = translate('pages.privacy.translationDisclaimer');

  const html = `
    <div class="flex min-h-screen flex-col">
      <Navigation mainLinks='${JSON.stringify(navigationLinks)}' />
      <div class="flex flex-1 flex-col items-center p-8">
        <h1 class="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-gray-700 mb-8 text-center">${escapeHtml(translate('pages.privacy.title'))}</h1>
        ${
          showDisclaimer && disclaimerText.trim() !== ''
            ? `
        <div class="mb-6 w-full max-w-4xl rounded-lg border border-yellow-300 bg-yellow-50 p-4 text-yellow-800">
          <p class="text-sm font-medium">${escapeHtml(disclaimerText)}</p>
        </div>
        `
            : ''
        }
        <div class="w-full max-w-4xl space-y-6">
          <div class="rounded-lg border border-gray-200 bg-white p-6 shadow-md w-full">
            <div class="prose prose-sm max-w-none">
              <p class="text-gray-700">${escapeHtml(translate('pages.privacy.sections.introduction'))}</p>
            </div>
          </div>
          
          <div class="rounded-lg border border-gray-200 bg-white p-6 shadow-md w-full">
            <h2 class="mb-4 text-lg sm:text-xl md:text-2xl font-semibold text-gray-800">${escapeHtml(translate('pages.privacy.sections.dataCollection.title'))}</h2>
            <div class="prose prose-sm max-w-none">
              <p class="text-gray-700">${escapeHtml(translate('pages.privacy.sections.dataCollection.intro'))}</p>
              ${buildListHTML('pages.privacy.sections.dataCollection.items')}
            </div>
          </div>
          
          <div class="rounded-lg border border-gray-200 bg-white p-6 shadow-md w-full">
            <h2 class="mb-4 text-xl font-semibold text-gray-800">${escapeHtml(translate('pages.privacy.sections.dataUsage.title'))}</h2>
            <div class="prose prose-sm max-w-none">
              <p class="text-gray-700">${escapeHtml(translate('pages.privacy.sections.dataUsage.intro'))}</p>
              ${buildListHTML('pages.privacy.sections.dataUsage.items')}
            </div>
          </div>
          
          <div class="rounded-lg border border-gray-200 bg-white p-6 shadow-md w-full">
            <h2 class="mb-4 text-xl font-semibold text-gray-800">${escapeHtml(translate('pages.privacy.sections.userRights.title'))}</h2>
            <div class="prose prose-sm max-w-none">
              <p class="text-gray-700">${escapeHtml(translate('pages.privacy.sections.userRights.intro'))}</p>
              ${buildListHTML('pages.privacy.sections.userRights.items')}
            </div>
          </div>
          
          <div class="rounded-lg border border-gray-200 bg-white p-6 shadow-md w-full">
            <h2 class="mb-4 text-xl font-semibold text-gray-800">${escapeHtml(translate('pages.privacy.sections.dataRetention.title'))}</h2>
            <div class="prose prose-sm max-w-none">
              <p class="text-gray-700">${escapeHtml(translate('pages.privacy.sections.dataRetention.intro'))}</p>
              ${buildListHTML('pages.privacy.sections.dataRetention.items')}
              <p class="text-gray-700 mt-4">${escapeHtml(translate('pages.privacy.sections.dataRetention.outro'))}</p>
            </div>
          </div>
          
          <div class="rounded-lg border border-gray-200 bg-white p-6 shadow-md w-full">
            <h2 class="mb-4 text-xl font-semibold text-gray-800">${escapeHtml(translate('pages.privacy.sections.contact.title'))}</h2>
            <div class="prose prose-sm max-w-none">
              <p class="text-gray-700">${escapeHtml(translate('pages.privacy.sections.contact.intro'))}</p>
              ${buildListHTML('pages.privacy.sections.contact.items')}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  `;

  return renderHTML(html, {
    Navigation: Navigation as (props: Record<string, unknown>) => HTMLElement,
    Footer: Footer as (props: Record<string, unknown>) => HTMLElement,
  });
};
