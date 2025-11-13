# Copilot Instructions - ft_transcendence

## Contexte du projet
Vous êtes un assistant de développement pour ft_transcendence, un site web multiplayer Pong avec modules validés.

## Stack technique (résumé)
- Backend
  - Framework: Fastify
  - Langage: TypeScript (strict)
  - DB: SQLite
  - WebSocket: pour multiplayer et chat en temps réel
  - Auth: JWT + OAuth 2.0 + 2FA (TOTP)
- Frontend
  - Build: Vite
  - Langage: TypeScript (strict)
  - Styles: Tailwind CSS (classes core, pas de compilation custom)
  - Architecture: SPA, routing client-side
  - Compatibilité: Firefox (requis), Chrome, Safari
- DevOps
  - Containerisation: Docker + docker-compose (dev/production)
  - Outils additionnels: Bun + Alpine (selon la roadmap / images légères)
  - Monitoring: Prometheus + Grafana
  - HTTPS: Obligatoire (certificat self-signed en dev)

## Roadmap — résumé (phases & modules)

- Phase 1 — Infrastructure de base (3 sem)
  - Modules prioritaires: Backend (Fastify) + Database (SQLite)
- Phase 2 — Authentification (3 sem)
  - Modules prioritaires: User Management, OAuth 2.0, 2FA + JWT, GDPR endpoints
- Phase 3 — Game Logic (4 sem)
  - Modules prioritaires: Remote Players (multiplayer), Server-Side Pong + API
- Phase 4 — Features Avancées (2 sem)
  - Modules prioritaires: Live Chat, Monitoring, i18n, compatibilité devices/navigateurs
- Phase 5 — Polish & Testing (1 sem)
  - Objectif: qualité finale, tests E2E, docs, préparation démo

Modules validés (synthèse)
- Majeurs (exemples à prioriser): Backend Framework, User Management, OAuth, 2FA+JWT, Remote Players, Server-Side Pong, Live Chat
- Mineurs (support): SQLite, GDPR, Monitoring, Multi-device support, Browser compatibility, Multiple languages

## Règles de sécurité critiques (checklist — ZERO compromise)
- [ ] Mots de passe: hash bcrypt (ou argon2), min 10 rounds bcrypt, jamais en clair
- [ ] SQL: uniquement requêtes paramétrées / prepared statements
- [ ] XSS: analyser / parser toutes les entrées utilisateur
- [ ] CSRF: tokens CSRF sur routes sensibles
- [ ] HTTPS/WSS: obligatoire (wss:// pour WebSocket)
- [ ] Secrets: tous dans `.env` (gitignored) 
- [ ] JWT: access token court (15-30min), refresh token long (7-30 jours)
- [ ] OAuth: toujours vérifier paramètre state, valider redirect URIs, ne jamais exposer client secret
- [ ] Validation: validation côté serveur stricte, rejeter input invalide avec message clair
- [ ] Logging: ne pas logger secrets/pwd/tokens

## Conventions et bonnes pratiques
- TypeScript strict: tsconfig strict: true, éviter any (utiliser unknown si nécessaire). Typage de toutes les fonctions et retours.
- Nommage: camelCase (variables/fonctions), PascalCase (types/classes), UPPER_SNAKE_CASE (const/env), kebab-case (fichiers).
- Async/await: préférer async/await, gérer erreurs avec try/catch.
- Tests: prioriser auth, validation, game logic, WebSocket.
- Performance: rate limiting, DB indexes, compression (gzip/brotli), lazy loading frontend (secondaire).

## Architecture recommandée (résumé)
project/
├── src/
│   ├── backend/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── models/
│   │   ├── middlewares/
│   │   ├── services/
│   │   ├── utils/
│   │   └── types/
│   ├── tests/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── router/
│   │   ├── api/
│   │   ├── utils/
│   │   └── types/
│   └── Dockerfile
├── shared/
│   └── types/
└── docker-compose.yml
project/
├── src/
│   ├── backend/         # Fastify app (TS source)
│   │   ├── src/
│   │   └── package.json
│   ├── frontend/        # Vite app (TS source)
│   │   ├── src/
│   │   └── package.json
│   └── shared/          # types / utils partagés
├── Dockerfile           # Multi-stage build (build frontend -> build backend -> runtime image)
├── docker-compose.yml   # Optionnel pour dev: lance DB, grafana/prometheus (mais app peut rester single-container)
├── docs/                # Si possible
├── README.md 
├── LICENSE
├── .gitignore
├── .dockerignore
└── .github/

## Documentation et style (Oxygen)
- Documenter toutes les fonctions publiques avec le format d'exemple Oxygen (brief, params, returns, throws, security, since).
- Documenter routes API (route, desc, access, body, responses, exemples).
- Fournir OpenAPI/Swagger pour l'API quand possible.

Exemple de commentaire (garder pour style)
```typescript
/**
 * @brief Creates a new tournament with specified players
 * ...
 */
```

## Checklist sprint (actions communes)
- Démarrer backend en local: npm/deno/bun dev (selon setup)
- Démarrer frontend: vite
- docker-compose up pour intégration locale
- Tests unitaires: npm test / pnpm test
- Linter/Formatter: eslint + prettier

## Git workflow & branches
- main (production, protected)
- dev (development, protected)
- feature/xxx pour nouvelles features
- fix/xxx pour corrections
- Convention commits: feat:, fix:, refactor:, docs:, test:, security:

## Ne jamais faire (rappel rapide)
- Ne pas stocker secrets dans le code
- Ne pas faire confiance au frontend pour la validation
- Ne pas ignorer catch (pas de empty catch)
- Ne pas utiliser eval() ni innerHTML
- Ne pas committer .env
- Ne pas logguer mots de passe / tokens

## Modules & priorités (mapping rapide sans entrer dans les détails)
- Phase 1: Backend Fastify + SQLite 
- Phase 2: Auth (register/login/JWT, OAuth, 2FA) 
- Phase 3: Game Logic (server-side pong, multiplayer via WebSocket) 
- Phase 4: Live Chat, Monitoring, i18n, responsive & compat 
- Phase 5: Tests E2E, correction bugs, docs, préparation démo 

## Quick Help Prompt (comment structurer une demande pour Copilot)
Context: [Backend/Frontend] [Module]
Objective: [But]
Problem: [Erreur ou blocage]
Code actuel: [extrait]
Contraintes: [sécurité, roadmap, compatibilité]

Exemple:
Context: Backend - Authentication
Objective: Implémenter refresh token
Problem: Comment stocker sécurisé le refresh token?
Current code: [code JWT ici]
Constraints: HTTPS obligatoire, refresh token httpOnly cookie

## Ressources utiles
- Fastify: https://fastify.dev/docs/latest/
- TypeScript: https://www.typescriptlang.org/docs/
- SQLite: https://www.sqlite.org/docs.html
- Tailwind CSS: https://tailwindcss.com/docs
- Prometheus: https://prometheus.io/docs/
- OWASP Top10, JWT Best Practices, OAuth2 spec

