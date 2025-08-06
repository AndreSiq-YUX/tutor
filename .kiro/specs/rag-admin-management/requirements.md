# Requirements Document - Gestão Administrativa de RAG

## Introduction

Este documento define os requisitos para completar a implementação da gestão administrativa da base de conhecimento RAG (Retrieval-Augmented Generation) na plataforma Tutor1000. O objetivo é criar uma interface administrativa completa, funcional e organizada que permita aos administradores gerenciar facilmente o conteúdo da base de conhecimento vetorial, garantindo que as outras áreas da aplicação (chat do tutor, pipeline de correção) tenham acesso a informações de alta qualidade.

## Requirements

### Requirement 1

**User Story:** Como administrador, eu quero uma interface completa de gestão RAG integrada ao painel administrativo, para que eu possa gerenciar todo o conteúdo da base de conhecimento de forma centralizada.

#### Acceptance Criteria

1. WHEN o administrador acessa `/admin/rag-management` THEN o sistema SHALL exibir uma interface com três abas principais: Documentos, Upload e Analytics
2. WHEN o administrador navega entre as abas THEN o sistema SHALL manter o estado da sessão e carregar os dados apropriados para cada seção
3. WHEN o administrador acessa a aba Documentos THEN o sistema SHALL exibir uma tabela paginada com todos os documentos da base RAG
4. WHEN o administrador acessa a aba Upload THEN o sistema SHALL exibir uma interface de upload com suporte a múltiplos arquivos e metadados
5. WHEN o administrador acessa a aba Analytics THEN o sistema SHALL exibir métricas e estatísticas da base de conhecimento

### Requirement 2

**User Story:** Como administrador, eu quero fazer upload de documentos para a base RAG com metadados estruturados, para que o conteúdo seja processado e categorizado automaticamente.

#### Acceptance Criteria

1. WHEN o administrador faz upload de um arquivo THEN o sistema SHALL processar o conteúdo usando chunking inteligente
2. WHEN o arquivo é processado THEN o sistema SHALL gerar embeddings usando Jina v4 automaticamente
3. WHEN os metadados são fornecidos THEN o sistema SHALL categorizar o documento por tipo de conteúdo e competência ENEM
4. WHEN o processamento é concluído THEN o sistema SHALL salvar os chunks na tabela `rag_knowledge_base`
5. WHEN ocorre um erro no processamento THEN o sistema SHALL registrar o erro na tabela `rag_file_processing`

### Requirement 3

**User Story:** Como administrador, eu quero visualizar, filtrar e gerenciar todos os documentos da base RAG, para que eu possa manter a qualidade e organização do conteúdo.

#### Acceptance Criteria

1. WHEN o administrador visualiza a lista de documentos THEN o sistema SHALL exibir título, tipo, competência, status, qualidade e data de upload
2. WHEN o administrador aplica filtros THEN o sistema SHALL filtrar por tipo de conteúdo, competência, status e termo de busca
3. WHEN o administrador clica em "Reprocessar" THEN o sistema SHALL regenerar os embeddings do documento
4. WHEN o administrador clica em "Deletar" THEN o sistema SHALL remover o documento após confirmação
5. WHEN o administrador navega pelas páginas THEN o sistema SHALL manter os filtros aplicados

### Requirement 4

**User Story:** Como administrador, eu quero visualizar analytics e métricas da base RAG, para que eu possa monitorar a performance e uso do sistema.

#### Acceptance Criteria

1. WHEN o administrador acessa Analytics THEN o sistema SHALL exibir total de documentos, documentos ativos, consultas recentes e taxa de sucesso
2. WHEN as métricas são carregadas THEN o sistema SHALL buscar dados dos últimos 30 dias por padrão
3. WHEN há documentos mais acessados THEN o sistema SHALL exibir uma lista dos top 10 documentos
4. WHEN há estatísticas de processamento THEN o sistema SHALL exibir tempo médio de processamento e taxa de sucesso
5. WHEN há erros de processamento THEN o sistema SHALL exibir alertas e logs de erro

### Requirement 5

**User Story:** Como administrador, eu quero que todas as operações RAG sejam rastreadas e tenham logs detalhados, para que eu possa monitorar custos e performance.

#### Acceptance Criteria

1. WHEN um documento é processado THEN o sistema SHALL registrar o custo da operação na tabela de tracking
2. WHEN uma busca RAG é realizada THEN o sistema SHALL registrar tokens usados e tempo de resposta
3. WHEN embeddings são gerados THEN o sistema SHALL calcular e registrar o custo da API Jina
4. WHEN há falhas nas operações THEN o sistema SHALL registrar erros detalhados com timestamps
5. WHEN o administrador visualiza métricas THEN o sistema SHALL exibir custos acumulados e estatísticas de uso

### Requirement 6

**User Story:** Como sistema, eu quero que todas as edge functions RAG estejam funcionais e integradas, para que as outras áreas da aplicação possam consumir a base de conhecimento.

#### Acceptance Criteria

1. WHEN a função `jina-embeddings` é chamada THEN ela SHALL processar texto e retornar embeddings com tracking de custos
2. WHEN a função `rag-search` é chamada THEN ela SHALL buscar documentos similares e retornar contexto relevante
3. WHEN a função `upload-rag-document` é chamada THEN ela SHALL processar e salvar documentos com chunking inteligente
4. WHEN a função `manage-rag-documents` é chamada THEN ela SHALL executar operações CRUD nos documentos
5. WHEN qualquer função falha THEN ela SHALL retornar erros estruturados e registrar logs detalhados

### Requirement 7

**User Story:** Como desenvolvedor, eu quero que todas as tabelas e funções SQL necessárias estejam criadas e funcionais, para que o sistema RAG opere corretamente.

#### Acceptance Criteria

1. WHEN o sistema inicia THEN as tabelas `rag_knowledge_base` e `rag_file_processing` SHALL existir com todos os campos necessários
2. WHEN buscas são realizadas THEN as funções SQL `rag_search` e `hybrid_search_rag_documents` SHALL retornar resultados relevantes
3. WHEN estatísticas são solicitadas THEN a função `get_rag_statistics` SHALL retornar métricas atualizadas
4. WHEN limpeza é necessária THEN a função `cleanup_old_embeddings` SHALL remover dados antigos
5. WHEN chunks são agrupados THEN a função `group_document_chunks` SHALL reconstruir documentos originais

### Requirement 8

**User Story:** Como usuário do sistema (aluno/professor), eu quero que o RAG forneça respostas precisas e contextualizadas, para que eu tenha uma experiência de qualidade no chat e correções.

#### Acceptance Criteria

1. WHEN o chat do tutor faz uma consulta RAG THEN o sistema SHALL retornar contexto relevante baseado na base de conhecimento
2. WHEN a pipeline de correção busca referências THEN o sistema SHALL fornecer conteúdo da cartilha oficial do ENEM
3. WHEN há múltiplos documentos relevantes THEN o sistema SHALL usar reranking para priorizar os mais relevantes
4. WHEN não há conteúdo relevante THEN o sistema SHALL retornar uma resposta indicando limitação de conhecimento
5. WHEN o contexto é usado THEN o sistema SHALL registrar o acesso para métricas de qualidade