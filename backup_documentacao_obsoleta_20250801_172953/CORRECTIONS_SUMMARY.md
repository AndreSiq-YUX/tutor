# Sumário das Correções e Status Atual

## 📋 Problema Inicial

O sistema RAG (Retrieval-Augmented Generation) estava com documentos presos no status "processing" por horas, apesar de o job `pg_cron` estar sendo executado a cada 5 minutos. O log da função `process-rag-embeddings` indicava um erro "fetch failed".

## 🔍 Análise da Causa Raiz

A análise revelou múltiplos problemas:

1.  **Timeout da Edge Function:** A função `process-rag-embeddings` (anteriormente referida como `manage-rag-documents` em alguns contextos) não possuía um timeout explícito na chamada `fetch` para a API da Jina. Edge Functions do Supabase têm um limite de execução de 2 segundos, e a ausência de um timeout fazia com que a função falhasse silenciosamente se a API externa demorasse a responder.
2.  **Configuração do `pg_cron`:** A tarefa agendada pelo `pg_cron` para chamar `process-rag-embeddings` poderia estar desatualizada ou mal configurada, ou em conflito com jobs existentes.
3.  **Dessincronização de Migrações do Supabase:** O histórico de migrações local e remoto estava dessincronizado, impedindo a aplicação de novas migrações e revelando erros em migrações antigas que não eram visíveis anteriormente. Esses erros incluíam:
    *   Conflitos de nomes de funções (`search_rag_documents`, `cleanup_old_embeddings`).
    *   Nomes de colunas incorretos (`title` vs `titulo`, `task_id` vs `task_name`, `created_at` vs `upload_date`, `testado_por`).
    *   Incompatibilidade de tipos de dados (`fallbacks` como `jsonb` recebendo `text[]`).

## ✅ Correções Implementadas (O que já foi feito)

Até o momento, as seguintes correções foram aplicadas:

1.  **Timeout na Edge Function `process-rag-embeddings`:**
    *   Adicionado um `AbortController` com um timeout de 1.9 segundos (e posteriormente ajustado para 30 segundos) à chamada `fetch` para a API da Jina no arquivo `supabase/functions/process-rag-embeddings/index.ts`. Isso garante que a função aborte a requisição antes de atingir o limite de execução da plataforma.
    *   **Status:** ✅ Implementado e deployado.

2.  **Reset do Job `pg_cron`:**
    *   Criado um novo arquivo de migração (`supabase/migrations/20250801120000_reset_cron_job.sql`) para remover qualquer job `pg_cron` existente para `process-rag-embeddings` e recriá-lo com a configuração correta, garantindo que a função seja chamada a cada 5 minutos.
    *   **Status:** ✅ Migração criada, mas ainda não aplicada com sucesso devido a erros anteriores.

3.  **Reparo do Histórico de Migrações:**
    *   Executado `supabase migration repair --status reverted <lista_de_migracoes>` para sincronizar o histórico de migrações local e remoto, permitindo que as migrações fossem processadas.
    *   **Status:** ✅ Concluído.

4.  **Correções no arquivo `20250106_jina_v4_embeddings.sql`:**
    *   Renomeado o parâmetro `content_type` para `p_content_type` na função `group_document_chunks` para resolver ambiguidade.
    *   Adicionado `DROP FUNCTION IF EXISTS` antes de `CREATE OR REPLACE FUNCTION` para `search_rag_documents` e `cleanup_old_embeddings` para evitar erros de nome de função não exclusivo.
    *   Substituídas todas as ocorrências da coluna `title` por `titulo` nas funções `search_rag_documents`, `hybrid_search_rag_documents`, `group_document_chunks`, `get_embedding_statistics` e no índice `idx_rag_knowledge_base_title_content_type`.
    *   Substituída a coluna `created_at` por `upload_date` no índice `idx_rag_knowledge_base_created_at`.
    *   **Status:** ✅ Todas as correções neste arquivo foram aplicadas.

5.  **Correções no arquivo `20250113_model_config_tables.sql`:**
    *   Removidos os índices `idx_model_test_logs_task_name` e `idx_model_test_logs_modelo` que referenciavam colunas inexistentes.
    *   Removida a política de segurança `Users can view model test logs` que referenciava uma coluna inexistente (`testado_por`).
    *   **Status:** ✅ A maioria das correções neste arquivo foi aplicada.

## 🚧 Status Atual e Próximos Passos (Onde está e o que falta)

Atualmente, estamos tentando aplicar as migrações novamente, mas ainda estamos enfrentando um erro no arquivo `20250113_model_config_tables.sql` relacionado à coluna `fallbacks` na tabela `llm_routing_profiles`.

**Erro Atual:** `column "fallbacks" is of type jsonb but expression is of type text[]`

**Próximos Passos:**

1.  **Corrigir `20250113_model_config_tables.sql`:**
    *   Converter os arrays de texto (`text[]`) para `jsonb` usando `to_jsonb(ARRAY[...])` nas instruções `INSERT` para a coluna `fallbacks` na tabela `llm_routing_profiles`.
2.  **Reaplicar Migrações:** Após a correção, tentar novamente `supabase db push --linked`.
3.  **Verificar `pg_cron`:** Uma vez que todas as migrações sejam aplicadas com sucesso, verificar se o job `pg_cron` está funcionando conforme o esperado e se os documentos estão sendo processados.
4.  **Testes de Ponta a Ponta:** Realizar testes completos para garantir que o fluxo RAG assíncrono esteja totalmente funcional.
