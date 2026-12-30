import { useQuery } from '@tanstack/react-query';
import { listDocuments } from './api';
import { Chat } from './Chat';
import { Documents, isProcessing } from './Documents';

export function App() {
  const documents = useQuery({
    queryKey: ['documents'],
    queryFn: listDocuments,
    // Follow the progress of a file while one is being processed.
    refetchInterval: ({ state }) =>
      state.data?.some(isProcessing) ? 700 : false,
  });

  return (
    <div className="flex min-h-dvh flex-col md:h-dvh md:flex-row">
      <Documents
        documents={documents.data ?? []}
        loadError={documents.error?.message}
      />
      <Chat
        hasReadyDocument={
          documents.data?.some(({ status }) => status === 'READY') ?? false
        }
      />
    </div>
  );
}
