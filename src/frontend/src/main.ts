import './main.css';

import { AboutPage } from './pages/About';
import { HomePage } from './pages/Home';
import { MiniFormulairePage } from './pages/MiniFormulaire';
import { NotFoundPage } from './pages/NotFound';
import { Router } from './router';

const app = document.querySelector<HTMLDivElement>('#app');

if (!app) {
  throw new Error('App container not found');
}

const router = new Router(app, NotFoundPage);

router
  .addRoute({
    path: '/',
    handler: HomePage,
  })
  .addRoute({
    path: '/about',
    handler: AboutPage,
  })
  .addRoute({
    path: '/formulaire',
    handler: MiniFormulairePage,
  });

router.start();
