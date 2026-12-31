import { describe, expect, it } from 'vitest';
import { formatAuthors } from './publications.ts';

describe('formatAuthors', () => {
  it('formats 1, 2, and 3+ authors', () => {
    expect(formatAuthors([])).toBe('');
    expect(formatAuthors(['Alice Doe'])).toBe('Alice Doe');
    expect(formatAuthors(['Alice Doe', 'Bob Roe'])).toBe('Alice Doe and Bob Roe');
    expect(formatAuthors(['A', 'B', 'C'])).toBe('A, B, and C');
  });
});
