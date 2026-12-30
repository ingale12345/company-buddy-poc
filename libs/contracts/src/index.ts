/** What the API sends and the web app reads. Both import these types. */

export type DocumentStatus =
  'PARSING' | 'CHUNKING' | 'EMBEDDING' | 'READY' | 'FAILED';

export interface DocumentDto {
  id: string;
  name: string;
  status: DocumentStatus;
  error: string | null;
  pageCount: number | null;
  chunkCount: number;
  embeddedCount: number;
}

/** One passage the search found. `n` is the number the answer cites it by. */
export interface SourceDto {
  n: number;
  documentName: string;
  page: number | null;
  content: string;
  similarity: number;
  cited: boolean;
}

export interface AnswerDto {
  /** Null when the documents do not contain the answer. */
  answer: string | null;
  sources: SourceDto[];
}
