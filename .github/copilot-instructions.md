# Copilot Instructions - ft_transcendence

## Contexte du projet
Assistant de développement pour ft_transcendence, un site web multiplayer (en cours de développement).

**Architecture:** Monorepo pnpm avec packages partagés et catalog pour les versions

**Package Manager:** pnpm 10.28.0+ (OBLIGATOIRE - ne jamais utiliser npm ou yarn)

## État actuel de l'implémentation

### Implémenté (Phase 1-2)
- **Backend**
  - Framework: Fastify 5 avec TypeScript strict
  - ORM: Prisma Client
  - Database: SQLite
  - Auth: JWT (access 15min + refresh 7j) avec session management
  - Password hashing: bcrypt (12 rounds configurable)
  - CORS configuré
  - CSRF protection
- **Routes API**
  - POST /api/auth/register
  - POST /api/auth/login  
  - POST /api/auth/logout
  - GET /api/auth/sessions (liste des sessions actives)
  - DELETE /api/auth/sessions/:jti (révocation session)
  - DELETE /api/auth/sessions/revoke-others
  - GET /api/profile (lecture profil)
  - PUT /api/profile/edit (modification profil)
  - PUT /api/profile/change-password
  - DELETE /api/profile/delete-account
  - GET /api/gdpr/export (export données RGPD)
  - GET /api/csrf/token
- **Frontend**
  - React 19 + React Router v7
  - Build: Vite 5
  - Styles: Tailwind CSS 4 (via @tailwindcss/vite)
  - State: TanStack Query v5
  - i18n: système multi-langue (en, fr, es)
  - Pages: Home, Login, Register, Profile, About, Privacy Policy
  - Auth Context + Protected Routes
- **Shared Types**
  - Package dédié avec schémas Zod partagés entre frontend et backend
  - Types générés automatiquement avec inférence TypeScript
- **Tests**
  - Vitest configuré avec coverage (V8)
  - Tests unitaires pour auth, profile, GDPR
- **Qualité de code**
  - ESLint 9 (flat config)
  - Prettier
  - TypeScript strict mode
  - Husky + lint-staged
  - Commitlint (conventional commits)

### Modules choisis (21 points planifiés)

**Phase 1 - Infrastructure (4pts - COMPLÉTÉ):**
- Use framework (frontend + backend) - Major (2pts)
- Use ORM (Prisma) - Minor (1pt)
- Support multiple languages (en/fr/es) - Minor (1pt)

**Phase 2 - User & Compliance (3pts - EN COURS):**
- Standard user management - Major (2pts) - Avatar upload manquant
- GDPR compliance - Minor (1pt) - Anonymization manquante

**Phase 3 - Social & API (4pts - À FAIRE):**
- User interactions (chat, friends, profiles) - Major (2pts)

**Phase 4 - Game Base (4pts - À FAIRE):**
- Web-based game - Major (2pts)
- Real-time features (WebSocket) - Major (2pts)

**Phase 5 - Advanced Game (6pts - À FAIRE):**
- Remote players - Major (2pts)
- Multiplayer (3+ players) - Major (2pts)
- Game statistics & match history - Minor (1pt)
- User activity analytics dashboard - Minor (1pt)

### Non implémenté dans les modules actuels
- HTTPS/TLS (TODO production)

## Stack technique détaillée

### Backend (`apps/backend/`)
```
Fastify 5.6.2
├── @fastify/cors 11.1.0
├── @fastify/cookie 11.0.2
├── @fastify/jwt 10.0.0
├── @prisma/client 7.1.0
├── better-sqlite3 12.4.5
├── bcrypt 6.0.0
├── zod 4.3.5
└── fastify-type-provider-zod 6.1.0
```

**Prisma Schema:**
- Table `Users` (id, firstname, lastname, username, password, email)
- Table `RefreshSessions` (session management multi-device)

**Architecture backend:**
- `src/main.ts`: point d'entrée, configuration Fastify
- `src/routes/`: routes modulaires (auth, profile, gdpr, csrf, hello)
- `src/utils/`: helpers (crypto, cookies, env, errors, time, headers)
- `tests/`: tests Vitest avec fixtures

### Frontend (`apps/frontend/`)
```
React 19.2.3
├── react-router-dom 7.12.0
├── @tanstack/react-query 5.90.17
├── tailwindcss 4.1.17
└── zod 4.3.5
```

**Structure:**
- `src/pages/`: composants de pages
- `src/components/`: UI components (auth, layout, ui, dev)
- `src/contexts/`: AuthContext, LanguageContext
- `src/hooks/`: useAuth, useTranslation, queries/
- `src/lib/`: api client, validation, error handling
- `src/translate/locales/`: traductions (en, fr, es)

### Shared (`packages/shared-types/`)
Schémas Zod réutilisables:
- `schemas/auth.ts`: loginSchema, registerSchema
- `schemas/profile.ts`: profileSchema, editProfileSchema, changePasswordSchema
- `schemas/errors.ts`: errorSchema
- `schemas/responses.ts`: types de réponses API

