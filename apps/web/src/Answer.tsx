import type { AnswerDto, SourceDto } from '@buddy/contracts';
import { useState } from 'react';

export function Answer({ answer: { answer, sources } }: { answer: AnswerDto }) {
  const [selected, setSelected] = useState<number>();
  const cited = sources.filter((source) => source.cited);
  const others = sources.filter((source) => !source.cited);

  return (
    <div className="flex flex-col gap-4">
      <p className="whitespace-pre-line">
        {answer === null
          ? 'I couldn’t find this in the uploaded documents.'
          : withCitations(answer, sources, setSelected)}
      </p>

      {cited.length > 0 && (
        <ul className="flex flex-col gap-2" aria-label="Sources">
          {cited.map((source) => (
            <Passage
              key={source.n}
              source={source}
              highlighted={source.n === selected}
            />
          ))}
        </ul>
      )}

      {others.length > 0 && (
        <details className="text-sm text-muted">
          <summary className="cursor-pointer">
            {others.length} {cited.length > 0 && 'other '}
            {others.length === 1 ? 'passage' : 'passages'} checked
          </summary>
          <ul className="mt-2 flex flex-col gap-2">
            {others.map((source) => (
              <Passage key={source.n} source={source} highlighted={false} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

/** Turns each [2] in the answer into a button that highlights passage 2. */
function withCitations(
  answer: string,
  sources: SourceDto[],
  onSelect: (n: number) => void,
) {
  return answer.split(/\[(\d+)\]/).map((part, i) => {
    if (i % 2 === 0) return part;
    const n = Number(part);
    if (!sources.some((source) => source.n === n)) return null;
    return (
      <button
        key={i}
        type="button"
        onClick={() => onSelect(n)}
        aria-label={`Show source ${n}`}
        className="mx-0.5 cursor-pointer rounded-sm bg-marker px-1.5 text-sm font-semibold"
      >
        {n}
      </button>
    );
  });
}

function Passage({
  source,
  highlighted,
}: {
  source: SourceDto;
  highlighted: boolean;
}) {
  const { n, documentName, page, content, similarity } = source;
  return (
    <li
      ref={(element) => {
        if (highlighted) {
          element?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }}
      className="rounded-lg border border-line px-4 py-3 text-sm text-ink"
    >
      <p className="mb-1 flex justify-between gap-4 font-semibold">
        <span>
          {n}. {documentName}
          {page !== null && `, page ${page}`}
        </span>
        <span className="shrink-0 font-normal text-muted">
          {Math.round(similarity * 100)}% match
        </span>
      </p>
      <p className="max-h-40 overflow-y-auto whitespace-pre-line">
        <span
          className={`box-decoration-clone transition-colors ${highlighted ? 'bg-marker' : ''}`}
        >
          {content}
        </span>
      </p>
    </li>
  );
}
