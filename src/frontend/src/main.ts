import './main.css';

import { AboutPage } from './pages/About';
import { ConnectPage } from './pages/Connect';
import { HomePage } from './pages/Home';
import { NotFoundPage } from './pages/NotFound';
import { ProfilPage } from './pages/Profil';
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
    path: '/connect',
    handler: ConnectPage,
  })
  .addRoute({
    path: '/profil',
    handler: ProfilPage,
  });

router.start();