## Règles de sécurité (CRITIQUES)
- [x] Mots de passe: bcrypt hash (12 rounds min), JAMAIS en clair
- [x] SQL: Prisma ORM (requêtes paramétrées automatiques)
- [x] XSS: validation Zod stricte côté serveur + client
- [x] CSRF: tokens CSRF implémentés
- [ ] HTTPS: non configuré (TODO pour production)
- [x] Secrets: `.env` (gitignored), variables d'environnement
- [x] JWT: access 15min, refresh 7j, sessions révocables
- [x] Validation: Zod côté serveur (authoritative), rejection avec messages clairs
- [x] Logging: Fastify logger, pas de secrets loggés

## Conventions de code

### TypeScript
- **Mode strict activé** (`strict: true`)
- **Pas de `any`**: utiliser `unknown` si type inconnu
- Typage explicite des fonctions et retours
- Utiliser les types partagés de `@ft-transcendence/shared-types`

### Nommage
- Variables/fonctions: `camelCase`
- Types/Interfaces/Classes: `PascalCase`
- Constantes/Env: `UPPER_SNAKE_CASE`
- Fichiers: `kebab-case.ts` ou `PascalCase.tsx` (React)

### Async/Await
- Toujours préférer `async/await` à `.then()`
- Gérer les erreurs avec `try/catch`
- Ne JAMAIS avoir de `catch` vide

### Validation
- **Toujours valider côté serveur** (Zod schemas)
- Validation client = UX only (pas de sécurité)
- Réutiliser les schémas partagés quand possible

### Tests
- Framework: Vitest
- Priorités: auth, validation, GDPR, profile
- Coverage: viser 80%+
- Tests à ajouter: game logic (quand implémenté), WebSocket (quand implémenté)

### Performance (secondaire pour l'instant)
- Rate limiting (TODO)
- DB indexes Prisma (TODO selon besoins)
- Compression gzip/brotli (TODO production)
- Lazy loading frontend (déjà partiellement fait avec React Router)

## Architecture actuelle (monorepo pnpm)
```
ft_transcendence/
├── apps/
│   ├── backend/              # Fastify app
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── routes/       # auth, profile, gdpr, csrf
│   │   │   └── utils/        # helpers
│   │   ├── tests/
│   │   ├── prisma/
│   │   │   └── schema.prisma
│   │   ├── package.json
│   │   └── vitest.config.ts
│   └── frontend/             # React + Vite
│       ├── src/
│       │   ├── main.tsx
│       │   ├── router.tsx
│       │   ├── pages/
│       │   ├── components/
│       │   ├── contexts/
│       │   ├── hooks/
│       │   ├── lib/
│       │   └── translate/
│       ├── package.json
│       └── vite.config.ts
├── packages/
│   ├── shared-types/         # Schémas Zod + types
│   │   └── src/
│   │       ├── schemas/
│   │       └── types/
│   └── config/               # ESLint + tsconfig partagés
│       ├── eslint/
│       └── typescript/
├── docs/                     # Documentation projet
├── scripts/                  # Utilitaires
├── package.json              # Root workspace
├── pnpm-workspace.yaml
├── eslint.config.js
├── commitlint.config.js
└── .github/
    └── copilot-instructions.md
```

**Note:** Pas de Docker pour l'instant, déploiement en dev uniquement.

## Prochaines étapes prioritaires (Phase 3)

### Deadline: 22 janvier (7 jours)

**1. User Interactions Module (Major - 2pts)**
- Système d'amis: add/remove friends, liste d'amis, statut en ligne
- Système de chat basique: send/receive messages entre users
- Système de profil: vue publique des profils utilisateurs
- **Prérequis:** WebSocket pour statut online/offline en temps réel

**2. Public API Module (Major - 2pts)**
- Génération et gestion de clés API sécurisées
- Rate limiting par clé API
- Documentation OpenAPI/Swagger
- 5+ endpoints publics (GET, POST, PUT, DELETE)
- Authentification par API key

**Note:** Le WebSocket est bloquant pour plusieurs features (chat, online status, game). Il doit être prioritaire dans Phase 4.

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

## Gestion des dépendances (IMPORTANT)

### Architecture pnpm catalog

Ce projet utilise le système de **catalog pnpm** pour gérer les versions des dépendances partagées.

**Fichier central:** `pnpm-workspace.yaml` contient le catalog avec toutes les versions communes

### Conventions strictes

#### Utiliser `catalog:` pour:
- Dépendances npm externes partagées entre 2+ packages
- Exemples: `typescript`, `zod`, `vite`, `vitest`, `@types/node`, etc.

```json
{
  "dependencies": {
    "zod": "catalog:",
    "typescript": "catalog:"
  }
}
```

#### Utiliser `workspace:*` pour:
- Packages internes du monorepo UNIQUEMENT
- Exemples: `@ft-transcendence/shared-types`, `@ft-transcendence/tsconfig`

```json
{
  "dependencies": {
    "@ft-transcendence/shared-types": "workspace:*"
  }
}
```

