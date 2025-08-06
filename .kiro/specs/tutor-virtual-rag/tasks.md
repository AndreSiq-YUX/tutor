# Plano de Implementação

- [ ] 1. Configurar infraestrutura de banco de dados
  - Criar migrações para as novas tabelas do sistema de memória híbrida
  - Implementar índices vetoriais para busca semântica eficiente
  - Configurar extensões necessárias do PostgreSQL
  - _Requisitos: 1.2, 3.1, 3.2_

- [ ] 1.1 Criar migração para student_chat_summary


  - Implementar tabela para armazenar resumos de conversas otimizados
  - Adicionar campo de embedding vetorial com Jina v4 (384 dimensões)
  - Configurar índice ivfflat para busca vetorial eficiente
  - Adicionar constraints de unicidade por usuário
  - _Requisitos: 3.1, 3.3_

- [ ] 1.2 Criar migração para chat_message_embeddings
  - Implementar tabela para embeddings de mensagens históricas
  - Configurar campo vetorial com 1536 dimensões (Jina v4 base)
  - Adicionar classificação de tipos de mensagem
  - Implementar índices para busca semântica rápida
  - _Requisitos: 3.4, 3.5_

- [ ] 1.3 Criar migração para tutor_actions_log
  - Implementar tabela para log de ações executadas pelo tutor
  - Adicionar campos para tipo de ação, dados e status de sucesso
  - Configurar índices para consultas de auditoria
  - _Requisitos: 2.4, 8.3_

- [ ] 1.4 Criar migração para rag_file_processing
  - Implementar tabela para controle de upload e processamento de documentos
  - Adicionar campos de status, métricas de processamento e tratamento de erros
  - Configurar relacionamentos com usuários e documentos
  - _Requisitos: 4.2, 5.1, 5.3_

- [ ] 1.5 Estender tabela rag_knowledge_base
  - Adicionar campos para caminho do arquivo, tamanho e status de processamento
  - Implementar campo para rastreamento do usuário que fez upload
  - Criar índices para consultas de gestão de documentos
  - _Requisitos: 4.1, 4.5_

- [ ] 2. Implementar sistema de gestão de conteúdo RAG
  - Desenvolver Edge Function para upload e processamento de documentos
  - Implementar extração de conteúdo para múltiplos formatos de arquivo
  - Criar sistema de chunking inteligente com sobreposição
  - Integrar geração de embeddings com Jina v4
  - _Requisitos: 4.1, 4.2, 4.3, 4.4_

- [ ] 2.1 Implementar upload-rag-document Edge Function
  - Criar função para receber uploads de documentos via API
  - Implementar validação de tipos de arquivo (PDF, DOCX, TXT, MD)
  - Adicionar validação de tamanho máximo (10MB)
  - Configurar tratamento de erros e feedback de progresso
  - _Requisitos: 4.1, 5.1, 5.2_

- [ ] 2.2 Desenvolver sistema de extração de conteúdo
  - Implementar extração para arquivos de texto (.txt, .md)
  - Adicionar suporte para documentos PDF usando pdf-parse
  - Implementar extração de arquivos DOCX usando mammoth
  - Criar tratamento de encoding e validação de conteúdo
  - _Requisitos: 4.2, 5.2_

- [ ] 2.3 Criar sistema de chunking inteligente
  - Implementar divisão de conteúdo em chunks de máximo 500 tokens
  - Adicionar sobreposição de 50 palavras entre chunks consecutivos
  - Implementar estratégias específicas por tipo de conteúdo
  - Preservar metadados e contexto em cada chunk
  - _Requisitos: 4.3, 4.4_

- [ ] 2.4 Integrar geração de embeddings Jina v4
  - Conectar com API Jina v4 para geração de embeddings
  - Implementar processamento em lotes para eficiência
  - Adicionar retry automático e tratamento de falhas
  - Armazenar embeddings no banco de dados vetorial
  - _Requisitos: 4.4, 3.2_

- [ ] 2.5 Implementar manage-rag-documents Edge Function
  - Criar função para listagem de documentos com filtros
  - Implementar operações de edição e exclusão de documentos
  - Adicionar funcionalidade de reprocessamento de documentos
  - Criar sistema de busca e paginação eficiente
  - _Requisitos: 4.5, 5.4_

