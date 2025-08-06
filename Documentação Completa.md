# Documentação Completa da Plataforma SaaS de Correção de Redações ENEM

**Versão:** 1.1.0
**Data:** 16/07/2025
**Status:** Pós-MVP, incorporando Tutor Virtual e Gestão de RAG.

## 📋 Visão Geral do Sistema

A plataforma é um SaaS educacional para correção automática de redações do ENEM, focado em qualidade pedagógica, personalização e escalabilidade institucional. O sistema combina Pipeline Multi-LLM com RAG (Retrieval-Augmented Generation), análise por competências em fases especializadas e painéis de acompanhamento para alunos, professores e instituições.

### Diferencial Técnico
- **Arquitetura "Fábrica de Robôs Especialistas"** com Roteador Inteligente
- **Processamento em 3 fases**: Proativa, Análise e Reativa
- **Base de conhecimento vetorizada** com Jina Embeddings v4 para máxima precisão.
- **Tutor Virtual Avançado** com memória de curto e longo prazo e capacidade de ação.

## 🛠 Stack Tecnológica

| Camada | Tecnologia |
|--------|------------|
| **Frontend** | React + TypeScript + Vite + Tailwind CSS |
| **Backend** | Supabase (PostgreSQL, Auth, pgvector, Storage, Edge Functions) |
| **Infraestrutura** | Vercel (produção e staging) |
| **IA** | OpenRouter API (Claude, GPT, Gemini, Mistral, DeepSeek) |
| **RAG/Vector DB** | Supabase pgvector + **Jina Embeddings v4** |
| **Pipeline Orchestration** | Supabase Edge Functions + Queue System |
| **Web Search** | Perplexity API + Tavily API (fallback) |

## 👥 Perfis de Usuário e Permissões

### 🎓 Aluno
- Envio de redações (digitadas ou manuscritas).
- Sugestões de repertório proativas antes da escrita.
- Correções automáticas com explicações baseadas na Cartilha oficial.
- **Chat com Tutor Virtual IA** com memória de longo prazo e contexto sobre o progresso.
- Plano de estudo personalizado, que pode ser **alimentado dinamicamente pelo Tutor Virtual**.
- Biblioteca com redações modelo, temas e exercícios.
- Estatísticas e badges.
- Resumo IA personalizado.

### 👨‍🏫 Professor
- Visualização de turmas e progresso por competência.
- Comentários e revisão de correções automáticas.
- Acesso ao chat dos alunos (leitura).
- Estatísticas e relatórios exportáveis.
- Dashboard de qualidade da Pipeline por turma.

### 🔧 Administrador
- Gerenciamento de usuários, instituições e planos.
- Controle de moderação e conteúdo.
- Definição de regras de roteamento LLM.
- Visualização de logs, métricas e falhas.
- Gerenciamento de preços e limites por plano.
- **Gerenciamento de Conteúdo RAG:** Interface dedicada para upload, categorização e manutenção da base de conhecimento.
- Editor de prompts e configuração de modelos IA.

## 📄 Páginas e Funcionalidades Implementadas

_(As seções de Páginas Públicas, Área do Aluno e Área do Professor permanecem as mesmas)_

### 🔧 Área Administrativa (`/admin`)

#### **Dashboard (`/admin/dashboard`)**
- Métricas gerais da plataforma
- Status dos sistemas
- Alertas operacionais

#### **Painel IA & Roteamento (`/admin/ia`)**
- **Editor de Prompts**: Configuração de prompts por tarefa
- **Qualidade da IA**: Métricas de performance dos modelos
- **API Keys Config**: Gerenciamento de chaves de API

#### **Gerenciamento**
- **Logs (`/admin/logs`)**: Logs do sistema e auditorias
- **Moderação (`/admin/moderacao`)**: Controle de conteúdo
- **Planos (`/admin/planos`)**: Configuração de planos de assinatura
- **Usuários (`/admin/usuarios`)**: Gerenciamento de usuários
- **Instituições (`/admin/instituicoes`)**: Controle de escolas/organizações
- **Métricas (`/admin/metricas`)**: Análise de performance
- **Gestão de RAG (`/admin/rag-management`)**: **(NOVO)** Interface para upload e gerenciamento de materiais para a base de conhecimento vetorial.

## 🗄️ Estrutura do Banco de Dados

_(As seções de tabelas de Usuários a Pipeline Multi-LLM permanecem as mesmas, com a adição das novas tabelas do Tutor Virtual)_ 

