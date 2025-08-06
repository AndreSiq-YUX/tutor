# 🤖 Especificação Técnica: Tutor Virtual Avançado

**Versão:** 1.0  
**Data:** 16/07/2025  
**Prioridade:** Alta  
**Fase:** Pós-MVP (Q3 2025)

## 📋 Visão Geral

Esta especificação detalha a implementação do **Tutor Virtual Avançado**, uma evolução significativa do chat atual que transformará a experiência do aluno através de:

- **Memória Híbrida** (curto e longo prazo)
- **Function Calling** para ações autônomas
- **Roteamento Inteligente** de intenções
- **Contexto Holístico** personalizado

## 🎯 Objetivos

| Objetivo | Métrica de Sucesso |
|----------|-------------------|
| Aumentar engajamento | +40% interações/semana com o chat |
| Melhorar personalização | 90% das sugestões consideradas relevantes |
| Reduzir custo de tokens | -30% no custo médio por conversa |
| Aumentar conversão | +25% de atividades do plano completadas |

## 🏗️ Arquitetura do Sistema

### Componentes Principais

```mermaid
graph TD
    A[Frontend Chat UI] --> B[aluno-chat Function]
    B --> C[Intention Router]
    C --> D[Memory Manager]
    C --> E[Function Caller]
    C --> F[Context Builder]
    
    D --> G[Short-term Memory]
    D --> H[Long-term Memory]
    
    E --> I[execute-pipeline]
    E --> J[add-study-activity]
    
    F --> K[Student Profile]
    F --> L[Chat History]
    F --> M[RAG Search]
```

## 🗄️ Estrutura de Dados

### Novas Tabelas

#### `student_chat_summary`
```sql
CREATE TABLE student_chat_summary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  summary_text TEXT,
  summary_embedding VECTOR(384), -- Jina v4 small embedding
  conversation_count INTEGER DEFAULT 0,
  last_topics JSONB, -- ['redação', 'conectivos', 'repertório']
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT uq_user_id UNIQUE (user_id)
);

CREATE INDEX ON student_chat_summary USING ivfflat (summary_embedding vector_cosine_ops);
```

#### `chat_message_embeddings`
```sql
CREATE TABLE chat_message_embeddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  embedding VECTOR(1536) NOT NULL, -- Jina v4 base embedding
  message_type TEXT CHECK (message_type IN ('question', 'essay_draft', 'feedback_request')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX ON chat_message_embeddings USING ivfflat (embedding vector_cosine_ops);
```

#### `tutor_actions_log`
```sql
CREATE TABLE tutor_actions_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  action_type TEXT NOT NULL, -- 'add_study_activity', 'trigger_correction', 'search_memory'
  action_data JSONB,
  success BOOLEAN,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## 🔧 Edge Functions

### 1. `aluno-chat` (Evolução)

**Arquivo:** `supabase/functions/aluno-chat/index.ts`

#### Fluxo Principal
```typescript
interface ChatRequest {
  message: string;
  session_id: string;
  user_id: string;
}

interface ChatResponse {
  response: string;
  actions_taken?: Array<{
    type: string;
    data: any;
    success: boolean;
  }>;
  context_used: {
    short_term_memory: boolean;
    long_term_search: boolean;
    rag_search: boolean;
  };
}
```

#### Componentes da Função

1. **Intention Router**
```typescript
async function routeIntention(message: string): Promise<{
  type: 'question' | 'essay_submission' | 'study_request' | 'general';
  confidence: number;
  metadata?: any;
}> {
  // Usa modelo rápido para classificar intenção
  // Detecta se é redação (>200 palavras + estrutura)
  // Identifica pedidos de estudo
}
```

2. **Memory Manager**
```typescript
async function buildContext(userId: string, currentMessage: string): Promise<{
  shortTermSummary: string;
  longTermResults: Array<any>;
  studentProfile: any;
}> {
  // Busca resumo da conversa atual
  // Faz busca semântica no histórico
  // Carrega perfil do estudante
}
```

3. **Function Caller**
```typescript
interface AvailableFunction {
  name: string;
  description: string;
  parameters: any;
  handler: (params: any) => Promise<any>;
}

const AVAILABLE_FUNCTIONS: AvailableFunction[] = [
  {
    name: 'trigger_essay_correction',
    description: 'Envia uma redação para correção formal',
    handler: triggerEssayCorrection
  },
  {
    name: 'add_study_activity',
    description: 'Adiciona atividade ao plano de estudos',
    handler: addStudyActivity
  },
  {
    name: 'search_essay_examples',
    description: 'Busca exemplos de redações na base RAG',
    handler: searchEssayExamples
  }
];
```

### 2. `update-chat-summary` (Nova)

**Arquivo:** `supabase/functions/update-chat-summary/index.ts`

```typescript
interface SummaryRequest {
  user_id: string;
  force_update?: boolean;
}

async function updateChatSummary(userId: string): Promise<void> {
  // 1. Busca últimas 20 mensagens
  // 2. Carrega resumo anterior (se existir)
  // 3. Gera novo resumo com modelo rápido
  // 4. Cria embedding do resumo
  // 5. Salva na tabela student_chat_summary
}
```

**Trigger Automático:**
- A cada 10 mensagens do usuário
- Quando sessão de chat é encerrada
- Manualmente via admin

### 3. `upload-rag-document` (Nova)

**Arquivo:** `supabase/functions/upload-rag-document/index.ts`

```typescript
interface DocumentUpload {
  title: string;
  content: string;
  content_type: 'cartilha' | 'redacao_modelo' | 'guia_gramatical' | 'repertorio';
  competencia?: string;
  metadata?: any;
  source_url?: string;
}

