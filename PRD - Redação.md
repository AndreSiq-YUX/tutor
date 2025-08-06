# **📘 PRD v3.2 – Plataforma de Redação com IA Pipeline Multi-LLM para o ENEM**

**Versão:** 3.2  
**Data:** 16/07/2025  
**Status:** Pós-MVP, incorporando Tutor Virtual e Gestão de RAG.

---

## **1. ✨ Visão Geral**

Plataforma SaaS educacional para **correção automática de redações do ENEM**, com foco em qualidade pedagógica, personalização, custo-efetividade e escalabilidade institucional.

O sistema combina **Pipeline Multi-LLM com RAG**, **análise por competências em fases especializadas**, **plano de estudo adaptativo** e **painéis de acompanhamento** para alunos, professores e instituições.

**Diferencial Técnico:** Arquitetura de "fábrica de robôs especialistas" com Roteador Inteligente, processamento em 3 fases (Proativa, Análise, Reativa), base de conhecimento vetorizada para máxima precisão e um **Tutor Virtual com memória persistente e capacidade de ação**.

---

## **2. 🎯 Objetivos do Produto**

| Objetivo | Métrica principal | Secundária |
| ----- | ----- | ----- |
| Melhorar desempenho do aluno | Nota média por competência (C1-C5) | Aumento após 5 redações corrigidas |
| Engajar estudantes | Interações/semana com o Tutor Virtual | Redações/mês, uso do plano de estudos |
| Apoiar professores e escolas | Alunos vinculados por turma | Acesso ao progresso e estatísticas |
| Garantir sustentabilidade | Conversão para premium | CAC vs LTV, churn |
| Reduzir custo sem perder qualidade | Custo por aluno/mês | Pipeline efficiency, cache hit rate |

---

## **3. 👤 Perfis e Permissões**

### **Aluno**

* Envio de redações digitadas ou manuscritas.
* **Sugestões de repertório proativas** antes da escrita.
* Correções automáticas com explicações **baseadas na Cartilha oficial**.
* **Chat com Tutor Virtual IA** com memória de longo prazo e contexto sobre o progresso do aluno.
* Plano de estudo personalizado, **com tarefas que podem ser adicionadas dinamicamente pelo Tutor Virtual**.
* Biblioteca com redações modelo, temas e exercícios.
* Estatísticas e badges.
* **Fontes complementares** quando repertório for identificado como fraco.

### **Professor**

* Visualiza turmas e progresso por competência.
* Pode comentar ou revisar correções automáticas.
* Acesso ao chat dos alunos (leitura).
* Estatísticas e relatórios exportáveis.
* **Dashboard de qualidade da Pipeline** por turma.

### **Administrador**

* Gerencia usuários, instituições e planos.
* Controla moderação e conteúdo proibido.
* Define regras de roteamento LLM.
* Visualiza logs, métricas e falhas.
* Gerencia preços e limites por plano.
* **Gerenciamento de Conteúdo RAG:** Interface dedicada para upload, categorização e manutenção da base de conhecimento (manuais, redações, exercícios) usando Jina Embeddings.
* **Métricas da Pipeline Multi-LLM**.

---

## **4. 🛠 Stack Técnica**

| Camada | Tecnologia |
| ----- | ----- |
| Frontend | React + TypeScript + Vite + Tailwind |
| Backend | Supabase (PostgreSQL, Auth, pgvector, Storage, Edge Functions) |
| Infra | Vercel (produção e staging) |
| IA | OpenRouter API (Claude, GPT, Gemini, Mistral, DeepSeek) |
| RAG/Vector DB | Supabase pgvector + **Jina Embeddings v4** |
| Pipeline Orchestration | Supabase Edge Functions + Queue System |
| Web Search | Perplexity API + Tavily API (fallback) |
| Monitoramento | Supabase Logs, Logflare, Sentry |
| CI/CD | GitHub Actions + Vercel Preview Deploys |

---

## **5. 📌 Escopo do MVP (Concluído)**

### **Incluso**