#### Utiliser versions explicites pour:
- Dépendances spécifiques à un seul package
- Exemples: `fastify`, `react`, `prisma`

```json
{
  "dependencies": {
    "fastify": "5.6.2"
  }
}
```

### Ajouter une dépendance

**Dépendance commune (2+ packages):**
```bash
# 1. Éditer pnpm-workspace.yaml
catalog:
  ma-nouvelle-lib: 1.2.3

# 2. Dans le package.json concerné
{
  "dependencies": {
    "ma-nouvelle-lib": "catalog:"
  }
}

# 3. Installer
pnpm install
```

**Dépendance spécifique à un package:**
```bash
# Aller dans le dossier du package
cd apps/backend  # ou apps/frontend

# Ajouter la dépendance
pnpm add ma-lib@1.0.0

# Ou ajouter en dev
pnpm add -D ma-dev-lib@2.0.0
```

**Dépendance au niveau root (outils dev globaux):**
```bash
# À la racine du projet
pnpm add -Dw prettier-plugin-xyz
```

### Mettre à jour une dépendance

**Dépendance du catalog:**
```bash
# 1. Éditer pnpm-workspace.yaml
catalog:
  typescript: 5.10.0  # était 5.9.3

# 2. Installer (appliqué partout automatiquement)
pnpm install
```

**Dépendance spécifique:**
```bash
cd apps/backend
pnpm update fastify@latest
```

### ❌ À NE JAMAIS FAIRE
- ❌ Utiliser `npm install` ou `yarn` (utiliser UNIQUEMENT pnpm)
- ❌ Utiliser `workspace:*` pour des packages npm externes
- ❌ Dupliquer une version dans plusieurs package.json (utiliser le catalog)
- ❌ Ajouter des dépendances de build/runtime dans le root package.json
- ❌ Utiliser des versions floues (`^`, `~`, `latest`) - toujours fixer les versions

## Commandes de développement

### Démarrer le projet
```bash
# Root - démarrer backend + frontend en parallèle
pnpm dev

# Ou séparément:
pnpm dev:backend    # Port 8000
pnpm dev:frontend   # Port 3000
```

### Tests et qualité
```bash
pnpm test              # Tous les tests
pnpm test:coverage     # Coverage (backend)
pnpm lint              # Linter
pnpm lint:fix          # Fix auto
pnpm format            # Prettier
pnpm typecheck         # TypeScript check
pnpm check             # Lint + typecheck + audit
```

### Gestion des dépendances
```bash
pnpm install           # Installer toutes les dépendances
pnpm outdated          # Lister les dépendances obsolètes
pnpm audit             # Audit de sécurité
pnpm list --depth 0    # Lister les dépendances installées
```

### Base de données (Prisma)
```bash
cd apps/backend
npx prisma generate    # Générer client
npx prisma migrate dev # Créer migration
npx prisma studio      # GUI DB
```

## Git workflow & branches
- `main`: production (protected)
- `dev`: development (protected)
- `feature/xxx`: nouvelles features
- `fix/xxx`: corrections
- **Commits:** conventional commits (feat:, fix:, refactor:, docs:, test:, security:)
- **Tous les membres doivent commit** (requis pour évaluation)

## Ne jamais faire
- Stocker secrets dans le code (utiliser .env)
- Faire confiance au frontend pour validation (toujours valider serveur)
- Catch vides (toujours gérer les erreurs)
- Utiliser `eval()` ou `innerHTML` (XSS)
- Committer .env (ajouter à .gitignore)
- Logguer mots de passe/tokens
- Utiliser `any` en TypeScript (préférer `unknown`)
- **Utiliser npm ou yarn** (utiliser UNIQUEMENT pnpm)
- **Utiliser `workspace:*` pour packages npm externes** (utiliser `catalog:`)
- **Dupliquer versions entre package.json** (utiliser catalog dans pnpm-workspace.yaml)

## Points d'attention évaluation
1. **Tous les membres doivent pouvoir expliquer:**
   - Architecture générale du projet
   - Leur contribution personnelle
   - Les choix techniques
   - Le code des modules implémentés
2. **Git history:** commits de tous les membres requis
3. **Modules:** seuls les modules **entièrement fonctionnels** comptent (0 point si incomplet)
4. **Privacy Policy & Terms of Service:** pages obligatoires avec contenu pertinent
5. **Multi-user:** support simultané de plusieurs utilisateurs (pas de conflits)

## Ressources techniques
- [Fastify](https://fastify.dev/docs/latest/) - Backend framework
- [Prisma](https://www.prisma.io/docs/) - ORM
- [React Router v7](https://reactrouter.com/en/main) - Frontend routing
- [TanStack Query](https://tanstack.com/query/latest) - Server state
- [Zod](https://zod.dev/) - Validation schemas
- [Tailwind CSS](https://tailwindcss.com/docs) - Styling
- [Vitest](https://vitest.dev/) - Testing
- [OWASP Top 10](https://owasp.org/www-project-top-ten/) - Sécurité
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725) - Auth

