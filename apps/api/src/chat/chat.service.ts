import { Injectable, Logger } from '@nestjs/common';
import type { AnswerDto } from '@buddy/contracts';
import { OpenAiService } from '../ai/openai.service';
import { PrismaService } from '../database/prisma.service';
import { startTimer } from '../log-words';
import { buildAnswerGraph, cites, type Passage } from './answer.graph';

const PASSAGES_PER_QUESTION = 6;

@Injectable()
export class ChatService {
  private readonly logger = new Logger('Question');
  private readonly graph = buildAnswerGraph({
    search: (question) => this.search(question),
    complete: (system, user) => this.openai.complete(system, user),
  });

  constructor(
    private readonly prisma: PrismaService,
    private readonly openai: OpenAiService,
  ) {}

  async ask(question: string): Promise<AnswerDto> {
    const took = startTimer();
    const { answer, passages } = await this.graph.invoke({ question });
    this.logger.log(
      answer === null
        ? `Replied "not in the documents" in ${took()}. Khota bolnyapeksha he bara.`
        : `Answered in ${took()}. Pudhcha prashna?`,
    );
    return {
      answer,
      sources: passages.map((passage, i) => ({
        ...passage,
        n: i + 1,
        cited: answer !== null && cites(answer, i + 1),
      })),
    };
  }

  /** The passages closest in meaning to the question. `<=>` is pgvector's cosine distance. */
  private async search(question: string): Promise<Passage[]> {
    const [embedding] = await this.openai.embed([question]);
    const vector = JSON.stringify(embedding);
    return this.prisma.$queryRaw<Passage[]>`
      SELECT d.name AS "documentName", c.page, c.content,
             1 - (c.embedding <=> ${vector}::vector) AS similarity
      FROM chunks c
      JOIN documents d ON d.id = c.document_id
      WHERE d.status = 'READY'
      ORDER BY c.embedding <=> ${vector}::vector
      LIMIT ${PASSAGES_PER_QUESTION}`;
  }
}
