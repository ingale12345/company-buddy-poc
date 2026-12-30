import type { PageText } from './parse';

export interface TextChunk {
  page: number | null;
  content: string;
}

/** About 200 tokens: a paragraph or two, enough to answer a question on its own. */
const MAX_CHARS = 800;
/** Repeated from the end of one chunk at the start of the next, so no idea is cut in two. */
const OVERLAP_CHARS = 150;
const WHOLE_CHUNKS = new RegExp(`[\\s\\S]{1,${MAX_CHARS}}`, 'g');

/** Pages are split separately, so every chunk can be cited by its page number. */
export function chunkPages(pages: PageText[]): TextChunk[] {
  return pages.flatMap(({ page, text }) =>
    splitText(text).map((content) => ({ page, content })),
  );
}

function splitText(text: string): string[] {
  const chunks: string[] = [];
  let current: string[] = [];
  let length = 0;

  for (const piece of toPieces(text)) {
    if (length + piece.length > MAX_CHARS) {
      chunks.push(current.join('').trim());
      while (length > OVERLAP_CHARS || length + piece.length > MAX_CHARS) {
        length -= current.shift()?.length ?? length;
      }
    }
    current.push(piece);
    length += piece.length;
  }
  chunks.push(current.join('').trim());

  return chunks.filter(Boolean);
}

/** Lines and sentences. One longer than a whole chunk is cut to fit. */
function toPieces(text: string): string[] {
  return text
    .replace(/\0/g, '') // PostgreSQL cannot store it, and some PDFs contain it
    .replace(/[^\S\n]+/g, ' ')
    .replace(/\n\s*\n/g, '\n\n')
    .split(/(?<=[.!?।] )|(?<=\n)/)
    .flatMap((piece) => piece.match(WHOLE_CHUNKS) ?? []);
}
