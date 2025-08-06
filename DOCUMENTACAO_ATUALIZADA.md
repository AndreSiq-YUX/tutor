# 📚 Documentação Completa Atualizada - Tutor1000

Versão: 2.1.0
Data: 04/08/2025
Status: Atualizada após Fase 2 (Edge Functions e normalização pós get_task_routing)

Resumo
Esta documentação consolida a arquitetura funcional do Tutor1000, descrevendo banco de dados (tabelas, colunas, tipos e permissões), Edge Functions, fluxos ponta-a-ponta (Chat, Correção, RAG) e mapeamento com o frontend. Ao final, há instruções rápidas de deploy/ambiente. Um relatório de inconsistências complementa este arquivo. Esta versão incorpora os ajustes da Fase 2: padronização do pipeline RAG para Jina v4 (1536), normalização defensiva em get_task_routing e tolerância a variantes de nomes de campos (title/content vs titulo/texto).

1) Visão Geral
A plataforma Tutor1000 é um SaaS educacional para correção automática de redações ENEM. Combina:
- Pipeline Multi-LLM
- RAG (Retrieval-Augmented Generation) com pgvector e Jina Embeddings v4
- Tutor Virtual com memória híbrida (curto e longo prazo)
- Gestão de custos e limites por usuário
- Painéis administrativos e fluxos de pagamento

Stack
- Frontend: React, TypeScript, Vite, Tailwind CSS
- Backend: Supabase (Postgres, Auth, Storage, Edge Functions, pgvector)
- IA: OpenRouter (Claude, GPT, Gemini, DeepSeek etc.), Jina Embeddings v4
- Infra: Vercel (produção/staging), Supabase
- Pagamento: Mercado Pago

2) Banco de Dados (Tabelas, Colunas, Tipos, Permissões)
As definições abaixo são derivadas de migrações em supabase/migrations. Onde a migração não exibe RLS explicitamente, mantemos como “RLS: não especificado nesta migração” e apontamos permissões recomendadas.

2.1 Usuários e Assinaturas

users (Auth) / users_view (view recomendada)
- Tabela do Supabase Auth (não versionada aqui). Recomenda-se expor dados via view users_view com as colunas:
  - id (uuid)
  - email (text)
  - role (text: 'aluno' | 'professor' | 'admin')
  - full_name (text)
  - avatar_url (text)
  - created_at, updated_at (timestamptz)
RLS: gerenciado pelo Supabase Auth.

user_profiles (se aplicável no projeto)
- id uuid PK
- user_id uuid FK -> users(id) on delete cascade
- full_name text
- avatar_url text
- bio text
- preferences jsonb default '{}'
- created_at, updated_at timestamptz default now()
RLS: recomendado habilitar e permitir o próprio usuário (auth.uid() = user_id).

subscription_plans
- Definição não visível nas migrações listadas; plano recomendado:
  - id uuid PK
  - name text
  - description text
  - price numeric(10,2), currency text
  - interval text ('month'|'year')
  - features jsonb, limits jsonb (e.g. {"corrections_limit":100, "chat_messages_limit":1000})
  - is_active boolean
  - created_at timestamptz
RLS: leitura pública (se exibir planos), modificação apenas admin.

user_subscriptions
- Extensão via payments inclui colunas mp_subscription_id, mp_preapproval_id, payment_attempt_id
- RLS: não especificado na migração atual; recomendado:
  - SELECT/INSERT/UPDATE para owner (auth.uid() = user_id)
  - SELECT para admin

2.2 Pagamentos (Mercado Pago) – 20250115_payment_system.sql
payment_attempts
- id uuid PK
- user_id uuid FK -> users(id) on delete cascade
- plan_id uuid FK -> subscription_plans(id) on delete restrict
- amount numeric(10,2)
- currency varchar(3) default 'BRL'
- external_reference varchar(255) unique
- status varchar(50) ('pending','approved','rejected','cancelled','refunded')
- preference_id, payment_id varchar(255)
- metadata jsonb
- created_at, updated_at timestamptz default now()
RLS (definido na migração):
- Users can view/insert own rows (auth.uid() = user_id)
- Admins can view/update all

