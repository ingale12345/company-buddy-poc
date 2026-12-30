import { useMutation } from '@tanstack/react-query';
import type { AnswerDto } from '@buddy/contracts';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Answer } from './Answer';
import { ask } from './api';

interface Turn {
  question: string;
  answer?: AnswerDto;
  error?: string;
}

export function Chat({ hasReadyDocument }: { hasReadyDocument: boolean }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const lastTurn = useRef<HTMLLIElement>(null);

  const completeLastTurn = (result: Partial<Turn>) =>
    setTurns((all) =>
      all.map((turn, i) =>
        i === all.length - 1 ? { ...turn, ...result } : turn,
      ),
    );
  const askQuestion = useMutation({
    mutationFn: ask,
    onSuccess: (answer) => completeLastTurn({ answer }),
    onError: (error) => completeLastTurn({ error: error.message }),
  });

  useEffect(() => {
    lastTurn.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [turns]);

  const canAsk =
    hasReadyDocument && !askQuestion.isPending && draft.trim() !== '';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!canAsk) return;
    const question = draft.trim();
    setTurns((all) => [...all, { question }]);
    setDraft('');
    askQuestion.mutate(question);
  };

  return (
    <main className="flex min-w-0 flex-1 flex-col bg-paper md:my-3 md:mr-3 md:rounded-2xl">
      <div className="flex-1 px-6 py-8 md:overflow-y-auto">
        {turns.length === 0 ? (
          <p className="mx-auto max-w-2xl text-2xl leading-snug font-medium">
            {hasReadyDocument
              ? 'Ask anything your documents can answer. Every answer shows the passage it came from.'
              : 'Upload a document, then ask questions about it here.'}
          </p>
        ) : (
          <ol className="mx-auto flex max-w-2xl flex-col gap-10">
            {turns.map((turn, i) => (
              <li
                key={i}
                ref={i === turns.length - 1 ? lastTurn : undefined}
                className="scroll-mt-4"
              >
                <h2 className="mb-3 text-xl leading-snug font-bold">
                  {turn.question}
                </h2>
                {turn.answer && <Answer answer={turn.answer} />}
                {turn.error && (
                  <p role="alert" className="font-medium text-alert">
                    {turn.error}
                  </p>
                )}
                {!turn.answer && !turn.error && (
                  <p role="status" className="text-muted">
                    Searching your documents…
                  </p>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>

      <form
        onSubmit={submit}
        className="sticky bottom-0 border-t border-line bg-paper px-6 py-4 md:rounded-b-2xl"
      >
        <div className="mx-auto flex max-w-2xl gap-3">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={1000}
            disabled={!hasReadyDocument}
            aria-label="Your question"
            placeholder={
              hasReadyDocument
                ? 'What is the notice period?'
                : 'Upload a document first'
            }
            className="min-w-0 flex-1 rounded-lg border border-line px-4 py-2.5 placeholder:text-muted disabled:bg-ground"
          />
          <button
            type="submit"
            disabled={!canAsk}
            className="cursor-pointer rounded-lg bg-ink px-6 py-2.5 font-semibold text-paper hover:bg-ink/90 disabled:cursor-default disabled:opacity-40"
          >
            Ask
          </button>
        </div>
      </form>
    </main>
  );
}
