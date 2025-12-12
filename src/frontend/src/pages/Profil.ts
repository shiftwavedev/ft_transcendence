import { renderHTML, Navigation } from '../components';
import type { RouteParams } from '../router';
import { translate } from '../translate';

export const ProfilPage = (_params: RouteParams): HTMLElement => {
  const navigationLinks = [
    { href: '/', text: translate('nav.home') },
    { href: '/about', text: translate('nav.about') },
  ];

  const url = 'http://localhost:8000/api/profile';
  let data;

  const html = `
    <div class="flex min-h-screen flex-col">
      <Navigation mainLinks='${JSON.stringify(navigationLinks)}' />
      <div>
  		<div> USER: ${data} </div>
	  </div>
    </div>
  `;

  const checkAuthToken = async () => {
    await fetch(url, {
      method: 'GET',
      credentials: 'include',
    })
      .then((response) => {
        console.log(response);
      })
      .catch((err) => {
        console.error(`Session expired, ${err}`);
        setTimeout(() => {
          window.history.pushState({}, '', '/404');
          window.dispatchEvent(new PopStateEvent('popstate'));
        }, 1000);
      });
  };

  return renderHTML(html, {
    Navigation: Navigation as (props: Record<string, unknown>) => HTMLElement,
  });
};