payment_transactions
- id uuid PK
- payment_attempt_id uuid FK -> payment_attempts(id) on delete cascade
- mp_payment_id varchar(255) NOT NULL
- mp_payment_type, mp_payment_method varchar(50)
- mp_status, mp_status_detail
- transaction_amount, net_amount, fee_amount numeric(10,2)
- payer_id, payer_email, payer_name varchar(255)
- date_created, date_approved, date_last_updated timestamptz
- raw_data jsonb
- created_at, updated_at timestamptz
RLS (definido):
- Users can view own via join payment_attempts
- Admins can view all
- System can insert/update

webhook_logs
- id uuid PK
- source varchar(50)
- type varchar(100)
- data jsonb
- processed boolean
- processed_at timestamptz
- error_message text
- created_at timestamptz
RLS (definido):
- Only admins can view
- System can insert/update

process_payment_webhook(jsonb) – função de processamento de webhook (comentada na migração).

2.3 Configuração de IA – 20250113_model_config_tables.sql
api_keys_config
- id uuid PK
- servico text ('openrouter','perplexity','openai','google')
- nome text
- api_key text
- descricao text
- ativo boolean
- criado_em, atualizado_em timestamptz
RLS: ENABLE RLS; política “Admins can manage API keys”.

llm_routing_profiles
- id uuid PK
- task_id text unique
- model_id text
- nome text
- temperature numeric(3,2) default 0.7
- max_tokens int default 2048
- fallbacks text[] default '{}'
- ativo boolean
- parametros_extras jsonb default '{}'
- criado_em, atualizado_em timestamptz
RLS: ENABLE RLS; política “Admins can manage model configs”.
OBS: Inserções seed incluem task_ids (ex.: 'ia_chat', 'fase1_proativa', 'correcao_c1', etc.). Notamos um trailing comma duplo na migração original na linha de seed para 'ia_chat'. Recomenda-se revisar/rodar fixa (detalhes no relatório de inconsistências).

model_test_logs
- id uuid PK
- task_name text
- modelo text
- success boolean
- latencia int
- tokens_usados int
- custo_estimado numeric(10,6)
- erro text
- resposta_preview text
- parametros_teste jsonb
- testado_por uuid ref auth.users(id)
- criado_em timestamptz
RLS: ENABLE RLS; “Authenticated users can create test logs”.

llm_prompts (referenciada por código; migração específica não está listada aqui)
Campos esperados (com base no uso de código):
- id uuid PK
- task_id text
- prompt_template text
- status text ('ativo', etc.)
- parametros jsonb (ex.: { temperatura, max_tokens })
RLS: recomendado apenas admin para CRUD, leitura ampla.

2.4 Pipeline e RAG – 20250715.. e 20250716..
pipeline_executions – 20250715140001
- id uuid PK
- essay_id uuid FK -> essays(id) on delete set null
- user_id uuid FK -> users(id) on delete set null
- status text ('running','completed','failed','partial')
- phase1_completed, phase2_completed, phase3_triggered, phase3_completed boolean
- total_time_ms int
- total_cost_usd numeric(10,6)
- models_used jsonb
- cache_hits int default 0
- fallbacks_triggered int default 0
- created_at timestamptz default now()
- completed_at timestamptz
RLS: não especificado na migração.

pipeline_steps – 20250715140002
- id uuid PK
- pipeline_execution_id uuid FK -> pipeline_executions(id) on delete cascade
- step_name text (C1, C4, C2_C3, C5, synthesis etc.)
- model_used text
- rag_context jsonb
- input_text text
- output_result jsonb
- confidence_score numeric(3,2)
- execution_time_ms int
- cost_usd numeric(10,6)
- cache_used boolean
- fallback_triggered boolean
- error_message text
- created_at timestamptz default now()
RLS: não especificado.

