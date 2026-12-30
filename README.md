# Company Buddy POC

Upload a document, ask questions about it, and get answers that show the page they came from.

Built with Nx, NestJS, React, Tailwind, Prisma and PostgreSQL, plus pgvector, LangGraph.js and OpenAI.

## Run it

You need Node 24 and Docker.

```bash
npm install
cp .env.example .env      # then add your OPENAI_API_KEY
npm run db:up             # PostgreSQL with pgvector, on port 5435
npm run db:migrate        # first time only
npm run dev               # web on http://localhost:4300, API on port 3100
```

Try it with `samples/employee-handbook.pdf` (a made-up company):

- What is the notice period?
- How much can I claim for a hotel in Pune?
- Can interns take earned leave?
- Who is the CEO? (not in the document, so it should say so)

## How it works

RAG (retrieval-augmented generation) means finding the right text first, then letting the model answer only from that text.

When you upload a document (`apps/api/src/documents`):

1. **Parse**: read the text, page by page (`parse.ts`).
2. **Chunk**: split it into passages of up to 800 characters that overlap slightly (`chunk.ts`).
3. **Embed**: OpenAI turns each passage into 1,536 numbers that stand for its meaning.
4. **Store**: save the passage and its numbers in PostgreSQL, in a pgvector column.

When you ask a question, a LangGraph graph runs these steps (`apps/api/src/chat/answer.graph.ts`):

```mermaid
flowchart LR
  Q[Question] --> R[retrieve]
  R -->|passages found| C[composeAnswer]
  R -->|nothing found| N[Not in the documents]
  C --> K[checkCitations]
  K -->|cites a passage| A[Answer with sources]
  K -->|no evidence| N
```

1. **retrieve**: embed the question the same way, then pgvector finds the 6 passages closest in meaning.
2. **composeAnswer**: the chat model gets those passages and the question, and must cite each passage it uses.
3. **checkCitations**: a reply that cites no passage is not shown. No evidence, no answer.

`apps/api/src/ai/openai.service.ts` is the only file that calls OpenAI. Document text and questions are sent there, so use only documents you are allowed to share.

## Watch it work

Every step prints a line in the terminal running `npm run dev`:

```
[Upload] "employee-handbook.pdf" aali (89 KB). Chala, baghuya yaat kay aahe.
[Upload] Chunk: cut into 7 passages. Kanda kapla, pan radlo nahi.
[Question] Navin prashna aala: "What is the notice period?"
[Question] retrieve: shodhla ani sapadla! 6 passages in 328 ms, closest in meaning first:
[Question]      [1] 59% match, employee-handbook.pdf, page 4
[OpenAI] gpt-6-luna ne 1.5 s vichar kela. Bill: 980 tokens to read, 42 tokens to write.
[Question] checkCitations: the answer cites [1]. Purava aahe, kaam fatte!
```

The logs include file names and questions, but never the text of a document.

## Known limits

- Ask in the language of the document. A Marathi question about an English document matches poorly (about 5%, against 59% for the same question in English), so the right passage can be missed.

## Not in the POC

The full design covers these: sign-in and per-document access rules, conversation memory (each question stands alone here), OCR for scanned files, keyword search and reranking next to vector search, background queues, voice, and meeting recordings.

## Checks

```bash
npm test
npm run typecheck
```
