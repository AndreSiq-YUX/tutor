# Edge Functions — produção (Tutor1000)

Funções que o repositório mantém e que devem existir no projeto Supabase.

## Correção e pipeline

- `execute-pipeline`
- `analyze-c1`, `analyze-c2-c3`, `analyze-c4`, `analyze-c5`
- `generate-synthesis`
- `corrigir-redacao`
- `get-proactive-repertoire`, `get-reactive-sources`
- `ocr`

## Chat (aluno)

- `aluno-chat`
- `update-chat-summary`

## RAG

- `rag-search`
- `upload-rag-document`, `upload-rag-async`
- `process-rag-embeddings`
- `manage-rag-documents`
- `rag-analytics`
- `jina-embeddings`, `jina-simple`

## Utilitários

- `cache-manager`
- `test-chat` (apenas desenvolvimento; pode remover em produção estrita)

## Removidas / não usar (legado de testes)

Scripts de limpeza: `scripts/cleanup-test-edge-functions.ps1`

Exemplos: `test-jina-*`, `upload-simple-with-jina`, `aluno-chat-debug`, `tutor-virtual`, `upload-rag-document-debug`, etc.