rag_knowledge_base – 20250715140003 + extensão 20250716_005
- id uuid PK
- content_type text ('cartilha','redacao_modelo','guia_gramatical','repertorio' [+ 'exercicio','exemplo' conforme código])
- competencia text ('C1'..'C5','geral')
- title text not null
- content/texto text not null (verifique nomenclatura — ver inconsistências)
- metadata jsonb
- embedding vector(1536); index ivfflat (vector_cosine_ops)
- chunk_index int
- source_url text
- created_at, updated_at timestamptz default now()
Extensões (20250716_005):
- file_path text
- file_size int
- processing_status text default 'active' ('active','inactive','reprocessing','error')
- uploaded_by uuid ref users(id)
- upload_date timestamptz default now()
- last_accessed timestamptz
- access_count int default 0
- quality_score numeric(3,2) check [0..1]
- Índices em uploaded_by, processing_status, upload_date, quality_score e índice composto (content_type, competencia, processing_status, upload_date desc)
- Funções: update_rag_access_stats, calculate_quality_score, get_documents_by_quality, get_rag_statistics
- Trigger: trigger_rag_quality_score_update

rag_queries – 20250715140004
- id uuid PK
- query_text text
- user_id uuid FK -> users(id)
- results_count int
- response_time_ms int
- created_at timestamptz default now()
RLS: não especificado.

proactive_repertoire – 20250715140005
- tabela para cache de repertório proativo (não abrimos conteúdo; manter conforme migração)
RLS: não especificado.

pipeline_cache – 20250715140006
- tabela de cache de passos e similaridade (não abrimos conteúdo; manter conforme migração)

model_fallbacks – 20250715140007
- log/relacionamento de fallbacks entre modelos (não abrimos; manter conforme migração)

llm_routing_config – 20250715140008 + seed 09
- perfis de roteamento por tarefa (o projeto usa get_task_routing RPC)
- ver inconsistências sobre RPCs declaradas

student_chat_summary – 20250716_001
- id uuid PK
- user_id uuid not null FK -> users(id) on delete cascade unique
- summary_text text
- summary_embedding vector(384)
- conversation_count int default 0
- last_topics jsonb default '[]'
- updated_at, created_at timestamptz default now()
- Índices: embedding ivfflat, user_id, updated_at
- Trigger update updated_at

chat_message_embeddings – 20250716_002
- id uuid PK
- message_id uuid not null FK -> chat_messages(id) on delete cascade unique
- user_id uuid not null FK -> users(id) on delete cascade
- embedding vector(1536) not null; index ivfflat
- message_type text ('question','essay_draft','feedback_request','general')
- message_content text not null
- created_at timestamptz default now()
- Índices: user_id, message_type, created_at, composto (user_id,message_type,created_at desc)
- classify_message_type(content text) function

tutor_actions_log – 20250716_003
- (não abrimos conteúdo; manter conforme migração)

rag_file_processing – 20250716_004
Campos usados em upload-rag-async/process-rag-embeddings:
- id uuid PK
- file_name text not null
- file_path text not null
- file_size int not null
- mime_type text not null
- uploaded_by uuid not null FK -> users(id)
- status text default 'uploading' ('uploading','processing','completed','failed','cancelled')
- chunks_created int
- processing_time_ms int
- document_metadata jsonb default '{}'
- content_type text (mesmos valores da rag_knowledge_base)
- competencia text ('C1'..'C5','geral')
- tags text[] default '{}'
- error_details jsonb
- retry_count int default 0
- created_at timestamptz default now()
- started_at, completed_at timestamptz
- rag_document_ids uuid[] default '{}'

reset_cron_job – 20250801120000
- ajustes em pg_cron (não detalhamos; consultar migração).

2.5 RLS – Recomendações Gerais
Para tabelas sensíveis (essays, essay_corrections, chat_sessions, chat_messages, embeddings, pipeline_executions/steps, rag_*):
- Habilitar RLS
- Permitir SELECT/INSERT/UPDATE somente do owner (auth.uid() = user_id) e admins
- Operações de serviço (Edge Functions) devem usar service role ou SECURITY DEFINER em RPCs

3) Edge Functions (Supabase)
Local: supabase/functions

Principais (ativas no repo):
- aluno-chat/index.ts
  - Tutor virtual, usa llm_prompts (task_id ia_chat), llm_routing_profiles, api_keys_config (openrouter), tracker de custos, salva mensagens em chat_*; utiliza rag_search RPC em searchRAGContext.
