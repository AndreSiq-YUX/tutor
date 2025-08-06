# Documento de Design

## Visão Geral

Este documento detalha o design técnico para implementação do Sistema de Tutor Virtual Avançado e Gestão RAG na plataforma Tutor1000. O sistema transformará o chat atual em um tutor inteligente com contexto holístico, memória híbrida e capacidades de ação autônoma, além de fornecer ferramentas completas de gestão da base de conhecimento.

## Arquitetura

### Arquitetura Geral do Sistema

```mermaid
graph TD
    A[Frontend React] --> B[Supabase Edge Functions]
    B --> C[aluno-chat Function]
    C --> D[Intention Router]
    C --> E[Context Builder]
    C --> F[Function Caller]
    
    E --> G[Memória Curto Prazo]
    E --> H[Memória Longo Prazo]
    E --> I[Histórico Redações]
    E --> J[Plano de Estudos]
    E --> K[Base RAG]
    
    F --> L[execute-pipeline]
    F --> M[add-study-activity]
    F --> N[search-rag-documents]
    
    O[Admin Interface] --> P[upload-rag-document]
    P --> Q[Content Extraction]
    Q --> R[Intelligent Chunking]
    R --> S[Jina Embeddings v4]
    S --> T[Vector Storage]
```

### Fluxo de Processamento do Tutor Virtual

```mermaid
sequenceDiagram
    participant U as Usuário
    participant F as Frontend
    participant AC as aluno-chat
    participant IR as Intention Router
    participant CB as Context Builder
    participant FC as Function Caller
    participant DB as Database
    
    U->>F: Envia mensagem
    F->>AC: POST /aluno-chat
    AC->>IR: Classifica intenção
    AC->>CB: Constrói contexto holístico
    CB->>DB: Busca conversas, redações, plano
    CB-->>AC: Retorna contexto completo
    AC->>FC: Executa ações necessárias
    FC->>DB: Atualiza plano/pipeline
    AC-->>F: Resposta + ações executadas
    F-->>U: Exibe resposta e confirmações
```

## Componentes e Interfaces

### 1. Edge Functions

#### aluno-chat (Evolução)
**Localização:** `supabase/functions/aluno-chat/index.ts`

**Interface de Entrada:**
```typescript
interface ChatRequest {
  message: string;
  session_id: string;
  user_id: string;
}
```

**Interface de Saída:**
```typescript
interface ChatResponse {
  response: string;
  actions_taken?: Array<{
    type: 'add_study_activity' | 'trigger_correction' | 'search_examples';
    description: string;
    data: any;
    success: boolean;
  }>;
  context_used: {
    short_term_memory: boolean;
    long_term_search: boolean;
    essay_history: boolean;
    study_plan: boolean;
    rag_search: boolean;
  };
  suggested_actions?: string[];
}
```

**Componentes Internos:**

1. **Intention Router**
```typescript
async function routeIntention(message: string): Promise<{
  type: 'question' | 'essay_submission' | 'study_request' | 'general';
  confidence: number;
  metadata?: any;
}> {
  // Usa modelo rápido (DeepSeek-R1) para classificar
  // Detecta redações: >300 palavras + estrutura
  // Identifica pedidos de estudo
  // Classifica perguntas por competência
}
```

2. **Context Builder**
```typescript
async function buildHolisticContext(userId: string, message: string): Promise<{
  shortTermSummary: string;
  longTermResults: Array<any>;
  essayHistory: Array<any>;
  studyPlan: any;
  studentProfile: any;
  ragResults: Array<any>;
}> {
  // Busca resumo da conversa atual
  // Busca semântica no histórico de mensagens
  // Carrega últimas 5 redações e correções
  // Carrega plano de estudos atual
  // Busca na base RAG se relevante
}
```

3. **Function Caller**
```typescript
const AVAILABLE_FUNCTIONS = [
  {
    name: 'trigger_essay_correction',
    description: 'Envia redação para pipeline de correção',
    handler: async (params) => {
      // Chama execute-pipeline
      // Retorna ID do processamento
    }
  },
  {
    name: 'add_study_activity',
    description: 'Adiciona atividade ao plano de estudos',
    handler: async (params) => {
      // Insere na tabela plan_activities
      // Marca como adicionada pelo tutor
    }
  },
  {
    name: 'search_essay_examples',
    description: 'Busca exemplos na base RAG',
    handler: async (params) => {
      // Busca vetorial na rag_knowledge_base
      // Filtra por tipo 'redacao_modelo'
    }
  }
];
```

