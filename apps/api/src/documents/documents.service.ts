import {
  HttpException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import type { DocumentDto } from '@buddy/contracts';
import { OpenAiService } from '../ai/openai.service';
import { PrismaService } from '../database/prisma.service';
import type { Document } from '../generated/prisma/client';
import { count, startTimer } from '../log-words';
import { chunkPages, type TextChunk } from './chunk';
import { parseFile } from './parse';

const EMBED_BATCH_SIZE = 64;

/** A problem with the file itself, worded for the person who uploaded it. */
class UnreadableFileError extends Error {}

@Injectable()
export class DocumentsService implements OnModuleInit {
  private readonly logger = new Logger('Upload');

  constructor(
    private readonly prisma: PrismaService,
    private readonly openai: OpenAiService,
  ) {}

  /** Processing runs in this process, so a restart ends whatever was under way. */
  async onModuleInit() {
    await this.prisma.document.updateMany({
      where: { status: { notIn: ['READY', 'FAILED'] } },
      data: {
        status: 'FAILED',
        error: 'The server restarted while reading this file. Upload it again.',
      },
    });
  }

  async list(): Promise<DocumentDto[]> {
    const documents = await this.prisma.document.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return documents.map(toDto);
  }

  /** Answers at once; the screen follows the document's status while it is processed. */
  async upload(name: string, file: Buffer): Promise<DocumentDto> {
    const document = await this.prisma.document.create({ data: { name } });
    void this.process(document.id, name, file);
    return toDto(document);
  }

  async remove(id: string): Promise<void> {
    const { count } = await this.prisma.document.deleteMany({ where: { id } });
    if (count === 0) throw new NotFoundException('Document not found.');
  }

  /**
   * The ingestion half of RAG: parse, chunk, embed, store.
   * The logs say what happened, never what the document says.
   */
  private async process(id: string, name: string, file: Buffer) {
    const took = startTimer();
    this.logger.log(
      `"${name}" aali (${Math.ceil(file.length / 1024)} KB). Chala, baghuya yaat kay aahe.`,
    );
    try {
      const pages = await parseFile(name, file);
      const characters = pages.reduce((sum, page) => sum + page.text.length, 0);
      this.logger.log(
        `Parse: read ${count(pages.length, 'page')}, ${count(characters, 'character')}. Sagla vachla, boring parts pan.`,
      );
      await this.update(id, {
        status: 'CHUNKING',
        pageCount: countPages(pages),
      });

      const chunks = chunkPages(pages);
      if (chunks.length === 0) {
        throw new UnreadableFileError(
          'No text found. Scanned files need OCR, which this POC does not have.',
        );
      }
      this.logger.log(
        `Chunk: cut into ${count(chunks.length, 'passage')}. Kanda kapla, pan radlo nahi.`,
      );
      await this.update(id, { status: 'EMBEDDING', chunkCount: chunks.length });

      for (let start = 0; start < chunks.length; start += EMBED_BATCH_SIZE) {
        const batch = chunks.slice(start, start + EMBED_BATCH_SIZE);
        await this.store(id, start, batch);
        const done = start + batch.length;
        this.logger.log(
          `Embed and store: ${done} of ${count(chunks.length, 'passage')} saved in pgvector as numbers. Aaplyala kahi kalat nahi, database la sagla kalta.`,
        );
        await this.update(id, { embeddedCount: done });
      }
      await this.update(id, { status: 'READY' });
      this.logger.log(
        `"${name}" is ready in ${took()}. Vichara kay vicharaycha te.`,
      );
    } catch (error) {
      const known =
        error instanceof UnreadableFileError || error instanceof HttpException;
      const message = known
        ? error.message
        : 'This file could not be read. It may be damaged or password-protected.';
      this.logger.error(`"${name}" kahi aikat nahi. ${message}`);
      if (!known) this.logger.error(error);
      // updateMany: the document may have been deleted meanwhile.
      await this.prisma.document.updateMany({
        where: { id },
        data: { status: 'FAILED', error: message },
      });
    }
  }

  private async store(documentId: string, start: number, batch: TextChunk[]) {
    const vectors = await this.openai.embed(batch.map((c) => c.content));
    await this.prisma.$transaction(
      batch.map(
        (chunk, i) => this.prisma.$executeRaw`
          INSERT INTO chunks (id, document_id, ordinal, page, content, embedding)
          VALUES (gen_random_uuid(), ${documentId}::uuid, ${start + i}, ${chunk.page},
                  ${chunk.content}, ${JSON.stringify(vectors[i])}::vector)`,
      ),
    );
  }

  private update(id: string, data: Partial<Omit<Document, 'id'>>) {
    return this.prisma.document.update({ where: { id }, data });
  }
}

const countPages = (pages: { page: number | null }[]) =>
  pages.at(-1)?.page ?? null;

const toDto = (document: Document): DocumentDto => ({
  id: document.id,
  name: document.name,
  status: document.status,
  error: document.error,
  pageCount: document.pageCount,
  chunkCount: document.chunkCount,
  embeddedCount: document.embeddedCount,
});