- execute-pipeline/index.ts
  - Orquestra correção (C1..C5 + síntese), usa RPC get_task_routing, llm_prompts, logs de custos via tracker, salva em essay_corrections, atualiza essays.status, cria pipeline_executions/steps via tracking (request metadata).
- rag-search/index.ts
  - Gera embedding (invoca 'jina-embeddings'), busca via rpc rag_search (por embedding e limiares), chama LLM (openrouter) para resposta final com contexto, registra uso/custos.
  - Atualização Fase 2: adicionada lógica de fallback para aceitar retorno com campos title/content ou titulo/texto. Antes do uso, normaliza para doc.titulo e doc.texto.
- process-rag-embeddings/index.ts
  - Processa documentos pending em rag_knowledge_base e/ou jobs de rag_file_processing; busca JINA API key em api_keys_config(servico='jina'), atualiza processing_status, embedding e metadados.
  - Atualização Fase 2: padronização para modelo 'jina-embeddings-v4' com validação de dimensão 1536, leitura de campos titulo/texto, e atualização de status: completed em sucesso; estrutura pronta para failed com error_details em caso de erro.
- upload-rag-async/index.ts
  - Valida entrada, salva documento (rag_knowledge_base) com status pending/active, registra job em rag_file_processing com metadados, responde imediatamente.
  - Atualização Fase 2: padronização de campos de documento na inserção para titulo e texto; processing_status inicial definido como 'pending'. Metadados de embeddings forçados: embedding_model='jina-embeddings-v4' e embedding_dimensions=1536.
- execute-pipeline/index.ts
  - Orquestra correção (C1..C5 + síntese), usa RPC get_task_routing, llm_prompts, logs de custos via tracker, salva em essay_corrections, atualiza essays.status, cria pipeline_executions/steps via tracking (request metadata).
  - Atualização Fase 2: sem alterar a assinatura SQL da RPC, adicionada normalização defensiva via coalesce após obter routing (temperature, max_tokens, fallbacks, model_id), mantendo compatibilidade com a função existente.
- jina-embeddings/index.ts
  - Função central de embeddings (não abrimos, mas é invocada por rag-search).
- ocr/index.ts
  - OCR com Jina Reader + fallback (conforme documentação de sucesso).
- manage-rag-documents/rag-analytics/generate-synthesis/analyze-c1/c2-c3/c4/c5/get-chat-messages/get-proactive-repertoire/get-reactive-sources/test-chat/update-chat-summary/jina-simple/upload-rag-document
  - Funções auxiliares presentes. Algumas podem ser administrativas (CRUD, analytics), ou usadas no fluxo (get-proactive/reac…).

Observação importante
- O código referencia RPCs: get_task_routing e rag_search. Ambas devem existir como funções SQL (não listadas nas migrações abertas aqui). Garantir que estão criadas e com SECURITY DEFINER e RLS adequado.

4) Fluxos Ponta-a-Ponta

4.1 Fluxo de Correção (execute-pipeline)
1. Frontend cria/usa essay (tabela essays)
2. Chama Edge Function execute-pipeline com redacao_id
3. Função valida limites (tracker), carrega prompts/modelos via DB
4. Chama modelos (via OpenRouter) por competência, com fallback
5. Registra custos/usage em tracker (api_usage_logs, user_limits_tracking — ver seção “monitoramento”; se ainda não existir, ver relatório)
6. Gera síntese
7. Salva em essay_corrections e atualiza essays.status='concluido'

4.2 Fluxo Tutor Virtual (aluno-chat)
1. Frontend envia mensagem com user_id (ou apenas load_history)
2. Função verifica limites, opcionalmente busca contexto RAG (rpc rag_search)
3. Chama modelo via OpenRouter (config ia_chat)
4. Registra custos/usage
5. Salva mensagens em chat_messages; atualiza chat_sessions
6. (opcional) update-chat-summary e embeddings para memória longa

4.3 Fluxo RAG (upload/process/search)
- Upload
  - Frontend extrai texto (PDF/DOCX) no cliente e chama upload-rag-async
  - Insere em rag_knowledge_base com campos titulo/texto e processing_status='pending'; registra job em rag_file_processing
- Process
  - process-rag-embeddings processa documentos/jobs com Jina v4 (1536), valida dimensão e atualiza status para 'completed' em sucesso; prepara 'failed' com error_details em erro
