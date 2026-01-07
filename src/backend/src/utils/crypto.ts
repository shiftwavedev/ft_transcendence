import { createHash, randomBytes } from 'node:crypto';

export function sha256Hex(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

export function createCsrfToken(): string {
  return randomBytes(32).toString('hex');
}
