export function getRequiredEnv(name: string): string {
  const v = process.env[name];
  if (!v) {
    throw new Error(
      `Missing required env var: ${name}. Create apps/backend/.env (copy from apps/backend/.env.example).`
    );
  }
  return v;
}

export function getCorsOrigins(): string[] {
  const raw = process.env.CORS_ORIGINS ?? 'http://localhost:3000';
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function getBcryptSaltRounds(): number {
  const raw = process.env.BCRYPT_SALT_ROUNDS ?? '12';
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed) || parsed < 1 || parsed > 31) {
    throw new Error(`Invalid BCRYPT_SALT_ROUNDS: must be a number between 1 and 31. Got: ${raw}`);
  }
  return parsed;
}
