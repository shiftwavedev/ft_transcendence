# Backend (Fastify)

## Configuration (`.env`)

Le backend charge automatiquement `src/backend/.env` au démarrage (via `dotenv`).

```bash
cp src/backend/.env.example src/backend/.env
```

### Variables d’environnement

- `NODE_ENV`: `development` / `production`
- `PORT`: port d’écoute HTTP (ex: `8000`)
- `HOST`: interface (ex: `127.0.0.1` ou `0.0.0.0`)
- `JWT_SECRET`: secret de signature JWT (doit être long et aléatoire en prod)
- `COOKIE_SECRET`: secret de `@fastify/cookie` (doit être long et aléatoire en prod)
- `CORS_ORIGINS`: liste d’origins autorisées, séparées par des virgules (ex: `http://localhost:3000,https://example.com`)
