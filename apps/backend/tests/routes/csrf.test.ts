import type { FastifyInstance } from 'fastify';

import { buildTestServer } from '../helpers.js';

describe('CSRF Routes', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildTestServer();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /api/csrf', () => {
    it('should generate and return CSRF token', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/csrf',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.statusCode).toBe(200);
      expect(body.message).toBe('CSRF token generated');
      expect(body.token).toBeDefined();
      expect(typeof body.token).toBe('string');
      expect(body.token.length).toBeGreaterThan(0);
    });

    it('should set CSRF token as cookie', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/csrf',
      });

      expect(response.statusCode).toBe(200);
      const cookies = response.cookies;
      expect(cookies).toBeDefined();

      const csrfCookie = cookies.find((c) => c.name === 'csrfToken');
      expect(csrfCookie).toBeDefined();
      expect(csrfCookie?.value).toBeDefined();
      expect(csrfCookie?.path).toBe('/');
      expect(csrfCookie?.sameSite).toBe('Lax');
    });

    it('should return different tokens on multiple requests', async () => {
      const response1 = await app.inject({
        method: 'GET',
        url: '/api/csrf',
      });

      const response2 = await app.inject({
        method: 'GET',
        url: '/api/csrf',
      });

      const body1 = JSON.parse(response1.body);
      const body2 = JSON.parse(response2.body);

      expect(body1.token).not.toBe(body2.token);
    });
  });
});
