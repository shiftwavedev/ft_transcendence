import { describe, expect, it } from 'vitest';

import { getHeaderString } from '../../src/utils/headers.js';

describe('Header Utilities', () => {
  describe('getHeaderString', () => {
    it('should extract string header', () => {
      const result = getHeaderString('test-value');
      expect(result).toBe('test-value');
    });

    it('should extract first value from array header', () => {
      const result = getHeaderString(['first', 'second', 'third']);
      expect(result).toBe('first');
    });

    it('should return undefined for missing header (undefined)', () => {
      const result = getHeaderString(undefined);
      expect(result).toBeUndefined();
    });

    it('should return undefined for empty array', () => {
      const result = getHeaderString([]);
      expect(result).toBeUndefined();
    });

    it('should handle single-element array', () => {
      const result = getHeaderString(['only-value']);
      expect(result).toBe('only-value');
    });

    it('should handle empty string', () => {
      const result = getHeaderString('');
      expect(result).toBe('');
    });

    it('should handle array with empty string as first element', () => {
      const result = getHeaderString(['', 'second']);
      expect(result).toBe('');
    });
  });
});
