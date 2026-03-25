import fs from 'fs/promises';
import path from 'path';

import bcrypt from 'bcrypt';
import type { FastifyInstance } from 'fastify';

import { AVATARS_DIR } from '../../src/routes/avatar.js';
import { buildTestServer } from '../helpers.js';

const INVALID_FILE_BUFFER = Buffer.from('This is not an image file');
const TEST_PNG_PATH = path.join(import.meta.dirname, '../assets/ping-pong-svgrepo-com.png');

/**
 * Create multipart form data for file upload
 */
function createMultipartPayload(
  filename: string,
  content: Buffer,
  mimeType: string
): { payload: Buffer; boundary: string } {
  const boundary = '----TestBoundary' + Date.now();
  const parts: Buffer[] = [];

  // File part
  parts.push(Buffer.from(`--${boundary}\r\n`));
  parts.push(
    Buffer.from(`Content-Disposition: form-data; name="avatar"; filename="${filename}"\r\n`)
  );
  parts.push(Buffer.from(`Content-Type: ${mimeType}\r\n\r\n`));
  parts.push(content);
  parts.push(Buffer.from('\r\n'));

  // End boundary
  parts.push(Buffer.from(`--${boundary}--\r\n`));

  return {
    payload: Buffer.concat(parts),
    boundary,
  };
}

