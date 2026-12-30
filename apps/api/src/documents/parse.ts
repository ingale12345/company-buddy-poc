import { extname } from 'node:path';
import * as mammoth from 'mammoth';
import { extractText, getDocumentProxy } from 'unpdf';

/** The text of one page. `page` is null for formats that have no pages. */
export interface PageText {
  page: number | null;
  text: string;
}

type Parser = (file: Buffer) => Promise<PageText[]>;

const parsePdf: Parser = async (file) => {
  const pdf = await getDocumentProxy(new Uint8Array(file));
  const { text } = await extractText(pdf, { mergePages: false });
  return text.map((pageText, index) => ({ page: index + 1, text: pageText }));
};

const parseDocx: Parser = async (file) => {
  const { value } = await mammoth.extractRawText({ buffer: file });
  return [{ page: null, text: value }];
};

const parsePlainText: Parser = async (file) => [
  { page: null, text: file.toString('utf8') },
];

/** Supporting a new file type means adding one line here. */
const PARSERS: Record<string, Parser> = {
  '.pdf': parsePdf,
  '.docx': parseDocx,
  '.txt': parsePlainText,
  '.md': parsePlainText,
};

export const SUPPORTED_EXTENSIONS = Object.keys(PARSERS);

const extensionOf = (name: string) => extname(name).toLowerCase();

export const isSupported = (name: string) => extensionOf(name) in PARSERS;

export const parseFile = (name: string, file: Buffer) =>
  PARSERS[extensionOf(name)](file);