#### **Sistema de Chat (Arquitetura Tutor Virtual)**
```sql
-- Sessões de chat
chat_sessions (
  id uuid PRIMARY KEY,
  user_id uuid REFERENCES users(id),
  criado_em timestamp
)

-- Mensagens do chat
chat_messages (
  id uuid PRIMARY KEY,
  session_id uuid REFERENCES chat_sessions(id),
  mensagem text NOT NULL,
  role text, -- 'user' ou 'assistant'
  modelo_usado text,
  criado_em timestamp
)

-- (NOVO) Resumo da conversa para otimização de contexto
student_chat_summary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  summary_text TEXT,
  summary_embedding VECTOR(384), -- Jina v4 small embedding
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT uq_user_id UNIQUE (user_id)
);

-- (NOVO) Embeddings de mensagens para memória de longo prazo
chat_message_embeddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  embedding VECTOR(1536) NOT NULL, -- Jina v4 base embedding
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

_(As demais seções de tabelas permanecem as mesmas)_

## 🧠 Pipeline Multi-LLM - Arquitetura de IA

_(A descrição das Fases da Pipeline e Modelos permanece a mesma)_

## 🔧 Edge Functions (Supabase)

### Funções Implementadas e Planejadas

#### **`aluno-chat` (Tutor Virtual)**
- **Propósito**: Orquestrar a experiência do chat, atuando como um Tutor Virtual.
- **Integração**: OpenRouter API, Jina Embeddings v4.
- **Features**: 
  - **Gestão de Memória Híbrida**: Utiliza o resumo da `student_chat_summary` (curto prazo) e realiza buscas na `chat_message_embeddings` (longo prazo).
  - **Roteamento de Intenção**: Detecta se a mensagem do usuário é uma pergunta, uma redação para corrigir ou uma solicitação para o plano de estudos.
  - **Function Calling**: Invoca outras funções (`execute-pipeline`, `add-activity-to-study-plan`) com base na intenção do usuário.
  - **Contexto Holístico**: Constrói prompts enriquecidos com múltiplos tipos de contexto.

#### **`execute-pipeline`**
- **Propósito**: Orquestrador principal da pipeline de correção automática.
- **Integração**: Multi-LLM via OpenRouter, Jina Embeddings v4.
- **Features**:
  - Processamento em 3 fases (Proativa, Análise, Reativa).
  - Cache semântico e de pipeline.
  - Fallback em cascata.

#### **`upload-rag-document` (NOVO)**
- **Propósito**: Processar e vetorizar novos documentos para a base de conhecimento.
- **Integração**: Jina Embeddings v4, Supabase Storage.
- **Features**:
  - Recebe arquivos de texto ou imagem via painel de admin.
  - Gera embeddings com Jina v4.
  - Salva o conteúdo e o vetor na tabela `rag_knowledge_base`.

#### **`update-chat-summary` (NOVO)**
- **Propósito**: Manter a memória de curto prazo do Tutor Virtual.
- **Integração**: OpenRouter API (modelo rápido).
- **Features**:
  - Acionada periodicamente (e.g., a cada 10 mensagens).
  - Lê o histórico recente e o resumo anterior.
  - Gera e salva um novo resumo conciso na tabela `student_chat_summary`.

## 📈 Roadmap Técnico

### Implementado ✅
- ✅ Pipeline Multi-LLM com 3 fases
- ✅ Base de conhecimento vetorizada (RAG) com Jina v4
- ✅ Roteador Inteligente
- ✅ Chat tutor (versão inicial)
- ✅ Sistema de cache semântico
- ✅ Painel administrativo (gestão de prompts, keys, etc.)
- ✅ Gamificação básica
- ✅ Resumo IA do aluno

### Próximas Fases 🔄
- **Fase 2: Tutor Virtual e Gestão de Conteúdo (Q3 2025)**
  - Implementação da UI de **Gestão de Conteúdo RAG** no painel de admin.
  - Desenvolvimento das Edge Functions **`upload-rag-document`** e **`update-chat-summary`**.
  - Evolução da função **`aluno-chat`** para a arquitetura de Tutor Virtual com memória híbrida e function calling.
- **Fase 3: Correção Colaborativa (Q4 2025)**: Professor + IA.
- **Fase 4: IA Generativa (Q1 2026)**: Sugestões automáticas e reescrita assistida.
- **Fase 5: Analytics Preditivos (Q2 2026)**: Predição de nota ENEM.

_(O restante do documento, incluindo Dependências, Deploy, Segurança, etc., permanece o mesmo, pois a base tecnológica não foi alterada.)_
