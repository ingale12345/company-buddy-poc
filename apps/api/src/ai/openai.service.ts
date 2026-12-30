import {
  BadGatewayException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { count, startTimer } from '../log-words';

/** The only file that talks to OpenAI. Changing provider means changing this file. */
@Injectable()
export class OpenAiService {
  private readonly logger = new Logger('OpenAI');
  private client?: OpenAI;

  constructor(private readonly config: ConfigService) {}

  /** One vector per text, in the same order. */
  async embed(texts: string[]): Promise<number[][]> {
    const model = this.config.getOrThrow<string>('OPENAI_EMBEDDING_MODEL');
    const took = startTimer();
    const response = await this.call((client) =>
      client.embeddings.create({
        model,
        input: texts,
        dimensions: 1536,
      }),
    );
    this.logger.log(
      `${model} turned ${count(texts.length, 'text')} into numbers in ${took()}. Bill: ${count(response.usage.total_tokens, 'token')}.`,
    );
    return response.data.map((item) => item.embedding);
  }

  async complete(system: string, user: string): Promise<string> {
    const model = this.config.getOrThrow<string>('OPENAI_CHAT_MODEL');
    const took = startTimer();
    const response = await this.call((client) =>
      client.chat.completions.create({
        model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
    );
    this.logger.log(
      `${model} ne ${took()} vichar kela. Bill: ${count(response.usage?.prompt_tokens ?? 0, 'token')} to read, ${count(response.usage?.completion_tokens ?? 0, 'token')} to write.`,
    );
    return response.choices[0]?.message.content?.trim() ?? '';
  }

  /** Turns OpenAI's errors into messages the screen can show. */
  private async call<T>(request: (client: OpenAI) => Promise<T>): Promise<T> {
    const client = this.getClient();
    try {
      return await request(client);
    } catch (error) {
      if (error instanceof OpenAI.AuthenticationError) {
        throw new BadGatewayException(
          'OpenAI rejected the API key. Check OPENAI_API_KEY in .env.',
        );
      }
      if (error instanceof OpenAI.APIError) {
        throw new BadGatewayException(`OpenAI: ${error.message}`);
      }
      throw error;
    }
  }

  /** Created on first use, so the app starts without a key. */
  private getClient(): OpenAI {
    if (!this.client) {
      const apiKey = this.config.get<string>('OPENAI_API_KEY');
      if (!apiKey) {
        throw new ServiceUnavailableException(
          'No OpenAI key yet. Add OPENAI_API_KEY to .env and restart.',
        );
      }
      this.client = new OpenAI({ apiKey });
    }
    return this.client;
  }
}
