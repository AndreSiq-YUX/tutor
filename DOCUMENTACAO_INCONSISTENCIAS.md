# 🔎 Relatório de Inconsistências – Tutor1000
Data: 04/08/2025

Este documento lista divergências identificadas entre o código (Edge Functions), migrações SQL e a documentação. Cada item traz a origem, impacto e recomendação. Atualizado após a Fase 2: ajustes em upload-rag-async, process-rag-embeddings, rag-search e normalização pós get_task_routing no execute-pipeline.

## 1) rag_knowledge_base: nomes de colunas divergentes
- Onde apareceu:
  - Migração 20250715140003_create_rag_knowledge_base_table.sql define colunas: title, content.
  - Edge Function upload-rag-async/index.ts passou a inserir: titulo, texto, processing_status = 'pending' (Fase 2).
- Problema:
  - Divergência de nomes: title vs titulo, content vs texto. Extensão 20250716_005 mantém defaults de processing_status em 'active'.
- Impacto:
  - Inserts/consultas podem falhar se dependerem estritamente de um único naming; ambiguidade atrapalha BI.
- Mitigação aplicada (Fase 2):
  - rag-search agora aceita ambas variantes e normaliza para doc.titulo/doc.texto antes do uso.
  - upload-rag-async força status inicial 'pending' e metadados consistentes de embeddings.
- Recomendação (padronização definitiva):
  - Padronizar no banco: title (text), content (text) e processing_status com enum: ('pending','processing','completed','failed','inactive','reprocessing','error'), default 'pending'.
  - Ajustar RPC rag_search para alias: SELECT title as titulo, content as texto, se mantiver o naming no código.
  - Migrar dados legados e remover dependências de campos não padronizados.

## 2) RPCs ausentes nas migrações
- Onde apareceu:
  - Código usa rpc('rag_search') em aluno-chat e rag-search.
  - Código usa rpc('get_task_routing') em execute-pipeline.
- Problema:
  - Não há migrações que criem essas RPCs.
- Impacto:
  - Execução em produção falhará se RPCs não existirem.
- Mitigação aplicada (Fase 2):
  - execute-pipeline adicionou normalização defensiva via coalesce após get_task_routing (temperature, max_tokens, fallbacks, model_id), reduzindo quebras por campo ausente.
- Recomendação:
  - Criar migrações SQL com SECURITY DEFINER para:
    - rag_search(query_embedding float8[], similarity_threshold numeric, match_count int, ...) retornando id, e alias consistentes: title as titulo, content as texto (ou padronizar o código para title/content).
    - get_task_routing(p_task_id text) garantindo todos os campos esperados e valores default no SQL, mantendo a assinatura estável.

## 3) llm_prompts: migração não encontrada
- Onde apareceu:
  - Código usa tabela llm_prompts em aluno-chat e execute-pipeline.
- Problema:
  - Não há migração correspondente (apenas referência indireta).
- Impacto:
  - Funções que dependem do prompt_template e status falharão.
- Recomendação:
  - Criar migração da tabela llm_prompts com colunas:
    - id uuid PK, task_id text, nome text, descricao text, prompt_template text NOT NULL,
    - status text ('ativo','inativo','rascunho') default 'ativo',
    - parametros jsonb, criado_em/atualizado_em timestamptz,
    - índices em (task_id, status).
  - Habilitar RLS com políticas somente admin para CRUD; leitura controlada.

## 4) Seed com vírgula duplicada em llm_routing_profiles
- Onde apareceu:
  - 20250113_model_config_tables.sql contém em INSERT seed: linha 'ia_chat' com `...), true),,`
- Problema:
  - Sintaxe SQL inválida no seed (',,').
- Impacto:
  - Seed pode falhar silenciosamente dependendo do executor; inconsistência entre ambientes.
- Recomendação:
  - Corrigir migração seed e reaplicar somente seed ou criar migração de fix para reinsert/upsert.

## 5) execute-pipeline: campos não existentes em pipeline_executions
- Onde apareceu:
  - execute-pipeline/index.ts insere em pipeline_executions { modelo_principal: 'multi-llm-v3' }.
  - Migração pipeline_executions não possui coluna modelo_principal.
- Impacto:
  - Insert falha ou ignora a coluna, quebrando tracking.
- Recomendação:
  - Adicionar coluna modelo_principal text em pipeline_executions via migração OU remover o campo do insert e documentar modelo nas steps/models_used.

## 6) aluno-chat: uso de llm_prompts.status = 'ativo'
- Onde apareceu:
  - aluno-chat busca prompt em llm_prompts (não criada), com status 'ativo'.
- Problema:
  - Mesmo item 3. Sem tabela, falha. Além disso, o código não tem fallback robusto caso a query retorne 0 linhas (lança erro).
- Recomendação:
  - Criar tabela; manter fallback local (já existe um prompt padrão). Garantir try/catch com fallback consistente (já há).

## 7) rag-search: dependência de função Edge 'jina-embeddings'
- Onde apareceu:
  - rag-search invoca supabase.functions.invoke('jina-embeddings').
- Problema:
  - A função existe no repo, mas é preciso garantir deployment e assinatura (permissões).
- Impacto:
  - Falha de geração de embedding para a query → RAG sem contexto.
- Recomendação:
  - Garantir deploy da Edge Function 'jina-embeddings' e variáveis/API key 'jina' em api_keys_config(ativo=true).
  - Documentar latência e timeouts.

## 8) process-rag-embeddings: modelo e dimensões
- Onde apareceu:
  - Código agora padronizado para 'jina-embeddings-v4' e dimensão 1536 (Fase 2).
  - Migrações já definem embedding VECTOR(1536) e índices ivfflat compatíveis.