#### upload-rag-document (Nova)
**Localização:** `supabase/functions/upload-rag-document/index.ts`

**Interface:**
```typescript
interface DocumentUploadRequest {
  file: File | string;
  metadata: {
    title: string;
    content_type: 'cartilha' | 'redacao_modelo' | 'guia_gramatical' | 'repertorio';
    competencia?: 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'geral';
    source_url?: string;
    tags?: string[];
  };
}

interface DocumentUploadResponse {
  success: boolean;
  document_id?: string;
  chunks_created?: number;
  processing_time_ms?: number;
  error?: string;
}
```

**Fluxo de Processamento:**
1. Validação do arquivo (tipo, tamanho, conteúdo)
2. Extração de conteúdo baseada no tipo
3. Chunking inteligente (500 tokens, overlap 50 palavras)
4. Geração de embeddings com Jina v4
5. Armazenamento no banco vetorial

#### update-chat-summary (Nova)
**Localização:** `supabase/functions/update-chat-summary/index.ts`

**Propósito:** Manter resumos otimizados das conversas para contexto de curto prazo

**Trigger:** A cada 10 mensagens ou fim de sessão

**Configuração:** Modelo e prompt definidos na página `/admin/ia`

### 3. Configuração Administrativa

#### Gestão de Modelos LLM
**Localização:** Página existente `/admin/ia`

**Novas Configurações:**
- **Tutor Virtual Principal**: Modelo responsável por gerar respostas ao aluno
- **Tutor Virtual Fallback**: Modelo secundário em caso de falha
- **Resumo de Conversa**: Modelo para gerar resumos de chat
- **Resumo Fallback**: Modelo alternativo para resumos
- **Intention Router**: Modelo para classificação de intenções

#### Gestão de Prompts
**Localização:** Editor de prompts existente em `/admin/ia`

**Novos Prompts:**
- **tutor_virtual_main**: Prompt principal do tutor com contexto holístico
- **tutor_summary**: Prompt para geração de resumos de conversa
- **intention_classification**: Prompt para classificação de intenções
- **function_calling**: Prompt para decisão de ações a executar

**Estrutura do Prompt Principal:**
```
Você é um Tutor Virtual especializado em redação ENEM. Você tem acesso ao histórico completo do aluno:

CONTEXTO ATUAL:
{short_term_summary}

HISTÓRICO DE REDAÇÕES:
{essay_history}

PLANO DE ESTUDOS:
{study_plan}

BASE DE CONHECIMENTO:
{rag_context}

MENSAGEM DO ALUNO:
{user_message}

Seja proativo, mencione padrões que observa, e execute ações quando apropriado.
```

### 2. Frontend Components

#### TutorChat.tsx (Evolução)
**Localização:** `frontend/src/components/chat/TutorChat.tsx`

**Funcionalidades:**
- Detecção automática de redações
- Indicadores de ações executadas
- Sugestões proativas de ação
- Interface especial para envio de redações

```typescript
interface ChatMessage {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
  actions_taken?: Array<{
    type: string;
    description: string;
    success: boolean;
    data?: any;
  }>;
  is_processing?: boolean;
}
```

#### RAGManagement.tsx (Nova)
**Localização:** `frontend/src/pages/admin/RAGManagement.tsx`

**Seções:**
1. Dashboard de métricas RAG
2. Upload de documentos com drag & drop
3. Tabela de gestão de documentos
4. Analytics detalhadas

#### EssayDetector.tsx (Novo)
**Localização:** `frontend/src/components/chat/EssayDetector.tsx`

**Funcionalidade:** Detecta automaticamente quando o usuário cola uma redação e oferece interface especial para envio

## Modelos de Dados

### Novas Tabelas

#### student_chat_summary
```sql
CREATE TABLE student_chat_summary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  summary_text TEXT,
  summary_embedding VECTOR(384), -- Jina v4 small
  conversation_count INTEGER DEFAULT 0,
  last_topics JSONB,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT uq_user_id UNIQUE (user_id)
);

CREATE INDEX ON student_chat_summary USING ivfflat (summary_embedding vector_cosine_ops);
```

