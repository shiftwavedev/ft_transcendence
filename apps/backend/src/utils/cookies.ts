import type { FastifyReply } from 'fastify';

export function cookieBaseOptions() {
  return {
    path: '/',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
  };
}

export function clearAuthCookies(reply: FastifyReply): void {
  const base = cookieBaseOptions();
  reply.clearCookie('authToken', { ...base, signed: true });
  reply.clearCookie('refreshToken', { ...base, signed: false });
  reply.clearCookie('csrfToken', {
    path: '/',
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  });
}
