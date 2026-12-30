import { describe, expect, it } from 'vitest';
import { chunkPages } from './chunk';

const sentences = (count: number) =>
  Array.from({ length: count }, (_, i) => `This is sentence number ${i}.`).join(
    ' ',
  );

describe('chunkPages', () => {
  it('keeps a short page as one chunk with its page number', () => {
    expect(
      chunkPages([{ page: 3, text: 'Notice period is 60 days.' }]),
    ).toEqual([{ page: 3, content: 'Notice period is 60 days.' }]);
  });

  it('returns nothing for a page with no text', () => {
    expect(chunkPages([{ page: 1, text: ' \n\n ' }])).toEqual([]);
  });

  it('splits long text at sentence ends, losing nothing', () => {
    const chunks = chunkPages([{ page: 1, text: sentences(200) }]);

    expect(chunks.length).toBeGreaterThan(1);
    for (const { content } of chunks) {
      expect(content.length).toBeLessThanOrEqual(800);
      expect(content).toMatch(/^This is .*\.$/s);
    }
    const all = chunks.map((chunk) => chunk.content).join(' ');
    for (let i = 0; i < 200; i++) expect(all).toContain(`number ${i}.`);
  });

  it('starts each chunk with the end of the one before', () => {
    const [first, second] = chunkPages([{ page: 1, text: sentences(200) }]);
    const opening = second.content.split('. ')[0];
    expect(first.content).toContain(opening);
  });

  it('cuts text that has no sentence ends', () => {
    const chunks = chunkPages([{ page: 1, text: 'x'.repeat(2000) }]);
    expect(chunks.map((chunk) => chunk.content.length)).toEqual([
      800, 800, 400,
    ]);
  });

  it('never mixes two pages in one chunk', () => {
    const chunks = chunkPages([
      { page: 1, text: 'First page.' },
      { page: 2, text: 'Second page.' },
    ]);
    expect(chunks.map((chunk) => chunk.page)).toEqual([1, 2]);
  });
});