- Search
  - rag-search: gera embedding da query, chama rpc rag_search, aceita títulos/conteúdos como title/content ou titulo/texto e normaliza internamente para doc.titulo/doc.texto antes de montar o contexto e chamar o LLM

5) Mapeamento Frontend x Backend
Pastas relevantes: frontend/src/components/pages/
- Aluno
  - EnviarRedacao.tsx -> essays / execute-pipeline
  - Historico.tsx, DetalhesCorrecao.tsx -> essays, essay_corrections
  - ChatIA.tsx -> aluno-chat
  - Estatisticas.tsx -> consultas agregadas (preferir views/funcs SQL)
- Admin
  - EditorPrompts.tsx -> llm_prompts
  - Modelos.tsx -> llm_routing_profiles
  - RAGManagement.tsx -> upload-rag-async/manage-rag-documents/rag-analytics
  - Logs, CustosIA -> api_usage_logs (se existente) e métricas

6) Permissões e Segurança (RLS) – Recomendações
- Habilitar RLS nas tabelas de domínio do usuário (essays, essay_corrections, chat_*)
- Policies típicas:
  - SELECT: auth.uid() = user_id OR admin
  - INSERT/UPDATE/DELETE: auth.uid() = user_id
  - Funções administrativas com service role ou SECURITY DEFINER (rpc/getters) que validem o contexto
- Para api_keys_config, llm_routing_profiles, llm_prompts:
  - Apenas admin para CRUD; leitura restrita
- Funções RPC (rag_search, get_task_routing):
  - SECURITY DEFINER
  - Validação de parâmetros
  - CORS conforme necessário nas Edge Functions

7) Deploy, Ambiente e Variáveis
- Supabase
  - SUPABASE_URL
  - SUPABASE_SERVICE_ROLE_KEY
- OpenRouter
  - Chaves em api_keys_config(servico='openrouter', ativo=true)
- Jina
  - Chaves em api_keys_config(servico='jina', ativo=true)
- Frontend
  - Configure Vercel/variáveis locais em frontend/.env ou Supabase anon key (para chamadas públicas)
- Scripts
  - deploy-functions.ps1
  - deploy-rag-async.ps1
  - run-tests.ps1
- Migrações
  - Aplicar migrações da pasta supabase/migrations em ordem
- pgvector
  - Habilitado no projeto; índices ivfflat presentes

8) Observações de Consistência Importantes (resumo — detalhes no relatório)
- rag_knowledge_base: O código passou a aceitar/normalizar variações de nomenclatura (title/content vs titulo/texto) nos pontos de consumo (upload, search). Ainda é recomendado padronizar no banco para reduzir ambiguidade e facilitar BI.
- RPCs referenciados (rag_search, get_task_routing) devem existir e manter assinatura estável; o código agora normaliza valores faltantes do get_task_routing via coalesce, mitigando campos ausentes.
- Embeddings: process-rag-embeddings padronizado para Jina v4 (1536) e validação de dimensão; conferir índices pgvector existentes (já 1536) e revisar dados legados se houver.
- llm_prompts: tabelas referenciadas amplamente; garantir migração/seed e políticas RLS.
- Seeds em llm_routing_profiles: revisar a vírgula duplicada (',,') na linha de 'ia_chat'.

9) Histórico de Alterações
- 04/08/2025 (v2.1.0): Aplicados ajustes da Fase 2 nas Edge Functions:
  - upload-rag-async: titulo/texto; processing_status='pending'; metadados de embeddings fixados para Jina v4 (1536)
  - process-rag-embeddings: padronização para Jina v4 (1536), leitura titulo/texto, atualização de status completed/failed
  - rag-search: fallback para aceitar title/content e titulo/texto, normalizando para doc.titulo/doc.texto
  - execute-pipeline: normalização pós get_task_routing via coalesce (sem mudar SQL da RPC)
- 03/08/2025: Consolidação da documentação (versão 2.0.0), inclusão de tabelas novas (student_chat_summary, chat_message_embeddings, pipeline_*, rag_file_processing), descrição de fluxos e permissões recomendadas.
