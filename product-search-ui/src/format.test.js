import { describe, expect, it } from 'vitest';
import { formatPrice } from './format.js';

describe('formatPrice', () => {
  it('formats cents as USD', () => {
    expect(formatPrice(10000)).toBe('$100.00');
    expect(formatPrice(799)).toBe('$7.99');
    expect(formatPrice(0)).toBe('$0.00');
  });
});