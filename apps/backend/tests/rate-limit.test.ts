import rateLimit from '@fastify/rate-limit';
import type { FastifyInstance } from 'fastify';
import Fastify from 'fastify';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';

describe('Rate Limiting', () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    server = Fastify();
    await server.register(rateLimit, {
      max: 2,
      timeWindow: '1 minute',
    });

    server.get('/test-limit', async () => {
      return { message: 'ok' };
    });

    await server.ready();
  });

  afterAll(async () => {
    await server.close();
  });

  it('should allow requests within limit', async () => {
    const response1 = await server.inject({
      method: 'GET',
      url: '/test-limit',
    });
    expect(response1.statusCode).toBe(200);

    const response2 = await server.inject({
      method: 'GET',
      url: '/test-limit',
    });
    expect(response2.statusCode).toBe(200);
  });

  it('should block requests exceeding limit', async () => {
    const response3 = await server.inject({
      method: 'GET',
      url: '/test-limit',
    });
    expect(response3.statusCode).toBe(429);
    expect(response3.headers['x-ratelimit-remaining']).toBe('0');
    expect(response3.json()).toEqual({
      statusCode: 429,
      error: 'Too Many Requests',
      message: 'Rate limit exceeded, retry in 1 minute',
    });
  });
});