#### chat_message_embeddings
```sql
CREATE TABLE chat_message_embeddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  embedding VECTOR(1536) NOT NULL, -- Jina v4 base
  message_type TEXT CHECK (message_type IN ('question', 'essay_draft', 'feedback_request')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX ON chat_message_embeddings USING ivfflat (embedding vector_cosine_ops);
```

#### tutor_actions_log
```sql
CREATE TABLE tutor_actions_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  action_type TEXT NOT NULL,
  action_data JSONB,
  success BOOLEAN,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### rag_file_processing
```sql
CREATE TABLE rag_file_processing (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size INTEGER,
  mime_type TEXT,
  uploaded_by UUID REFERENCES users(id),
  status TEXT CHECK (status IN ('uploading', 'processing', 'completed', 'failed')),
  chunks_created INTEGER DEFAULT 0,
  processing_time_ms INTEGER,
  error_details JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
);
```

### Extensões de Tabelas Existentes

#### rag_knowledge_base (Extensões)
```sql
ALTER TABLE rag_knowledge_base ADD COLUMN IF NOT EXISTS file_path TEXT;
ALTER TABLE rag_knowledge_base ADD COLUMN IF NOT EXISTS file_size INTEGER;
ALTER TABLE rag_knowledge_base ADD COLUMN IF NOT EXISTS processing_status TEXT DEFAULT 'pending';
ALTER TABLE rag_knowledge_base ADD COLUMN IF NOT EXISTS uploaded_by UUID REFERENCES users(id);
```

## Tratamento de Erros

### Estratégias de Fallback

1. **Falha na Geração de Embeddings**
   - Retry automático (3 tentativas)
   - Fallback para OpenAI embeddings
   - Log detalhado do erro

2. **Falha no Context Builder**
   - Contexto mínimo (apenas mensagem atual)
   - Notificação silenciosa ao admin
   - Resposta degradada mas funcional

3. **Falha no Function Calling**
   - Execução manual sugerida ao usuário
   - Log da falha para análise
   - Resposta explicativa sobre a limitação temporária

4. **Falha no LLM Principal (Resposta ao Aluno)**
   - Fallback em cascata conforme configurado no admin
   - Modelos definidos na página `/admin/ia` (primário, secundário, terciário)
   - Retry automático com modelo alternativo
   - Log da falha e modelo usado na resposta

5. **Falha no LLM de Resumo**
   - Fallback para modelo alternativo configurado no admin
   - Se todos falharem, mantém resumo anterior
   - Notificação para admin sobre falha no sistema de memória

### Monitoramento de Qualidade

```typescript
interface QualityMetrics {
  response_time_ms: number;
  context_relevance_score: number;
  action_success_rate: number;
  user_satisfaction_rating?: number;
  embedding_quality_score: number;
}
```

## Estratégia de Testes

### Testes Unitários
- Intention Router: >90% accuracy
- Context Builder: Tempo <500ms
- Function Caller: 100% success rate em cenários válidos
- Document Processing: Validação de todos os tipos de arquivo

### Testes de Integração
- Fluxo completo de chat com ações
- Upload e processamento de documentos
- Busca semântica na base RAG
- Atualizações em tempo real

### Testes de Performance
- Resposta do chat <3s (95% dos casos)
- Upload de documentos <30s
- Busca RAG <200ms
- Custo por conversa <$3.50

### Testes de Usabilidade
- Interface de upload intuitiva
- Detecção automática de redações
- Feedback visual adequado
- Responsividade mobile

## Considerações de Segurança

### Validação de Input
- Sanitização de mensagens de chat
- Validação rigorosa de uploads
- Rate limiting por usuário
- Filtro de conteúdo inadequado

### Controle de Acesso
- Gestão RAG apenas para admins
- Logs de auditoria completos
- Criptografia de dados sensíveis
- Backup automático da base RAG

### Privacy e LGPD
- Embeddings não devem vazar PII
- Opção de exclusão de dados
- Anonimização de logs
- Consentimento explícito para análises

## Otimizações de Performance

### Cache Strategy
- Cache de embeddings frequentes
- Cache de respostas similares
- Cache de contexto por sessão
- Invalidação inteligente

### Batch Processing
- Embeddings em lotes de 10
- Processamento assíncrono de documentos
- Queue system para ações do tutor
- Compressão de contexto histórico

### Monitoramento
- Métricas em tempo real
- Alertas automáticos
- Dashboard de saúde do sistema
- Análise de custos por usuário