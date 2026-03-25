# ft_transcendence-v2

![License](https://img.shields.io/badge/license-AGPL-blue.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)
![Fastify](https://img.shields.io/badge/Fastify-000000?style=flat&logo=fastify&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=flat&logo=prisma&logoColor=white)

## Overview

**ft_transcendence** is a web-based multiplayer Tic-Tac-Toe game. This repository houses the complete source code, organized as a monorepo for efficient development.

## Tech Stack

**Frontend** (`apps/frontend`)

- **Framework**: React + Vite
- **Styling**: Tailwind CSS + Modern Design System
- **State Management**: TanStack Query
- **Routing**: React Router
- **Validation**: Zod

**Backend** (`apps/backend`)

- **Server**: Fastify
- **Database**: SQLite + Prisma ORM
- **Validation**: Zod + Fastify Type Provider
- **Testing**: Vitest

**DevOps & Tooling**

- **Monorepo**: pnpm workspaces
- **Code Quality**: ESLint, Prettier, Husky, Commitlint

## Getting Started

### Prerequisites

- Node.js (v20+)
- pnpm (v10+)

### Dev Container (Recommended)

This project includes a Dev Container configuration to ensure a consistent development environment.

1. Install [Docker](https://www.docker.com/) and [VS Code](https://code.visualstudio.com/).
2. Open the project in VS Code.
3. Click **"Reopen in Container"** when prompted (or use the command palette).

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

3. **Environment Setup**

   <details>
   <summary><strong>Backend Configuration</strong></summary>

   Copy the example environment file:

   ```bash
   cp apps/backend/.env.example apps/backend/.env
   ```

   Key variables to configure in `apps/backend/.env`:
   - `JWT_SECRET`, `COOKIE_SECRET`: Change these to strict random strings for security.
   - `CORS_ORIGINS`: Add your frontend URL (default: `http://localhost:3000`).
   - `PORT`: API server port (default: `8000`).
   </details>

   <details>
   <summary><strong>Frontend Configuration</strong></summary>

   Copy the example environment file:

   ```bash
   cp apps/frontend/.env.example apps/frontend/.env
   ```

   Key variables in `apps/frontend/.env`:
   - `VITE_API_BASE`: URL of your backend API (default: `http://localhost:8000`).
   </details>

### Running the Application

**Development Mode**

```bash
pnpm dev
```

** Specific Services**

```bash
pnpm dev:frontend # Run only frontend
pnpm dev:backend  # Run only backend
```

## Project Structure

```
ft_transcendence/
├── apps/
│   ├── backend/    # Fastify API Server
│   └── frontend/   # React SPA
├── packages/       # Shared libraries (types, config)
└── ...
```

## Dependencies Management

This project uses **pnpm workspaces** with a **catalog system** to manage dependencies across the monorepo.

**Working:**

- **Catalog (`pnpm-workspace.yaml`)**: Defines versions for shared dependencies (typescript, zod, vite, etc.)
- **`catalog:`**: Use in package.json for shared npm packages
- **`workspace:*`**: Use only for internal monorepo packages (@ft-transcendence/\*)
- **Explicit versions**: Use for package-specific dependencies

## Team

| Collaborateurs                                   | Roles           |
| ------------------------------------------------ | --------------- |
| [@shiftwavedev](https://github.com/shiftwavedev) | Technical lead  |
| [@Yassop9](https://github.com/Yassop9)           | Product owner   |
| [@Bedelo](https://github.com/Bedelo)             | Product manager |
| [@yavpar](https://github.com/yavpar)             | Developer       |
| [@elz42](https://github.com/elz42)               | Developer       |

## License

This project is licensed under the AGPL-3.0 License see the [LICENSE](LICENSE) file for details.
