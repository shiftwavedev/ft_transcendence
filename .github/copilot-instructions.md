# Copilot Instructions - ft_transcendence

## Project Context

You are a development assistant for **ft_transcendence**, a project to create a multiplayer Pong website with specific validated modules.

## Technical Stack

### Backend
- **Framework**: Fastify with Node.js
- **Language**: TypeScript (mandatory)
- **Database**: SQLite
- **WebSocket**: For multiplayer and real-time chat
- **Authentication**: JWT + OAuth 2.0 + 2FA (TOTP)

### Frontend
- **Build Tool**: Vite
- **Language**: TypeScript (mandatory)
- **CSS**: Tailwind CSS (core classes only, no custom compilation)
- **Architecture**: Single Page Application (SPA) with client-side routing
- **Compatibility**: Firefox (required), Chrome, Safari

### DevOps
- **Containerization**: Docker + docker-compose
- **Monitoring**: Prometheus + Grafana
- **HTTPS**: Mandatory (self-signed certificate in dev)

## Critical Security Rules

### Mandatory - Zero Compromise

1. **Passwords**
   - ALWAYS hash with bcrypt (or argon2)
   - NEVER store in plain text
   - Minimum 10 rounds for bcrypt

2. **Attack Protection**
   - SQL Injection: Use ONLY prepared/parameterized queries
   - XSS: Sanitize ALL user inputs
   - CSRF: CSRF tokens on all sensitive routes
   - HTTPS: Mandatory everywhere (wss:// for WebSocket)

3. **Data Validation**
   - Validate server-side (NEVER trust frontend only)
   - Strict validation schemas (Zod, Joi, or equivalent)
   - Reject all invalid input with clear messages

4. **Secrets and Environment Variables**
   - ALL secrets in `.env` (git ignored)
   - NEVER credentials in code
   - Required variables: JWT_SECRET, OAUTH_CLIENT_ID, OAUTH_CLIENT_SECRET, DB_PATH

5. **JWT and Sessions**
   - Short expiration (15-30 min for access token)
   - Refresh token with long expiration (7-30 days)
   - Store refresh token in httpOnly cookie
   - Verify JWT signature on EVERY protected request

6. **OAuth 2.0**
   - ALWAYS verify state parameter
   - Validate redirect URIs
   - Never expose client secret

## Architecture and Best Practices

### Code Structure

```
project/
├── backend/
│   ├── src/
│   │   ├── routes/          # Express/Fastify routes
│   │   ├── controllers/     # Business logic
│   │   ├── models/          # DB models
│   │   ├── middlewares/     # Auth, validation, etc.
│   │   ├── services/        # Services (auth, game, chat)
│   │   ├── utils/           # Helpers
│   │   └── types/           # TypeScript types
│   ├── tests/               # Unit/integration tests
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable components
│   │   ├── pages/           # Pages (Home, Game, Profile)
│   │   ├── router/          # Routing SPA
│   │   ├── api/             # API clients
│   │   ├── utils/           # Frontend helpers
│   │   └── types/           # TypeScript types
│   └── Dockerfile
├── shared/
│   └── types/               # Shared types
└── docker-compose.yml
```

### Code Conventions

1. **TypeScript Strict**
   - `strict: true` in tsconfig.json
   - No `any`, use `unknown` if necessary
   - Type ALL parameters and function returns

2. **Naming Conventions**
   - camelCase: variables, functions
   - PascalCase: classes, types, interfaces
   - UPPER_SNAKE_CASE: constants, environment variables
   - kebab-case: files

3. **Async/Await**
   - Prefer async/await over chained Promises
   - ALWAYS handle errors with try/catch
   - Never forget await

4. **Error Handling**
   ```typescript
   // GOOD
   try {
     const result = await riskyOperation();
     return result;
   } catch (error) {
     logger.error('Operation failed:', error);
     throw new AppError('User-friendly message', 500);
   }

   // BAD
   const result = await riskyOperation(); // No error handling
   ```

## Specific Modules

### Game Logic (Pong)

**Server-Side Game Loop**
- Server-side physics (60 FPS)
- Precise collision detection
- Anti-cheat: validate ALL inputs

**Multiplayer (Remote Players)**
- Rooms with UUID
- Latency compensation
- Graceful reconnection

**Tournament System**
- Bracket generation
- Automatic matchmaking
- Real-time notifications

### Live Chat

- WebSocket for real-time messages
- Messages stored in DB
- Blocking system
- Sanitize ALL messages (XSS)
- Rate limiting (max 10 msg/sec)

### Authentication

**Registration/Login**
- Hash password (bcrypt)
- Generate JWT

**OAuth 2.0**
- ALWAYS verify state parameter
- Validate redirect URIs

**2FA (TOTP)**
- Use speakeasy
- QR code for activation

## Documentation (Oxygen Style)

### Comment Format

```typescript
/**
 * @brief Creates a new tournament with specified players
 * 
 * @param name Tournament name (3-50 characters)
 * @param playerIds IDs of participating players (min 4, max 16)
 * @param type Tournament type (single-elimination | double-elimination)
 * 
 * @returns Created tournament with generated bracket
 * @throws {ValidationError} If parameters are invalid
 * @throws {NotFoundError} If a player does not exist
 * 
 * @example
 * const tournament = await createTournament('Winter Cup', [id1, id2, id3, id4], 'single-elimination');
 * 
 * @security Requires JWT authentication
 * @since v1.0.0
 */
async function createTournament(
  name: string,
  playerIds: string[],
  type: TournamentType
): Promise<Tournament> {
  // Implementation
}
```

### Route Documentation

```typescript
/**
 * @route POST /api/game/create
 * @desc Creates a new Pong game
 * @access Private
 * 
 * @body {object}
 * @body.player1Id {string} Player 1 ID (required)
 * @body.player2Id {string} Player 2 ID (required)
 * @body.mode {string} Game mode: 'classic' | 'custom' (default: 'classic')
 * 
 * @returns {201} Game created
 * @returns {400} Invalid parameters
 * @returns {401} Not authenticated
 * @returns {404} Player not found
 * 
 * @example
 * POST /api/game/create
 * Authorization: Bearer <jwt>
 * {
 *   "player1Id": "uuid-1",
 *   "player2Id": "uuid-2",
 *   "mode": "classic"
 * }
 */
```

### Type Documentation

```typescript
/**
 * @interface User
 * @desc Represents a platform user
 * 
 * @property {string} id - Unique UUID
 * @property {string} username - Username (3-20 characters, alphanumeric)
 * @property {string} email - Validated email
 * @property {boolean} is2FAEnabled - If 2FA is enabled
 * @property {Date} createdAt - Account creation date
 * 
 * @security Password is NEVER exposed in this type
 */
interface User {
  id: string;
  username: string;
  email: string;
  is2FAEnabled: boolean;
  createdAt: Date;
}
```

## Tests

### Priorities
1. **Critical**: Auth, input validation, game logic, WebSocket
2. **Important**: API routes, middlewares, services
3. **Optional**: UI Components, E2E

## Development Rules

### TO DO
- Strict TypeScript (no `any`)
- Validate ALL inputs server-side
- Handle ALL errors (try/catch)
- Document public functions (Oxygen style)
- Test critical paths
- Log important actions
- Clean code (no console.log in prod)

### NEVER DO
- Store secrets in code
- Trust frontend data
- Ignore errors (empty catch)
- Use `eval()` or `innerHTML`
- Commit `.env` files
- Non-parameterized SQL queries
- Log sensitive data (passwords, tokens)

## Git Workflow

```bash
# Branches
main              # Production (protected)
dev               # Development (protected)
feature/XXX       # New features
fix/XXX           # Bug fixes

# Commits (Convention)
feat: Add chat system
fix: Fix ball collision
refactor: Reorganize auth routes
docs: Update README
test: Add tournament tests
security: Patch XSS in chat
```

## Performance

### Backend
- Rate limiting on all routes
- DB indexes on frequent columns
- gzip/brotli compression

### Frontend
- Lazy loading pages
- Input debouncing
- Code splitting

### WebSocket
- Message throttling (max 60/sec)
- Heartbeat for disconnections
- Auto reconnection with backoff

## GDPR

Required endpoints:
- `GET /api/user/data-export` - Data export
- `POST /api/user/anonymize` - Anonymization
- `DELETE /api/user/account` - Account deletion

Affected data: chat messages, game history, stats, profile

## Monitoring (Prometheus + Grafana)

Main metrics:
- `http_requests_total` - Total HTTP requests
- `http_request_duration_seconds` - Request duration
- `websocket_connections_active` - Active WS connections
- `game_sessions_active` - Ongoing games
- `auth_failures_total` - Authentication failures

## Resources and Documentation

### Official Docs
- Fastify: https://fastify.dev/docs/latest/
- TypeScript: https://www.typescriptlang.org/docs/
- SQLite: https://www.sqlite.org/docs.html
- Tailwind CSS: https://tailwindcss.com/docs (core classes only)
- Prometheus: https://prometheus.io/docs/

### Security
- OWASP Top 10: https://owasp.org/www-project-top-ten/
- JWT Best Practices: https://tools.ietf.org/html/rfc8725
- OAuth 2.0 Spec: https://oauth.net/2/

## Quick Help Prompt

For optimal help, structure your questions like this:

```
Context: [Backend/Frontend] [Concerned module]
Objective: [What you want to accomplish]
Problem: [Error or blocking issue encountered]
Current code: [Code snippet if applicable]
Constraints: [Roadmap, security, etc.]
```

Example:
```
Context: Backend - Authentication
Objective: Implement refresh token
Problem: How to securely store the refresh token?
Current code: [your current JWT code]
Constraints: HTTPS mandatory, JWT validated in weeks 6-8
```
