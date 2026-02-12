import {
  createCsrfToken,
  decrypt,
  decryptMessage,
  encrypt,
  getEncryptionKey,
  sha256Hex,
} from '../../src/utils/crypto.js';

describe('crypto utils', () => {
  describe('sha256Hex', () => {
    it('should hash string correctly', () => {
      const hash = sha256Hex('test');
      expect(hash).toBe('9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08');
    });

    it('should produce different hashes for different inputs', () => {
      const hash1 = sha256Hex('input1');
      const hash2 = sha256Hex('input2');
      expect(hash1).not.toBe(hash2);
    });

    it('should produce same hash for same input', () => {
      const hash1 = sha256Hex('same-input');
      const hash2 = sha256Hex('same-input');
      expect(hash1).toBe(hash2);
    });

    it('should handle empty string', () => {
      const hash = sha256Hex('');
      expect(hash).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    });
  });

  describe('createCsrfToken', () => {
    it('should generate a token', () => {
      const token = createCsrfToken();
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.length).toBe(64); // 32 bytes in hex = 64 chars
    });

    it('should generate different tokens on each call', () => {
      const token1 = createCsrfToken();
      const token2 = createCsrfToken();
      expect(token1).not.toBe(token2);
    });

    it('should generate hex string', () => {
      const token = createCsrfToken();
      expect(/^[0-9a-f]{64}$/.test(token)).toBe(true);
    });
  });

  describe('getEncryptionKey', () => {
    const originalKey = process.env.ENCRYPTION_KEY;

    afterEach(() => {
      if (originalKey) {
        process.env.ENCRYPTION_KEY = originalKey;
      } else {
        delete process.env.ENCRYPTION_KEY;
      }
    });

    it('should throw error if ENCRYPTION_KEY is not set', () => {
      delete process.env.ENCRYPTION_KEY;
      expect(() => getEncryptionKey()).toThrow('ENCRYPTION_KEY environment variable is required');
    });

    it('should return Buffer from hex key (64 chars)', () => {
      process.env.ENCRYPTION_KEY =
        '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
      const key = getEncryptionKey();
      expect(Buffer.isBuffer(key)).toBe(true);
      expect(key.length).toBe(32);
    });

    it('should hash non-hex key to 32 bytes', () => {
      process.env.ENCRYPTION_KEY = 'my-secret-key';
      const key = getEncryptionKey();
      expect(Buffer.isBuffer(key)).toBe(true);
      expect(key.length).toBe(32);
    });
  });

  describe('encrypt and decrypt', () => {
    beforeAll(() => {
      process.env.ENCRYPTION_KEY = 'test-encryption-key-for-unit-tests';
    });

    it('should encrypt plaintext', () => {
      const plaintext = 'Hello, World!';
      const encrypted = encrypt(plaintext);
      expect(encrypted).toBeDefined();
      expect(typeof encrypted).toBe('string');
      expect(encrypted).not.toBe(plaintext);
      expect(encrypted.split(':').length).toBe(3); // iv:authTag:ciphertext
    });

    it('should decrypt encrypted text back to original', () => {
      const plaintext = 'Secret message';
      const encrypted = encrypt(plaintext);
      const decrypted = decrypt(encrypted);
      expect(decrypted).toBe(plaintext);
    });

    it('should produce different ciphertext for same plaintext (due to random IV)', () => {
      const plaintext = 'Same message';
      const encrypted1 = encrypt(plaintext);
      const encrypted2 = encrypt(plaintext);
      expect(encrypted1).not.toBe(encrypted2);
      expect(decrypt(encrypted1)).toBe(plaintext);
      expect(decrypt(encrypted2)).toBe(plaintext);
    });

    it('should handle empty string encryption', () => {
      const plaintext = '';
      const encrypted = encrypt(plaintext);
      expect(encrypted).toBeDefined();
      expect(encrypted.split(':').length).toBe(3);
    });

    it('should handle multi-line text', () => {
      const plaintext = 'Line 1\nLine 2\nLine 3';
      const encrypted = encrypt(plaintext);
      const decrypted = decrypt(encrypted);
      expect(decrypted).toBe(plaintext);
    });

    it('should handle special characters', () => {
      const plaintext = '!@#$%^&*()_+-={}[]|\\:";\'<>?,./';
      const encrypted = encrypt(plaintext);
      const decrypted = decrypt(encrypted);
      expect(decrypted).toBe(plaintext);
    });

    it('should throw error for invalid encrypted data format', () => {
      expect(() => decrypt('invalid-format')).toThrow('Invalid encrypted data format');
      expect(() => decrypt('only:two')).toThrow('Invalid encrypted data format');
      expect(() => decrypt('::missing-parts')).toThrow('Invalid encrypted data format');
    });
  });

  describe('decryptMessage', () => {
    beforeAll(() => {
      process.env.ENCRYPTION_KEY = 'test-encryption-key-for-unit-tests';
    });

    it('should decrypt valid encrypted message', () => {
      const plaintext = 'Chat message';
      const encrypted = encrypt(plaintext);
      const decrypted = decryptMessage(encrypted);
      expect(decrypted).toBe(plaintext);
    });

    it('should return original content if not encrypted', () => {
      const plaintext = 'Plain text message';
      const result = decryptMessage(plaintext);
      expect(result).toBe(plaintext);
    });

    it('should return original content if decryption fails', () => {
      const invalidEncrypted = 'fake:encrypted:data';
      const result = decryptMessage(invalidEncrypted);
      expect(result).toBe(invalidEncrypted);
    });

    it('should handle content without colons', () => {
      const plaintext = 'No colons here';
      const result = decryptMessage(plaintext);
      expect(result).toBe(plaintext);
    });

    it('should handle content with only one colon', () => {
      const plaintext = 'One:colon';
      const result = decryptMessage(plaintext);
      expect(result).toBe(plaintext);
    });
  });
});