- Impacto:
  - Alinhado. Risco residual com dados legados em 1024 se existirem.
- Recomendação:
  - Verificar e migrar registros antigos com dimensão 1024 (reprocessar embeddings).
  - Assegurar que quaisquer referências a modelos v3/1024 foram removidas das funções e seeds.

## 9) Campos esperados no frontend vs DB
- Onde apareceu:
  - Frontend páginas aluno/admin usam tabelas como essays, essay_corrections, llm_prompts, llm_routing_profiles.
- Problema:
  - Nem todas as tabelas estão garantidas por migrações na pasta atual (essays/essay_corrections migrações não foram listadas aqui, embora existam nas raízes antigas).
- Impacto:
  - Quebra de telas ou consultas.
- Recomendação:
  - Consolidar migrações de essays e essay_corrections no conjunto supabase/migrations (há arquivos SQL na raiz como create-essay-corrections-table.sql na versão antiga). Converter e aplicar sob o diretório de migrações do Supabase.

## 10) upload-rag-async: RLS e user_id
- Onde apareceu:
  - upload-rag-async seta uploaded_by com UUID fixo quando não informado.
- Problema:
  - Em produção, ideal é usar o usuário autenticado (JWT) ou service role com registro confiável.
- Impacto:
  - Auditoria e ownership incorretos.
- Recomendação:
  - Extrair user_id do JWT (req.headers Authorization Bearer) via supabase auth.getUser() quando possível. Caso service role, aceitar uploaded_by no payload e validar.

## 11) RLS ausente em diversas tabelas novas
- Onde apareceu:
  - pipeline_executions, pipeline_steps, rag_knowledge_base, rag_queries, rag_file_processing, student_chat_summary, chat_message_embeddings.
- Problema:
  - Sem RLS, risco de exposição de dados entre usuários.
- Recomendação:
  - Habilitar RLS e criar policies mínimas:
    - Owner SELECT/INSERT/UPDATE (auth.uid() = user_id ou via relacionamento)
    - Admin full access
    - Funções administrativas SECURITY DEFINER para consultas agregadas/analytics

## 12) Nomenclatura title/content vs titulo/texto
- Onde apareceu:
  - Divergência em rag_knowledge_base; rag-search passou a normalizar saída para doc.titulo/doc.texto (Fase 2).
- Estado atual:
  - Mitigado no código para consumo/retorno.
- Recomendação:
  - Padrão no banco: title, content. Ajustar RPC para alias (title as titulo, content as texto) enquanto o código ainda esperar titulo/texto; opcionalmente, padronizar o código totalmente para title/content após a migração.

## 13) Seeds e dados de configuração
- Onde apareceu:
  - Falta de seed consistente para llm_prompts (ex.: 'ia_chat', 'sintese_final', 'correcao_c1' etc.)
- Impacto:
  - Primeiro deploy sem prompts/modelos válidos.
- Recomendação:
  - Criar migração de seed para llm_prompts e revisar seed de llm_routing_profiles.

---

## 14) Normalização pós get_task_routing no execute-pipeline (novo)
- Onde apareceu:
  - execute-pipeline agora faz coalesce de temperature, max_tokens, fallbacks e model_id após chamar a RPC.
- Impacto:
  - Mitiga falhas quando a RPC não retorna algum campo; mantém compatibilidade com a assinatura atual.
- Recomendação:
  - Manter a RPC simples e estável; documentar os defaults aplicados na Edge Function. Opcional: mover defaults para a própria função SQL para consistência cross-cliente.

## 15) Upload RAG: status inicial e metadados de embeddings (novo)
- Onde apareceu:
  - upload-rag-async passou a inserir processing_status='pending' e a forçar embedding_model='jina-embeddings-v4', embedding_dimensions=1536.
- Impacto:
  - Fluxo assíncrono claro e uniforme; reduz inconsistência com a extensão que usava default 'active'.
- Recomendação:
  - Se optar por padronizar no banco, ajustar default da coluna processing_status para 'pending' e remover qualquer campo redundante (ex.: is_active).

## Ações Recomendadas (prioritárias)

1. Padronização rag_knowledge_base:
   - Padronizar colunas para title, content; definir processing_status enum com default 'pending'; remover is_active ou formalizar em migração se necessário.
   - Ajustar RPC rag_search para retornar alias (title as titulo, content as texto) enquanto o código usar titulo/texto; planejar migração do código para title/content após a padronização.

2. Criar migrações para:
   - RPC rag_search e get_task_routing (SECURITY DEFINER) com assinaturas estáveis e defaults no SQL.
   - Tabela llm_prompts (com índices, seed mínimo e RLS).
   - Ajuste pipeline_executions (adicionar modelo_principal OU remover o uso no código e consolidar em models_used).

3. Seeds:
   - Corrigir vírgula duplicada em llm_routing_profiles e adicionar seed llm_prompts.

4. RLS:
   - Habilitar em pipeline_*, rag_*, chat_*_summary, chat_message_embeddings e criar policies de owner e admin.

5. Embeddings:
   - Confirmar que todos os índices/EXTENSÕES estão em 1536; reprocessar embeddings legados 1024.

6. Autenticação/ownership:
   - Garantir extração de user_id via JWT em upload-rag-async (remover UUID fixo); validar ownership/permite service role quando aplicável.

7. Observabilidade:
   - Garantir logs de erro com error_details em process-rag-embeddings e propagação para rag_file_processing; auditar métricas de latência/erros no pipeline RAG.
