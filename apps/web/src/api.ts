import type { AnswerDto, DocumentDto } from '@buddy/contracts';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, init);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    // Without a JSON body the reply came from the dev proxy, so the API is not running.
    throw new Error(
      body?.message ??
        'The server is not responding. Check that it is running.',
    );
  }
  return response.status === 204 ? (undefined as T) : response.json();
}

export const listDocuments = () => request<DocumentDto[]>('/documents');

export const uploadDocument = (file: File) => {
  const body = new FormData();
  body.append('file', file);
  return request<DocumentDto>('/documents', { method: 'POST', body });
};

export const deleteDocument = (id: string) =>
  request<void>(`/documents/${id}`, { method: 'DELETE' });

export const ask = (question: string) =>
  request<AnswerDto>('/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
  });