* **Pipeline Multi-LLM com 3 fases (Proativa, Análise, Reativa)**  
* **Base de conhecimento vetorizada (RAG) com Cartilha ENEM**  
* **Roteador Inteligente para otimização de custo/qualidade**  
* **Sugestões de repertório em tempo real antes da escrita**  
* Correção automática por competências do ENEM (C1–C5)  
* Feedback por competência **ancorado na documentação oficial**  
* **Enriquecimento reativo** do feedback com fontes complementares  
* Chat tutor com IA e memória contextual  
* Plano de estudo adaptativo  
* Vínculo com escolas, professores e turmas  
* Interface acessível e responsiva  
* Gamificação simples (badges, progresso)  
* Moderação automática via API  
* **Sistema de cache inteligente** para redações similares  
* Integração com OpenRouter (única API)

### **Fora do MVP**

* App nativo  
* Outros vestibulares ou formatos (TCC, carta)  
* Gamificação avançada (ranking, desafios)  
* Live classes ou vídeos proprietários  
* Integração com CRMs educacionais

---

## **6. ✍️ Funcionalidades por Módulo**

### **6.1 Redação - Pipeline Multi-LLM**

* Upload de redação (texto ou imagem).
* **Processamento nativo de imagem** com Jina Embeddings v4 (substitui OCR).
* **Correção via Pipeline Multi-LLM** em até 60s.
* Histórico com versões e evolução por tema.
* **Fallback automático** em cascata se IA falhar.
* **Cache semântico** para redações similares (similarity > 85%).

### **6.2 Chat com IA (Tutor Virtual Avançado)**

* **Memória de Curto Prazo Otimizada:** Um agente de IA secundário resume a conversa a cada N interações, criando um "estado de memória" conciso que é injetado no contexto. Isso reduz drasticamente o custo de tokens em conversas longas, mantendo o contexto relevante.
* **Memória de Longo Prazo (Busca Semântica):** Todo o histórico de chat é vetorizado com Jina Embeddings. O Tutor pode realizar buscas semânticas em conversas passadas para recuperar informações específicas (ex: "o que falamos sobre conectivos na semana passada?").
* **Integração com a Pipeline de Correção:** Se o aluno envia um texto longo no chat, a UI sugere enviá-lo para o fluxo de correção formal. Se confirmado, o sistema cria uma nova `essay`, aciona a `execute-pipeline` e notifica o aluno, em vez de tentar corrigir no chat.
* **Agente Proativo do Plano de Estudos:** Usando "Function Calling", o Tutor pode identificar dificuldades do aluno durante a conversa e sugerir ativamente a adição de novas tarefas ao plano de estudos dele. Se o aluno concordar, a IA executa uma função para adicionar a atividade (`plan_activities`) diretamente no banco de dados.
* **Contexto Holístico:** O prompt do Tutor é enriquecido com o resumo da conversa, o resumo geral do progresso do aluno (`student_ia_summary`) e os resultados de buscas na memória de longo prazo, quando aplicável.

### **6.3 Plano de Estudo Adaptativo**

* Criado com base no diagnóstico do aluno.
* **Atualizado automaticamente** após cada correção da Pipeline.
* **Pode ser atualizado dinamicamente** pelo Tutor Virtual durante as conversas.
* Tarefas sugeridas: temas, leituras, aulas externas.
* Integração com Google Calendar.

### **6.4 Biblioteca e Temas**

* Redações nota 1000 com comentários **vetorizadas na base RAG**.
* Temas atualizados semanalmente.
* **Repertório sociocultural** integrado à base vetorial.
* Exercícios por competência.
* **Base de conhecimento gerenciável** via painel de admin e pesquisável via embeddings.

---
_(O restante do documento continua, com as seções 7 a 11 permanecendo majoritariamente as mesmas, pois descrevem a arquitetura já estabelecida)_
---

## **12. 📚 Banco de Dados**

### **12.1 Tabelas Existentes (Adaptadas)**

