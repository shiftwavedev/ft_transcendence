import { describe, expect, it, beforeEach, afterEach } from 'vitest';

import { getRequiredEnv, getBcryptSaltRounds } from '../../src/utils/env.js';

describe('Environment Utilities', () => {
  describe('getRequiredEnv', () => {
    const originalEnv = process.env;

    beforeEach(() => {
      // Create a fresh copy of process.env for each test
      process.env = { ...originalEnv };
    });

    afterEach(() => {
      // Restore original environment
      process.env = originalEnv;
    });

    it('should return value when environment variable exists', () => {
      process.env.TEST_VAR = 'test-value';
      expect(getRequiredEnv('TEST_VAR')).toBe('test-value');
    });

    it('should throw error when environment variable is missing', () => {
      delete process.env.TEST_VAR;
      expect(() => getRequiredEnv('TEST_VAR')).toThrow('Missing required env var: TEST_VAR');
    });

    it('should throw error when environment variable is empty string', () => {
      process.env.TEST_VAR = '';
      expect(() => getRequiredEnv('TEST_VAR')).toThrow('Missing required env var: TEST_VAR');
    });
  });

  describe('getBcryptSaltRounds', () => {
    const originalEnv = process.env;

    beforeEach(() => {
      process.env = { ...originalEnv };
    });

    afterEach(() => {
      process.env = originalEnv;
    });

    it('should return default value (12) when not set', () => {
      delete process.env.BCRYPT_SALT_ROUNDS;
      expect(getBcryptSaltRounds()).toBe(12);
    });

    it('should return valid number between 1-31', () => {
      process.env.BCRYPT_SALT_ROUNDS = '15';
      expect(getBcryptSaltRounds()).toBe(15);
    });

    it('should return valid number for minimum value (1)', () => {
      process.env.BCRYPT_SALT_ROUNDS = '1';
      expect(getBcryptSaltRounds()).toBe(1);
    });

    it('should return valid number for maximum value (31)', () => {
      process.env.BCRYPT_SALT_ROUNDS = '31';
      expect(getBcryptSaltRounds()).toBe(31);
    });

    it('should throw error when rounds < 1', () => {
      process.env.BCRYPT_SALT_ROUNDS = '0';
      expect(() => getBcryptSaltRounds()).toThrow(
        'Invalid BCRYPT_SALT_ROUNDS: must be a number between 1 and 31'
      );
    });

    it('should throw error when rounds > 31', () => {
      process.env.BCRYPT_SALT_ROUNDS = '32';
      expect(() => getBcryptSaltRounds()).toThrow(
        'Invalid BCRYPT_SALT_ROUNDS: must be a number between 1 and 31'
      );
    });

    it('should throw error when rounds is NaN', () => {
      process.env.BCRYPT_SALT_ROUNDS = 'not-a-number';
      expect(() => getBcryptSaltRounds()).toThrow(
        'Invalid BCRYPT_SALT_ROUNDS: must be a number between 1 and 31'
      );
    });

    it('should throw error for negative values', () => {
      process.env.BCRYPT_SALT_ROUNDS = '-5';
      expect(() => getBcryptSaltRounds()).toThrow(
        'Invalid BCRYPT_SALT_ROUNDS: must be a number between 1 and 31'
      );
    });

    it('should parse integer from decimal values', () => {
      process.env.BCRYPT_SALT_ROUNDS = '12.5';
      // parseInt will truncate to 12
      const result = getBcryptSaltRounds();
      expect(result).toBe(12);
    });
  });
});