- [ ] 3. Desenvolver sistema de memória híbrida
  - Implementar Edge Function para geração automática de resumos
  - Criar sistema de busca semântica em mensagens históricas
  - Desenvolver Context Builder para agregação de contexto holístico
  - Integrar com histórico de redações e plano de estudos
  - _Requisitos: 3.1, 3.2, 3.3, 3.4, 3.5_

- [ ] 3.1 Implementar update-chat-summary Edge Function
  - Criar função para geração automática de resumos de conversa
  - Implementar trigger a cada 10 mensagens ou fim de sessão
  - Integrar com modelo LLM configurado no admin para geração de resumos
  - Gerar e armazenar embeddings dos resumos usando Jina v4
  - _Requisitos: 3.1, 3.2_

- [ ] 3.2 Desenvolver sistema de busca semântica histórica
  - Implementar busca vetorial em chat_message_embeddings
  - Criar algoritmo de ranking por similaridade e relevância temporal
  - Adicionar filtros por tipo de mensagem e período
  - Otimizar consultas para performance sub-500ms
  - _Requisitos: 3.4, 3.5_

- [ ] 3.3 Criar Context Builder holístico
  - Implementar agregação de contexto de múltiplas fontes
  - Integrar resumo de curto prazo, busca de longo prazo e histórico de redações
  - Adicionar acesso ao plano de estudos atual do aluno
  - Implementar busca na base RAG quando relevante
  - _Requisitos: 1.2, 3.5_

- [ ] 3.4 Integrar histórico de redações e correções
  - Conectar com tabelas existentes de redações e correções
  - Implementar análise de padrões nas competências
  - Criar sistema para identificar tendências de melhoria ou dificuldade
  - Adicionar contexto sobre progresso do aluno
  - _Requisitos: 1.2, 1.3_

- [ ] 4. Evoluir aluno-chat para Tutor Virtual
  - Implementar Intention Router para classificação de mensagens
  - Desenvolver Function Caller para execução de ações autônomas
  - Integrar Context Builder holístico na geração de respostas
  - Adicionar capacidades proativas baseadas no histórico do aluno
  - _Requisitos: 1.1, 1.2, 1.5, 2.1, 2.2, 2.3_

- [ ] 4.1 Implementar Intention Router
  - Criar classificador de intenções usando modelo LLM configurado no admin
  - Implementar detecção automática de redações (>300 palavras + estrutura)
  - Adicionar classificação de perguntas por competência ENEM
  - Identificar solicitações de atividades de estudo
  - _Requisitos: 1.1, 1.3_

- [ ] 4.2 Desenvolver Function Caller
  - Implementar sistema de execução de ações autônomas
  - Criar função trigger_essay_correction para envio ao pipeline
  - Implementar add_study_activity para adicionar ao plano de estudos
  - Adicionar search_essay_examples para busca na base RAG
  - _Requisitos: 2.1, 2.2, 2.3, 2.4_

- [ ] 4.3 Integrar Context Builder na resposta
  - Conectar Context Builder holístico ao processo de geração de resposta
  - Implementar uso de prompts configurados no admin
  - Adicionar fallback em cascata para modelos LLM
  - Garantir resposta em menos de 3 segundos para 95% dos casos
  - _Requisitos: 1.2, 7.4_

- [ ] 4.4 Implementar capacidades proativas
  - Desenvolver análise automática de padrões nas redações
  - Implementar menções proativas sobre tendências e melhorias
  - Criar sugestões automáticas baseadas no histórico completo
  - Adicionar insights personalizados sobre progresso do aluno
  - _Requisitos: 1.3, 1.5_

- [ ] 4.5 Configurar logging e monitoramento de ações
  - Implementar registro de todas as ações executadas pelo tutor
  - Adicionar métricas de sucesso e falha das ações
  - Criar sistema de auditoria para análise de comportamento
  - Configurar alertas para falhas recorrentes
  - _Requisitos: 2.4, 2.5, 8.3_

