import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

export function sha256Hex(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

export function createCsrfToken(): string {
  return randomBytes(32).toString('hex');
}

// ============================================================================
// AES-256-GCM Encryption for Chat Messages
// ============================================================================

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;

/**
 * @brief Gets the encryption key from environment
 * @returns 32-byte key for AES-256
 */
export function getEncryptionKey(): Buffer {
  const key = process.env.ENCRYPTION_KEY;
  if (!key) {
    throw new Error('ENCRYPTION_KEY environment variable is required');
  }
  if (key.length === 64) {
    return Buffer.from(key, 'hex');
  }
  return createHash('sha256').update(key).digest();
}

/**
 * @brief Encrypts plaintext using AES-256-GCM
 * @param plaintext - Text to encrypt
 * @returns Encrypted string (iv:authTag:ciphertext in base64)
 */
export function encrypt(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = randomBytes(IV_LENGTH);

  const cipher = createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(plaintext, 'utf8', 'base64');
  encrypted += cipher.final('base64');

  const authTag = cipher.getAuthTag();

  return `${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted}`;
}

/**
 * @brief Decrypts AES-256-GCM encrypted string
 * @param encryptedData - Encrypted string (iv:authTag:ciphertext)
 * @returns Decrypted plaintext
 */
export function decrypt(encryptedData: string): string {
  console.log('[crypto] decrypt() called. Input:', encryptedData);
  const key = getEncryptionKey();

  const parts = encryptedData.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted data format');
  }
  const [ivStr, authTagStr, ciphertext] = parts;
  if (!ivStr || !authTagStr || !ciphertext) {
    throw new Error('Invalid encrypted data format');
  }

  const iv = Buffer.from(ivStr, 'base64');
  const authTag = Buffer.from(authTagStr, 'base64');

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(ciphertext, 'base64', 'utf8');
  decrypted += decipher.final('utf8');

  console.log('[crypto] decrypt() returns:', decrypted);
  return decrypted;
}

/**
 * @brief Safely decrypts, returns original if not encrypted (for migration)
 * @param content - Content that may or may not be encrypted
 * @returns Decrypted or original content
 */
export function decryptMessage(content: string): string {
  if (content.includes(':') && content.split(':').length === 3) {
    try {
      return decrypt(content);
    } catch (err) {
      console.error('[crypto] decryptMessage() failed to decrypt:', err);
    }
  }
  return content;
}
