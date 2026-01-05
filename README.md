# ft_transcendence

A modern, full-stack web application featuring a classic Pong game with real-time multiplayer capabilities, secure authentication, and internationalization support.

## Stack

### Frontend

- **TypeScript** :: Type-safe development
- **Vite** :: Fast build tool and dev server
- **Tailwind CSS** :: Modern utility-first CSS framework
- **Vanilla TS** :: No framework, pure TypeScript

### Backend

- **Node.js** with **Fastify** :: Fast and low overhead web framework
- **TypeScript** :: End-to-end type safety
- **Prisma** :: Modern ORM for database management
- **SQLite** (better-sqlite3) :: Lightweight, serverless database
- **JWT** :: Secure token-based authentication with access/refresh tokens
- **bcrypt** :: Password hashing
- **GDPR Compliance** :: Data export and account deletion features

### DevOps & Tools

- **pnpm** :: Fast, disk space efficient package manager
- **ESLint** :: Code linting and quality
- **Prettier** :: Code formatting
- **Husky** :: Git hooks for code quality
- **tsx** :: TypeScript execution

## Project Structure

```
ft_transcendence/
├── src/
│   ├── backend/            # Fastify API server
│   │   ├── src/
│   │   ├── prisma/         # Database schema and migrations
│   │   └── README.md
│   ├── frontend/           # Vite + TypeScript SPA
│   │   ├── src/
│   │   │   ├── pages/      # Application pages
│   │   │   ├── components/ # Reusable UI components
│   │   │   ├── translate/  # i18n locales (en, es, fr)
│   │   │   └── utils/      # Utilities and API client
│   │   └── tests/
│   └── shared/             # Shared types and interfaces
│       └── src/
└── package.json            # Monorepo root
```

## Quick Start

### Prerequisites

- **Node.js** >= 20.x (includes npm)
- **pnpm** >= 10.x (install via `npm install -g pnpm` after installing Node.js)

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/shiftwavedev/ft_transcendence.git
   cd ft_transcendence
   ```

2. **Install dependencies**

   ```bash
   pnpm install
   ```

3. **Set up environment variables**

   Copy the example environment file in the backend:

   ```bash
   cp src/backend/env.example src/backend/.env
   ```

   Edit `src/backend/.env` and configure the required secrets:

   ```env
   JWT_SECRET=your-secret-key-here
   COOKIE_SECRET=your-cookie-secret-here
   CORS_ORIGINS=http://localhost:3000
   # ... see .env.example for all required variables
   ```

4. **Start development servers**

   ```bash
   pnpm dev
   ```

   This will start both frontend and backend in parallel:

   - Frontend: http://localhost:3000
   - Backend: http://localhost:8000

## Development

### Available Scripts

```bash
# Development
pnpm dev              # Run both frontend and backend
pnpm dev:frontend     # Run only frontend
pnpm dev:backend      # Run only backend

# Building
pnpm build            # Build all packages
pnpm build:frontend   # Build frontend only
pnpm build:backend    # Build backend only

# Code Quality
pnpm lint             # Lint all files
pnpm lint:fix         # Lint and auto-fix
pnpm format           # Format all files with Prettier
pnpm format:check     # Check formatting
pnpm typecheck        # Type-check all packages

# Testing & Auditing
pnpm check            # Run lint + typecheck + audit
pnpm audit            # Check for vulnerabilities
pnpm audit:fix        # Fix vulnerabilities
```

## Collaborators

This project was developed by:

- **shiftwavedev** :: [@shiftwavedev](https://github.com/shiftwavedev)
- **Yassop9** :: [@Yassop9](https://github.com/Yassop9)
- **Bedelo** :: [@Bedelo](https://github.com/Bedelo)
- **yavpar** :: [@yavpar](https://github.com/yavpar)

## License

This project is licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**.

See [LICENSE](./LICENSE) for the full license text.

For more information, visit [GNU AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.en.html).