- [ ] 5. Desenvolver interface de gestão RAG para administradores
  - Criar página principal de gestão de conteúdo RAG
  - Implementar componente de upload com drag & drop
  - Desenvolver tabela de gestão de documentos com filtros
  - Adicionar dashboard de analytics e métricas
  - _Requisitos: 4.5, 5.1, 5.3, 5.5, 8.1, 8.2_

- [ ] 5.1 Criar página RAGManagement
  - Implementar layout principal da página de gestão RAG
  - Adicionar seções para upload, listagem e analytics
  - Integrar com APIs de backend para carregamento de dados
  - Implementar estados de loading e tratamento de erros
  - _Requisitos: 4.5, 5.5_

- [ ] 5.2 Desenvolver componente UploadSection
  - Implementar interface de drag & drop para upload de arquivos
  - Criar formulário de metadados (título, tipo, competência, tags)
  - Adicionar validação em tempo real de arquivos
  - Implementar indicadores de progresso durante processamento
  - _Requisitos: 5.1, 5.2, 5.3_

- [ ] 5.3 Criar DocumentsTable com funcionalidades avançadas
  - Implementar tabela responsiva para listagem de documentos
  - Adicionar sistema de filtros por tipo, competência e data
  - Implementar busca por conteúdo e ordenação
  - Adicionar ações de edição, exclusão e reprocessamento
  - _Requisitos: 4.5, 5.4, 5.5_

- [ ] 5.4 Implementar dashboard de analytics RAG
  - Criar visualizações de métricas de uso da base RAG
  - Implementar gráficos de performance de busca e processamento
  - Adicionar estatísticas de qualidade dos documentos
  - Criar relatórios exportáveis para administradores
  - _Requisitos: 8.1, 8.2, 8.4_

- [ ] 6. Evoluir interface de chat do aluno
  - Aprimorar componente TutorChat com novas funcionalidades
  - Implementar detecção automática de redações
  - Adicionar indicadores visuais de ações executadas
  - Criar interface para sugestões proativas do tutor
  - _Requisitos: 6.1, 6.2, 6.3, 6.4, 6.5_

- [ ] 6.1 Evoluir componente TutorChat
  - Atualizar interface para suportar ações executadas pelo tutor
  - Implementar detecção automática de redações em tempo real
  - Adicionar botões de ação rápida para sugestões do tutor
  - Integrar feedback visual para ações em andamento
  - _Requisitos: 6.1, 6.2, 6.3_

- [ ] 6.2 Criar componente EssayDetector
  - Implementar detecção automática de textos longos (>300 palavras)
  - Adicionar análise de estrutura de redação
  - Criar interface especial para confirmação de envio
  - Implementar preview da redação antes do envio
  - _Requisitos: 6.2, 1.3_

- [ ] 6.3 Desenvolver MessageBubble aprimorado
  - Atualizar componente para mostrar ações executadas
  - Adicionar timestamps e status de processamento
  - Implementar indicadores de confirmação de ações
  - Criar layout responsivo para diferentes tipos de mensagem
  - _Requisitos: 6.1, 6.4_

- [ ] 6.4 Implementar ActionButtons para sugestões
  - Criar componente para exibir sugestões de ação do tutor
  - Implementar execução rápida de ações sugeridas
  - Adicionar feedback visual durante execução
  - Integrar com sistema de logging de ações
  - _Requisitos: 6.3, 2.4_

- [ ] 7. Implementar atualizações em tempo real
  - Configurar Supabase Realtime para atualizações do plano de estudos
  - Implementar notificações visuais para novas atividades
  - Adicionar indicadores de progresso para correções em andamento
  - Garantir performance com múltiplos usuários simultâneos
  - _Requisitos: 7.1, 7.2, 7.3, 7.5_

- [ ] 7.1 Configurar Supabase Realtime
  - Implementar subscriptions para tabela plan_activities
  - Configurar listeners para atualizações do plano de estudos
  - Adicionar tratamento de reconexão automática
  - Otimizar para performance com múltiplos usuários
  - _Requisitos: 7.1, 7.5_

