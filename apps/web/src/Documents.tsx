import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { DocumentDto } from '@buddy/contracts';
import { useRef } from 'react';
import { deleteDocument, uploadDocument } from './api';

export const isProcessing = ({ status }: DocumentDto) =>
  status !== 'READY' && status !== 'FAILED';

interface Props {
  documents: DocumentDto[];
  loadError?: string;
}

export function Documents({ documents, loadError }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['documents'] });

  const upload = useMutation({
    mutationFn: uploadDocument,
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: deleteDocument,
    onSettled: refresh,
  });
  const error = loadError ?? upload.error?.message ?? remove.error?.message;

  return (
    <aside className="flex shrink-0 flex-col gap-6 p-6 md:w-80 md:overflow-y-auto">
      <h1 className="text-2xl leading-tight font-bold [font-stretch:115%]">
        Company Buddy
      </h1>

      <div>
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={upload.isPending}
          className="w-full cursor-pointer rounded-lg bg-ink px-4 py-2.5 font-semibold text-paper hover:bg-ink/90 disabled:opacity-60"
        >
          {upload.isPending ? 'Uploading…' : 'Upload a document'}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".pdf,.docx,.txt,.md"
          aria-label="Document file"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) upload.mutate(file);
            event.target.value = ''; // so the same file can be chosen again
          }}
        />
        <p className="mt-2 text-sm text-muted">
          PDF, Word, text or Markdown, up to 20 MB
        </p>
        {error && (
          <p role="alert" className="mt-2 text-sm font-medium text-alert">
            {error}
          </p>
        )}
      </div>

      <ul className="flex flex-col divide-y divide-line">
        {documents.map((document) => (
          <li key={document.id} className="py-3">
            <div className="flex items-start justify-between gap-3">
              <span className="min-w-0 font-semibold break-words">
                {document.name}
              </span>
              <button
                type="button"
                onClick={() => remove.mutate(document.id)}
                aria-label={`Remove ${document.name}`}
                className="cursor-pointer text-sm text-muted underline-offset-2 hover:text-alert hover:underline"
              >
                Remove
              </button>
            </div>
            <DocumentStatus document={document} />
          </li>
        ))}
      </ul>
    </aside>
  );
}

function DocumentStatus({ document }: { document: DocumentDto }) {
  const { status, pageCount, chunkCount, embeddedCount, error } = document;

  if (status === 'FAILED') {
    return <p className="text-sm text-alert">{error}</p>;
  }
  if (status === 'READY') {
    const pages = pageCount ? `${count(pageCount, 'page')}, ` : '';
    return (
      <p className="text-sm text-muted">
        Ready: {pages}
        {count(chunkCount, 'passage')}
      </p>
    );
  }
  const step = {
    PARSING: 'Reading the text',
    CHUNKING: 'Splitting into passages',
    EMBEDDING: `Indexing ${embeddedCount} of ${chunkCount} passages`,
  }[status];
  return (
    <p role="status" className="text-sm text-muted">
      {step}…
    </p>
  );
}

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;
