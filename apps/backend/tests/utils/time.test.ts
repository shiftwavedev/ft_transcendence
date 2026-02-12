import { describe, expect, it } from 'vitest';

import { durationToMs } from '../../src/utils/time.js';

describe('Time Utilities', () => {
  describe('durationToMs', () => {
    it('should convert seconds to milliseconds', () => {
      expect(durationToMs('30s')).toBe(30 * 1000);
      expect(durationToMs('1s')).toBe(1000);
      expect(durationToMs('120s')).toBe(120 * 1000);
    });

    it('should convert minutes to milliseconds', () => {
      expect(durationToMs('5m')).toBe(5 * 60 * 1000);
      expect(durationToMs('1m')).toBe(60 * 1000);
      expect(durationToMs('15m')).toBe(15 * 60 * 1000);
    });

    it('should convert hours to milliseconds', () => {
      expect(durationToMs('2h')).toBe(2 * 60 * 60 * 1000);
      expect(durationToMs('1h')).toBe(60 * 60 * 1000);
      expect(durationToMs('24h')).toBe(24 * 60 * 60 * 1000);
    });

    it('should convert days to milliseconds', () => {
      expect(durationToMs('7d')).toBe(7 * 24 * 60 * 60 * 1000);
      expect(durationToMs('1d')).toBe(24 * 60 * 60 * 1000);
      expect(durationToMs('30d')).toBe(30 * 24 * 60 * 60 * 1000);
    });

    it('should return null for invalid format', () => {
      // Returns null for invalid input, doesn't throw
      expect(durationToMs('invalid')).toBeNull();
      expect(durationToMs('abc')).toBeNull();
      expect(durationToMs('10x')).toBeNull();
      expect(durationToMs('')).toBeNull();
    });

    it('should handle zero values', () => {
      expect(durationToMs('0s')).toBe(0);
      expect(durationToMs('0m')).toBe(0);
      expect(durationToMs('0h')).toBe(0);
      expect(durationToMs('0d')).toBe(0);
    });

    it('should handle large values correctly', () => {
      expect(durationToMs('365d')).toBe(365 * 24 * 60 * 60 * 1000);
      expect(durationToMs('168h')).toBe(168 * 60 * 60 * 1000); // 1 week
    });

    it('should handle case insensitivity', () => {
      expect(durationToMs('5S')).toBe(5 * 1000);
      expect(durationToMs('5M')).toBe(5 * 60 * 1000);
      expect(durationToMs('5H')).toBe(5 * 60 * 60 * 1000);
      expect(durationToMs('5D')).toBe(5 * 24 * 60 * 60 * 1000);
    });

    it('should trim whitespace', () => {
      expect(durationToMs(' 5s ')).toBe(5 * 1000);
      expect(durationToMs('  10m  ')).toBe(10 * 60 * 1000);
    });
  });
});