- [ ] 7.2 Implementar notificações visuais
  - Criar sistema de destaque para novas atividades (5 segundos)
  - Implementar badges e indicadores de novidades
  - Adicionar animações suaves para chamar atenção
  - Configurar sistema de dismiss automático
  - _Requisitos: 7.2_

- [ ] 7.3 Adicionar indicadores de progresso
  - Implementar acompanhamento em tempo real do pipeline de correção
  - Criar indicadores visuais de status de processamento
  - Adicionar estimativas de tempo para conclusão
  - Integrar notificações de conclusão de correção
  - _Requisitos: 7.3_

- [ ] 8. Implementar sistema de analytics e monitoramento
  - Criar Edge Function para coleta de métricas do tutor
  - Implementar dashboard de analytics para administradores
  - Adicionar sistema de alertas para falhas e degradação
  - Configurar relatórios exportáveis de performance
  - _Requisitos: 8.1, 8.2, 8.3, 8.4, 8.5_

- [ ] 8.1 Implementar rag-analytics Edge Function
  - Criar função para coleta de métricas de uso da base RAG
  - Implementar cálculo de scores de relevância e performance
  - Adicionar estatísticas de processamento e armazenamento
  - Configurar agregação de dados por período
  - _Requisitos: 8.2, 8.4_

- [ ] 8.2 Desenvolver dashboard de métricas do tutor
  - Criar visualizações de engajamento e tempo de resposta
  - Implementar métricas de taxa de sucesso de ações
  - Adicionar gráficos de satisfação do usuário
  - Configurar alertas para degradação de performance
  - _Requisitos: 8.1, 8.5_

- [ ] 8.3 Configurar sistema de logging detalhado
  - Implementar logs estruturados para todas as operações
  - Adicionar rastreamento de erros com contexto completo
  - Configurar retenção e rotação de logs
  - Integrar com sistema de alertas automáticos
  - _Requisitos: 8.3, 8.5_

- [ ] 9. Implementar testes automatizados
  - Criar testes unitários para todas as Edge Functions
  - Implementar testes de integração para fluxos completos
  - Adicionar testes de performance para requisitos de tempo
  - Configurar testes end-to-end para interface de usuário
  - _Requisitos: Todos os requisitos de qualidade_

- [ ] 9.1 Criar testes unitários para Edge Functions
  - Implementar testes para upload-rag-document com diferentes tipos de arquivo
  - Criar testes para update-chat-summary com diversos cenários
  - Adicionar testes para aluno-chat evoluído com context builder
  - Testar manage-rag-documents com todas as operações CRUD
  - _Requisitos: Validação de todas as funções_

- [ ] 9.2 Implementar testes de integração
  - Criar testes para fluxo completo de upload e busca RAG
  - Implementar testes para sistema de memória híbrida
  - Adicionar testes para execução de ações do tutor
  - Testar integração entre frontend e backend
  - _Requisitos: Validação de fluxos completos_

- [ ] 9.3 Adicionar testes de performance
  - Implementar testes de tempo de resposta (<3s para chat)
  - Criar testes de throughput para upload de documentos
  - Adicionar testes de busca vetorial (<200ms)
  - Testar comportamento com múltiplos usuários simultâneos
  - _Requisitos: 7.4, performance geral_

- [ ] 10. Configurar deploy e monitoramento em produção
  - Implementar pipeline de CI/CD com testes automáticos
  - Configurar monitoramento de saúde do sistema
  - Adicionar alertas operacionais para administradores
  - Implementar backup automático da base de conhecimento
  - _Requisitos: Operação confiável do sistema_

- [ ] 10.1 Configurar pipeline de CI/CD
  - Implementar deploy automático após aprovação nos testes
  - Configurar deploy gradual com feature flags
  - Adicionar rollback automático em caso de falhas
  - Integrar testes de smoke após deploy
  - _Requisitos: Deploy confiável_

- [ ] 10.2 Implementar monitoramento operacional
  - Configurar métricas de saúde do sistema em tempo real
  - Implementar alertas para falhas críticas
  - Adicionar dashboard de status para administradores
  - Configurar notificações automáticas por email/Slack
  - _Requisitos: 8.5, operação confiável_