async function processDocument(doc: DocumentUpload): Promise<{
  id: string;
  chunks_created: number;
}> {
  // 1. Chunking inteligente do conteúdo
  // 2. Geração de embeddings com Jina v4
  // 3. Salvamento na rag_knowledge_base
  // 4. Indexação para busca
}
```

## 🎨 Frontend - Componentes

### 1. Chat Interface Aprimorada

**Arquivo:** `frontend/src/components/chat/TutorChat.tsx`

#### Funcionalidades
- **Indicadores de Contexto**: Mostra quando usa memória/RAG
- **Sugestões Proativas**: Botões de ação rápida
- **Detecção de Redação**: UI especial para textos longos
- **Feedback de Ações**: Confirma quando Tutor executa ações

```typescript
interface ChatMessage {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
  context_used?: {
    short_term_memory: boolean;
    long_term_search: boolean;
    rag_search: boolean;
  };
  actions_taken?: Array<{
    type: string;
    description: string;
    success: boolean;
  }>;
}
```

### 2. Página de Gestão RAG

**Arquivo:** `frontend/src/pages/admin/RAGManagement.tsx`

#### Seções
1. **Upload de Documentos**
   - Drag & drop para arquivos
   - Formulário com metadados
   - Preview do conteúdo

2. **Biblioteca de Documentos**
   - Tabela com filtros
   - Busca por conteúdo
   - Ações (editar, excluir, reprocessar)

3. **Métricas RAG**
   - Documentos por tipo
   - Qualidade dos embeddings
   - Uso em consultas

## 🔄 Fluxos de Uso

### Fluxo 1: Pergunta Simples
```
1. Aluno: "Como melhorar meus conectivos?"
2. Sistema: Classifica como 'question'
3. Busca: Resumo + RAG sobre conectivos
4. Resposta: Explicação + sugestão de atividade
5. Ação: Adiciona exercício de conectivos ao plano
```

### Fluxo 2: Envio de Redação via Chat
```
1. Aluno: Cola texto de 400+ palavras
2. Sistema: Detecta como 'essay_submission'
3. UI: "Detectei uma redação. Enviar para correção?"
4. Aluno: Confirma
5. Sistema: Chama execute-pipeline
6. Resposta: "Redação enviada! Acompanhe o progresso."
```

### Fluxo 3: Busca na Memória
```
1. Aluno: "O que falamos sobre repertório semana passada?"
2. Sistema: Busca semântica no histórico
3. Encontra: Conversa sobre repertório histórico
4. Resposta: Resume a conversa anterior + novas sugestões
```

## 📊 Métricas e Monitoramento

### KPIs do Tutor Virtual
- **Engagement**: Mensagens por sessão, tempo de conversa
- **Eficácia**: Taxa de ações executadas com sucesso
- **Personalização**: Relevância das sugestões (feedback do usuário)
- **Performance**: Tempo de resposta, uso de contexto

### Logs Importantes
```typescript
interface TutorMetrics {
  user_id: string;
  session_duration: number;
  messages_exchanged: number;
  context_hits: {
    short_term: number;
    long_term: number;
    rag: number;
  };
  actions_executed: number;
  user_satisfaction?: number; // 1-5 rating
}
```

## 🧪 Testes

### Testes Unitários
- [ ] Intention Router accuracy (>90%)
- [ ] Memory retrieval performance
- [ ] Function calling execution
- [ ] Context building logic

### Testes de Integração
- [ ] Chat completo com ações
- [ ] Pipeline trigger via chat
- [ ] RAG document upload
- [ ] Memory persistence

### Testes de Performance
- [ ] Resposta em <3s (95% dos casos)
- [ ] Custo por conversa <$0.10
- [ ] Memory search <500ms

## 🚀 Plano de Implementação

### Sprint 1 (Semana 1-2): Infraestrutura
- [ ] Criar migrações das novas tabelas
- [ ] Implementar `update-chat-summary`
- [ ] Configurar embeddings automáticos

### Sprint 2 (Semana 3-4): Core do Tutor
- [ ] Evoluir `aluno-chat` com intention routing
- [ ] Implementar memory manager
- [ ] Adicionar function calling básico

### Sprint 3 (Semana 5-6): Frontend
- [ ] Nova interface de chat
- [ ] Página de gestão RAG
- [ ] Indicadores visuais de contexto

### Sprint 4 (Semana 7-8): Refinamento
- [ ] Testes end-to-end
- [ ] Otimização de performance
- [ ] Deploy e monitoramento

## 🔒 Considerações de Segurança

- **Validação de Input**: Sanitização de mensagens
- **Rate Limiting**: Máximo 50 mensagens/hora por usuário
- **Moderação**: Filtro automático de conteúdo inadequado
- **Privacy**: Embeddings não devem vazar informações pessoais

## 💰 Estimativa de Custos

### Custos de IA (por usuário/mês)
- **Chat básico**: ~$2.00
- **Memory embeddings**: ~$0.50
- **Function calling**: ~$1.00
- **Total estimado**: ~$3.50/usuário/mês

### Otimizações
- Cache de respostas similares
- Modelos mais baratos para tarefas simples
- Batch processing de embeddings