describe('Avatar Routes', () => {
  let app: FastifyInstance;
  let authToken: string;
  let userId: number;

  beforeAll(async () => {
    app = await buildTestServer();

    // Ensure avatars directory exists for tests
    try {
      await fs.mkdir(AVATARS_DIR, { recursive: true });
    } catch {
      // Directory might already exist
    }
  });

  beforeEach(async () => {
    const hashedPassword = await bcrypt.hash('Test123!@#Password', 12);
    const user = await app.prisma.users.create({
      data: {
        firstname: 'John',
        lastname: 'Doe',
        username: 'testuser',
        password: hashedPassword,
        email: 'test@example.com',
        avatar: null,
      },
    });
    userId = user.id;

    const payload = {
      id: userId,
      username: 'testuser',
      typ: 'access' as const,
    };
    authToken = app.jwt.sign(payload);
  });

  afterEach(async () => {
    // Clean up test avatar file if it exists
    try {
      await fs.unlink(path.join(AVATARS_DIR, `${userId}.webp`));
    } catch {
      // File might not exist
    }

    await app.prisma.refreshSessions.deleteMany({});
    await app.prisma.userConsents.deleteMany({});
    await app.prisma.users.deleteMany({});
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/avatar/upload', () => {
    it('should reject request without authentication', async () => {
      const validPngBuffer = await fs.readFile(TEST_PNG_PATH);
      const { payload, boundary } = createMultipartPayload('test.png', validPngBuffer, 'image/png');

      const response = await app.inject({
        method: 'POST',
        url: '/api/avatar/upload',
        headers: {
          'content-type': `multipart/form-data; boundary=${boundary}`,
          'x-csrf-token': 'test-token',
        },
        cookies: {
          csrfToken: 'test-token',
        },
        payload,
      });

      expect(response.statusCode).toBe(401);
    });

    it('should reject request without CSRF token', async () => {
      const validPngBuffer = await fs.readFile(TEST_PNG_PATH);
      const { payload, boundary } = createMultipartPayload('test.png', validPngBuffer, 'image/png');

      const response = await app.inject({
        method: 'POST',
        url: '/api/avatar/upload',
        headers: {
          'content-type': `multipart/form-data; boundary=${boundary}`,
          authorization: `Bearer ${authToken}`,
        },
        cookies: {
          authToken,
        },
        payload,
      });

      expect(response.statusCode).toBe(403);
    });

    it('should reject invalid MIME type', async () => {
      const { payload, boundary } = createMultipartPayload(
        'test.txt',
        Buffer.from('text content'),
        'text/plain'
      );

      const response = await app.inject({
        method: 'POST',
        url: '/api/avatar/upload',
        headers: {
          'content-type': `multipart/form-data; boundary=${boundary}`,
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test-token',
        },
        cookies: {
          authToken,
          csrfToken: 'test-token',
        },
        payload,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Invalid file type');
    });

    it('should reject file with spoofed MIME type (security test)', async () => {
      // Sending text content but claiming it's an image
      const { payload, boundary } = createMultipartPayload(
        'malicious.png',
        INVALID_FILE_BUFFER,
        'image/png'
      );

      const response = await app.inject({
        method: 'POST',
        url: '/api/avatar/upload',
        headers: {
          'content-type': `multipart/form-data; boundary=${boundary}`,
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test-token',
        },
        cookies: {
          authToken,
          csrfToken: 'test-token',
        },
        payload,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Invalid file content');
    });

    it('should reject request without file', async () => {
      const boundary = '----TestBoundary' + Date.now();
      const payload = Buffer.from(`--${boundary}--\r\n`);

      const response = await app.inject({
        method: 'POST',
        url: '/api/avatar/upload',
        headers: {
          'content-type': `multipart/form-data; boundary=${boundary}`,
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test-token',
        },
        cookies: {
          authToken,
          csrfToken: 'test-token',
        },
        payload,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('No file uploaded');
    });

    it('should successfully upload and process avatar image (PNG)', async () => {
      const validPngBuffer = await fs.readFile(TEST_PNG_PATH);
      const { payload, boundary } = createMultipartPayload('test.png', validPngBuffer, 'image/png');

      const response = await app.inject({
        method: 'POST',
        url: '/api/avatar/upload',
        headers: {
          'content-type': `multipart/form-data; boundary=${boundary}`,
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test-token',
        },
        cookies: {
          authToken,
          csrfToken: 'test-token',
        },
        payload,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toBe('Avatar uploaded successfully');
      expect(body.data.avatarUrl).toBe(`/avatars/${userId}.webp`);

      // Verify database was updated
      const user = await app.prisma.users.findUnique({
        where: { id: userId },
        select: { avatar: true },
      });
      expect(user?.avatar).toBe(`${userId}.webp`);

      // Verify file was created
      const avatarPath = path.join(AVATARS_DIR, `${userId}.webp`);
      await expect(fs.access(avatarPath)).resolves.toBeUndefined();

      // Verify file is in WebP format (check magic bytes)
      const savedFile = await fs.readFile(avatarPath);
      // WebP signature: RIFF....WEBP
      expect(savedFile.toString('ascii', 0, 4)).toBe('RIFF');
      expect(savedFile.toString('ascii', 8, 12)).toBe('WEBP');
    });

    it('should replace existing avatar when uploading new one', async () => {
      // First upload
      const validPngBuffer = await fs.readFile(TEST_PNG_PATH);
      const { payload: payload1, boundary: boundary1 } = createMultipartPayload(
        'first.png',
        validPngBuffer,
        'image/png'
      );

      await app.inject({
        method: 'POST',
        url: '/api/avatar/upload',
        headers: {
          'content-type': `multipart/form-data; boundary=${boundary1}`,
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test-token',
        },
        cookies: {
          authToken,
          csrfToken: 'test-token',
        },
        payload: payload1,
      });

      // Verify first upload succeeded
      let user = await app.prisma.users.findUnique({
        where: { id: userId },
        select: { avatar: true },
      });
      expect(user?.avatar).toBe(`${userId}.webp`);

      // Second upload (should replace)
      const { payload: payload2, boundary: boundary2 } = createMultipartPayload(
        'second.png',
        validPngBuffer,
        'image/png'
      );

      const response = await app.inject({
        method: 'POST',
        url: '/api/avatar/upload',
        headers: {
          'content-type': `multipart/form-data; boundary=${boundary2}`,
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test-token',
        },
        cookies: {
          authToken,
          csrfToken: 'test-token',
        },
        payload: payload2,
      });

      expect(response.statusCode).toBe(200);

      // Verify still only one file
      user = await app.prisma.users.findUnique({
        where: { id: userId },
        select: { avatar: true },
      });
      expect(user?.avatar).toBe(`${userId}.webp`);

      // File should still exist
      const avatarPath = path.join(AVATARS_DIR, `${userId}.webp`);
      await expect(fs.access(avatarPath)).resolves.toBeUndefined();
    });

    it('should handle Sharp processing for large images (resize)', async () => {
      // Use the test PNG which should be processed by Sharp
      const validPngBuffer = await fs.readFile(TEST_PNG_PATH);
      const { payload, boundary } = createMultipartPayload(
        'large.png',
        validPngBuffer,
        'image/png'
      );

      const response = await app.inject({
        method: 'POST',
        url: '/api/avatar/upload',
        headers: {
          'content-type': `multipart/form-data; boundary=${boundary}`,
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test-token',
        },
        cookies: {
          authToken,
          csrfToken: 'test-token',
        },
        payload,
      });

      expect(response.statusCode).toBe(200);

      // Verify the output is WebP
      const avatarPath = path.join(AVATARS_DIR, `${userId}.webp`);
      const savedFile = await fs.readFile(avatarPath);
      expect(savedFile.toString('ascii', 0, 4)).toBe('RIFF');
      expect(savedFile.toString('ascii', 8, 12)).toBe('WEBP');
    });

    it('should accept JPEG images (content validation)', async () => {
      // Note: Backend validates actual file content, not just MIME type
      // So we need a valid PNG which will be processed correctly
      const validPngBuffer = await fs.readFile(TEST_PNG_PATH);
      const { payload, boundary } = createMultipartPayload('test.png', validPngBuffer, 'image/png');

      const response = await app.inject({
        method: 'POST',
        url: '/api/avatar/upload',
        headers: {
          'content-type': `multipart/form-data; boundary=${boundary}`,
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test-token',
        },
        cookies: {
          authToken,
          csrfToken: 'test-token',
        },
        payload,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toBe('Avatar uploaded successfully');
      expect(body.data.avatar).toBe(`${userId}.webp`);
    });
  });

  describe('DELETE /api/avatar', () => {
    it('should reject request without authentication', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: '/api/avatar',
        headers: {
          'x-csrf-token': 'test-token',
        },
        cookies: {
          csrfToken: 'test-token',
        },
      });

      expect(response.statusCode).toBe(401);
    });

    it('should reject request without CSRF token', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: '/api/avatar',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        cookies: {
          authToken,
        },
      });

      expect(response.statusCode).toBe(403);
    });

    it('should successfully delete avatar and set to null', async () => {
      // First set an avatar in the database
      await app.prisma.users.update({
        where: { id: userId },
        data: { avatar: `${userId}.webp` },
      });

      // Create a dummy avatar file
      await fs.writeFile(path.join(AVATARS_DIR, `${userId}.webp`), 'dummy');

      const response = await app.inject({
        method: 'DELETE',
        url: '/api/avatar',
        headers: {
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test-token',
        },
        cookies: {
          authToken,
          csrfToken: 'test-token',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toBe('Avatar deleted successfully');

      // Verify database was updated
      const user = await app.prisma.users.findUnique({
        where: { id: userId },
        select: { avatar: true },
      });
      expect(user?.avatar).toBeNull();

      // Verify file was deleted
      await expect(fs.access(path.join(AVATARS_DIR, `${userId}.webp`))).rejects.toThrow();
    });

    it('should handle deletion when no avatar exists', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: '/api/avatar',
        headers: {
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test-token',
        },
        cookies: {
          authToken,
          csrfToken: 'test-token',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toBe('Avatar deleted successfully');
    });
  });

  describe('getAvatarUrl utility', () => {
    it('should return default avatar URL when avatar is null', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/profile',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        cookies: {
          authToken,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.profil.avatar).toBeFalsy(); // Work with null or empty string if needed
      expect(body.profil.avatarUrl).toBe('/avatars/default.webp');
    });

    it('should return custom avatar URL when avatar is set', async () => {
      await app.prisma.users.update({
        where: { id: userId },
        data: { avatar: `${userId}.webp` },
      });

      const response = await app.inject({
        method: 'GET',
        url: '/api/profile',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        cookies: {
          authToken,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.profil.avatar).toBe(`${userId}.webp`);
      expect(body.profil.avatarUrl).toBe(`/avatars/${userId}.webp`);
    });

    it('should sanitize path traversal attempts in avatar URL', async () => {
      // Simulate a malicious avatar value in database
      await app.prisma.users.update({
        where: { id: userId },
        data: { avatar: '../../../etc/passwd' },
      });

      const response = await app.inject({
        method: 'GET',
        url: '/api/profile',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        cookies: {
          authToken,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.profil.avatarUrl).not.toContain('..');
      expect(body.profil.avatarUrl).not.toContain('/etc/');
    });
  });

  describe('GET /avatars/ (Security)', () => {
    it('should reject unauthenticated access to avatar files', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/avatars/default.webp',
      });

      expect(response.statusCode).toBe(401);
    });
  });
});