| Tabela | Finalidade | Adaptações para Tutor Virtual |
| ----- | ----- | ----- |
| `users` | alunos, professores, admins | - |
| `institutions`, `classes` | escolas e turmas | - |
| `essays`, `corrections` | texto, notas, feedbacks, versão | - |
| `chat_messages`, `sessions` | conversas com a IA | + `embedding` (opcional, ver tabela nova) |
| `student_profile` | progresso, plano adaptativo | + `competency_trends` |
| `llm_routing_profiles` | roteamento e fallback por tarefa | - |
| `metrics`, `logs` | uso por LLM, performance, moderação | + `tutor_virtual_metrics` |
| `plan_activities` | Atividades do plano de estudo | + `source` (e.g., 'pipeline', 'tutor_virtual') |

### **12.2 Novas Tabelas para Pipeline e Tutor Virtual**

| Tabela | Finalidade |
| ----- | ----- |
| **`pipeline_executions`** | Registro de cada execução da Pipeline completa |
| **`pipeline_steps`** | Resultado de cada passo individual (C1, C4, C2/C3, C5, Síntese) |
| **`rag_knowledge_base`** | Base vetorizada: Cartilha, redações, guias |
| **`rag_queries`** | Log das buscas vetoriais realizadas |
| **`proactive_repertoire`** | Cache de sugestões de repertório por tema |
| **`pipeline_cache`** | Cache de resultados de passos por similarity |
| **`model_fallbacks`** | Log de fallbacks executados por modelo/passo |
| **`student_chat_summary`** | **(NOVO)** Cache do resumo da conversa do aluno para otimização de contexto. |
| **`chat_message_embeddings`**| **(NOVO)** Vetores de cada mensagem do chat para memória de longo prazo. |

### **12.3 Schema das Novas Tabelas**

_(As seções de `pipeline_executions` a `pipeline_cache` permanecem as mesmas)_

---

#### **student\_chat\_summary (NOVO)**

CREATE TABLE student\_chat\_summary (
  id UUID PRIMARY KEY DEFAULT gen\_random\_uuid(),
  user\_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  summary\_text TEXT,
  summary\_embedding VECTOR(384), -- Jina v4 small embedding for the summary
  updated\_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT uq\_user\_id UNIQUE (user\_id)
);

#### **chat\_message\_embeddings (NOVO)**

CREATE TABLE chat\_message\_embeddings (
  id UUID PRIMARY KEY DEFAULT gen\_random\_uuid(),
  message\_id UUID NOT NULL REFERENCES chat\_messages(id) ON DELETE CASCADE,
  user\_id UUID NOT NULL REFERENCES users(id),
  embedding VECTOR(1536) NOT NULL, -- Jina v4 base embedding
  created\_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índice para busca vetorial na memória do chat
CREATE INDEX ON chat\_message\_embeddings USING ivfflat (embedding vector\_cosine\_ops);

---

## **17. 📅 Roadmap Pós-MVP (Revisado)**

### **Fase 2: Tutor Virtual e Gestão de Conteúdo (Q3 2025)**

*   **Gerenciamento de RAG:**
    *   [ ] Desenvolver UI no painel de admin para upload e gestão de documentos na `rag_knowledge_base`.
    *   [ ] Criar Edge Function `upload-rag-document` para processar e vetorizar os conteúdos com Jina v4.
*   **Inteligência do Chat:**
    *   [ ] Implementar o "Agente de Memória" com a tabela `student_chat_summary` e a função `update-chat-summary`.
    *   [ ] Implementar a "Memória de Longo Prazo" vetorizando mensagens na tabela `chat_message_embeddings`.
    *   [ ] Desenvolver o fluxo de "Correção via Chat" que integra com a pipeline principal.
    *   [ ] Habilitar "Function Calling" no Tutor Virtual para alimentar o `study_plans`.

### **Fase 3: Colaboração (Q4 2025)**

*   Correção colaborativa (professor + IA)
*   Comentários em tempo real
*   Sistema de aprovação de correções

### **Fase 4: IA Generativa (Q1 2026)**

*   Sugestões automáticas de melhoria
*   Geração de exemplos personalizados
*   Reescrita assistida por IA

### **Fase 5: Analytics Preditivos (Q2 2026)**

*   Predição de nota final do ENEM
*   Identificação de alunos em risco
*   Recomendações de intervenção

---
_(O restante do documento permanece o mesmo)_
---