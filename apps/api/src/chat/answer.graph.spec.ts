import { Logger } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { buildAnswerGraph, type Passage } from './answer.graph';

Logger.overrideLogger(false);

const passage: Passage = {
  documentName: 'handbook.pdf',
  page: 4,
  content: 'The notice period is 60 days.',
  similarity: 0.8,
};

const run = async (passages: Passage[], reply: string) => {
  const complete = vi.fn().mockResolvedValue(reply);
  const graph = buildAnswerGraph({ search: async () => passages, complete });
  const { answer } = await graph.invoke({ question: 'Notice period?' });
  return { answer, complete };
};

describe('answer graph', () => {
  it('answers from the passages and gives the model their source', async () => {
    const { answer, complete } = await run([passage], '60 days [1].');

    expect(answer).toBe('60 days [1].');
    const prompt = complete.mock.calls[0][1];
    expect(prompt).toContain('[1] handbook.pdf, page 4');
    expect(prompt).toContain('Question: Notice period?');
  });

  it('does not call the model when nothing was found', async () => {
    const { answer, complete } = await run([], 'unused');

    expect(answer).toBeNull();
    expect(complete).not.toHaveBeenCalled();
  });

  it.each([
    ['the model says it is not there', 'NOT_FOUND'],
    ['the reply cites nothing', 'It is usually 30 days.'],
    ['the reply cites a passage that does not exist', '30 days [7].'],
    ['the reply is empty', ''],
  ])('gives no answer when %s', async (_, reply) => {
    expect((await run([passage], reply)).answer).toBeNull();
  });

  it('splits grouped citations', async () => {
    const { answer } = await run([passage, passage], '60 days [1, 2].');
    expect(answer).toBe('60 days [1][2].');
  });
});
