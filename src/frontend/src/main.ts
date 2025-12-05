import './main.css';

import { AboutPage } from './pages/About';
import { HomePage } from './pages/Home';
import { LoginPage } from './pages/Login';
import { MiniFormulairePage } from './pages/MiniFormulaire';
import { NotFoundPage } from './pages/NotFound';
import { RegisterPage } from './pages/Register';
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
  })
  .addRoute({
    path: '/register',
    handler: RegisterPage,
  })
  .addRoute({
    path: '/login',
    handler: LoginPage,
  });

router.start();
