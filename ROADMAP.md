# 🗺️ Roadmap de Desenvolvimento – Tutor1000 (Pós-MVP)

**Data:** 16/07/2025  
**Documento Base:** `PRD - Redação.md` (v3.2) e `Documentação Completa.md` (v1.1)
**Status:** MVP Concluído. Iniciando a Fase de Evolução com foco no Tutor Virtual.

Este documento descreve o plano de desenvolvimento para as funcionalidades pós-MVP da plataforma Tutor1000, focando em aprimorar a inteligência do chat e a autonomia da plataforma.

---

## 📊 Análise do Estado Atual

A análise do projeto revela que o MVP foi concluído com sucesso. A infraestrutura de backend, incluindo a pipeline de correção Multi-LLM e as tabelas de banco de dados de suporte, está funcional. O frontend possui as páginas essenciais para o fluxo do aluno e do administrador.

### ✅ **O que está Pronto (MVP Concluído):**

1.  **Infraestrutura e Stack Base:**
    *   Frontend configurado com **React, Vite, e TypeScript**.
    *   **Supabase** integrado (Auth, DB, Functions).
    *   Estilização com **TailwindCSS** e componentes UI.
    *   Configuração para deploy na **Vercel**.

2.  **Backend e Banco de Dados (Pipeline Funcional):**
    *   **Migrações do Banco de Dados:** Todas as tabelas para a pipeline (`pipeline_executions`, `pipeline_steps`, `rag_knowledge_base`, etc.) e configuração de IA estão implementadas.
    *   **Orquestrador da Pipeline:** A Edge Function `execute-pipeline` que gerencia as 3 fases da correção está implementada e funcional.
    *   **Funções Especializadas:** As Edge Functions para cada passo da análise (C1, C2/C3, C4, C5, Síntese) e para as fases proativa e reativa estão operacionais.
    *   **Estratégia de IA (RAG):** Uso de **Jina Embeddings v4** implementado e a função `rag-search` está integrada na pipeline.

3.  **Estrutura e Páginas do Frontend:**
    *   **Páginas do Aluno:** Interfaces para submeter redação, ver histórico e um chat funcional (versão inicial).
    *   **Dashboards de Admin:** Páginas para gerenciamento de prompts, modelos de IA e API Keys estão implementadas.

### 🚀 **Próxima Fase: Tutor Virtual e Gestão de Conteúdo (Pós-MVP)**

*O objetivo desta fase é transformar o chat em um verdadeiro Tutor Virtual e dar autonomia para a gestão da base de conhecimento (RAG), elevando a personalização e a inteligência da plataforma.*

-   [ ] **Tarefa 1: Desenvolver a Página de Gestão de Conteúdo RAG:**
    -   [ ] **Frontend:** Criar a nova página `/admin/rag-management` no painel administrativo.
    -   [ ] **Frontend:** Implementar um formulário completo para upload de arquivos (texto, imagem) com campos para `título`, `fonte`, `tipo de conteúdo` e `competência`.
    -   [ ] **Frontend:** Desenvolver uma tabela para listar, visualizar e excluir documentos da `rag_knowledge_base`.
    -   [ ] **Backend:** Criar a Edge Function `upload-rag-document` que recebe os dados do frontend, gera o embedding com Jina v4 e salva na tabela `rag_knowledge_base`.

-   [ ] **Tarefa 2: Implementar a Arquitetura do Tutor Virtual:**
    -   [ ] **Banco de Dados:** Criar e aplicar as migrações para as novas tabelas `student_chat_summary` e `chat_message_embeddings`.
    -   [ ] **Backend (Agente de Memória):** Desenvolver a Edge Function `update-chat-summary`, que será acionada periodicamente para criar resumos das conversas.
    -   [ ] **Backend (Memória de Longo Prazo):** Modificar o processo de salvamento de mensagens para também gerar e armazenar os embeddings na tabela `chat_message_embeddings`.
    -   [ ] **Backend (Function Calling):** Habilitar a capacidade de "function calling" na Edge Function `aluno-chat` e criar a função auxiliar `add-activity-to-study-plan`.
    -   [ ] **Backend (Roteamento de Chat):** Implementar a lógica na `aluno-chat` para rotear a intenção do usuário (pergunta vs. envio de redação).
    -   [ ] **Frontend (Fluxo de Correção):** Adicionar a lógica na UI do chat para detectar uma redação e perguntar ao usuário se deseja enviá-la para o fluxo de correção formal.

-   [ ] **Tarefa 3: Finalizar a Experiência do Aluno (Pós-MVP):**
    -   [ ] Desenvolver a **Visualização de Progresso da Correção** em tempo real (via Supabase Realtime).
    -   [ ] Criar a **Página de Relatório de Correção** detalhada.
    -   [ ] Desenvolver a interface do **Plano de Estudo** que exibe as tarefas geradas pela pipeline e pelo Tutor Virtual.

-   [ ] **Tarefa 4: Dashboard do Professor (MVP):**
    -   [ ] Implementar a visualização de turmas e a lista de alunos.
    -   [ ] Criar a tela de visualização do progresso de um aluno específico.

-   [ ] **Tarefa 5: Testes e Deploy da Nova Versão:**
    -   [ ] Escrever testes end-to-end para as novas funcionalidades do Tutor Virtual e da Gestão de RAG.
    -   [ ] Atualizar o workflow de CI/CD para incluir os novos testes.
    -   [ ] Fazer o deploy da versão `1.1.0` da plataforma. 🚀
