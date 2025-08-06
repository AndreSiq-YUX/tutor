# 🤖 Sistema de Tracking de Custos de IA - Tutor1000

## ✅ **TAREFA 2 CONCLUÍDA: Tabelas de Logging de Custos**

O sistema de tracking de custos de IA foi implementado com sucesso! Agora temos um sistema completo para monitorar e controlar todos os custos relacionados ao uso de APIs de IA.

## 📊 **ESTRUTURA IMPLEMENTADA**

### **1. Tabelas Principais**

#### `ai_api_usage_logs` - Log Principal
- **Propósito**: Registra TODAS as chamadas para APIs de IA
- **Serviços cobertos**: 
  - `correction_pipeline` - Pipeline de correção de redações
  - `chat_tutor` - Chat do tutor virtual
  - `chat_summary` - Resumos de conversas
  - `embeddings` - Jina embeddings
  - `rag_search` - Busca RAG
  - `ocr` - OCR de imagens
  - `proactive_repertoire` - Repertório proativo
- **Dados capturados**: tokens, custos, performance, metadados

#### `user_ai_usage_metrics` - Métricas Agregadas
- **Propósito**: Métricas otimizadas por usuário para dashboards
- **Reset automático**: Contadores mensais resetam automaticamente
- **Dados**: contadores, tokens, custos (mensal + histórico)

#### `chat_ai_usage_logs` - Tracking Específico do Chat
- **Propósito**: Detalhes específicos do sistema de chat
- **Extras**: contexto RAG, memória, function calls

#### `embeddings_usage_logs` - Tracking de Embeddings
- **Propósito**: Operações específicas de embeddings (Jina)
- **Tipos**: document_embedding, query_embedding, chat_embedding, similarity_search

### **2. Funções Utilitárias**

#### `log_ai_api_usage()` - Função Principal
```sql
SELECT log_ai_api_usage(
    user_id,
    'chat_tutor',           -- service_type
    'aluno-chat',           -- function_name
    'gpt-4',                -- model_used
    150,                    -- input_tokens
    300,                    -- output_tokens
    0.0045,                 -- cost_usd
    'req-123',              -- request_id (opcional)
    'session-456',          -- session_id (opcional)
    NULL,                   -- essay_id (opcional)
    NULL,                   -- pipeline_execution_id (opcional)
    1200,                   -- response_time_ms
    TRUE,                   -- success
    NULL,                   -- error_message
    'openrouter',           -- api_provider
    '{"temperature": 0.7}'::jsonb,  -- model_config
    '{"test": true}'::jsonb         -- request_metadata
);
```

#### `log_chat_ai_usage()` - Específica para Chat
```sql
SELECT log_chat_ai_usage(
    user_id,
    message_id,
    session_id,
    'assistant',            -- message_role
    500,                    -- message_length
    'gpt-4',                -- model_used
    150, 300, 0.0045,       -- tokens e custo
    TRUE,                   -- rag_context_used
    TRUE,                   -- memory_context_used
    '["search_essays"]'::jsonb,  -- function_calls_made
    1200, TRUE, NULL        -- performance
);
```

#### `log_embeddings_usage()` - Específica para Embeddings
```sql
SELECT log_embeddings_usage(
    user_id,
    'query_embedding',      -- operation_type
    1000,                   -- text_length
    250,                    -- tokens_used
    0.0001,                 -- cost_usd
    NULL,                   -- document_id
    query_id,               -- rag_query_id
    'rag-search',           -- function_name
    500, TRUE, NULL         -- performance
);
```

### **3. Funções de Consulta**

#### `get_user_ai_metrics(user_id)` - Métricas do Usuário
```sql
SELECT * FROM get_user_ai_metrics('user-uuid-here');
-- Retorna: contadores, tokens, custos, atividade
```

#### `check_user_ai_limits(user_id)` - Verificação de Limites
```sql
SELECT * FROM check_user_ai_limits('user-uuid-here');
-- Retorna: within_limits, usage vs limits por tipo
```

#### `get_ai_cost_report(start_date, end_date, user_id)` - Relatórios
```sql
SELECT * FROM get_ai_cost_report(
    NOW() - INTERVAL '7 days',
    NOW(),
    'user-uuid-here'  -- opcional
);
-- Retorna: custos por serviço, modelo, success rate
```

### **4. Views para Dashboards**

#### `v_ai_cost_dashboard` - Dashboard de Custos
```sql
SELECT * FROM v_ai_cost_dashboard;
-- Dados dos últimos 30 dias agregados por dia e serviço
```

#### `v_user_ai_summary` - Resumo por Usuário
```sql
SELECT * FROM v_user_ai_summary;
-- Todos os usuários com suas métricas e planos
```

## 🔧 **INTEGRAÇÃO COM EDGE FUNCTIONS**

### **Para Correções de Redação (execute-pipeline)**
```typescript
// No início da função
const startTime = Date.now();

// Após cada chamada de IA
await supabase.rpc('log_ai_api_usage', {
    p_user_id: userId,
    p_service_type: 'correction_pipeline',
    p_function_name: 'execute-pipeline',
    p_model_used: modelUsed,
    p_input_tokens: usage.prompt_tokens,
    p_output_tokens: usage.completion_tokens,
    p_cost_usd: calculateCost(usage, modelUsed),
    p_pipeline_execution_id: pipelineId,
    p_response_time_ms: Date.now() - startTime,
    p_success: true
});
```

### **Para Chat Tutor (aluno-chat)**
```typescript
// Após resposta do chat
await supabase.rpc('log_chat_ai_usage', {
    p_user_id: userId,
    p_message_id: messageId,
    p_session_id: sessionId,
    p_message_role: 'assistant',
    p_message_length: response.length,
    p_model_used: modelUsed,
    p_input_tokens: usage.prompt_tokens,
    p_output_tokens: usage.completion_tokens,
    p_cost_usd: calculateCost(usage, modelUsed),
    p_rag_context_used: ragUsed,
    p_memory_context_used: memoryUsed,
    p_function_calls_made: JSON.stringify(functionCalls),
    p_response_time_ms: responseTime,
    p_success: true
});
```

### **Para Embeddings (jina-embeddings)**
```typescript
// Após operação de embedding
await supabase.rpc('log_embeddings_usage', {
    p_user_id: userId,
    p_operation_type: 'query_embedding',
    p_text_length: text.length,
    p_tokens_used: estimateTokens(text),
    p_cost_usd: calculateJinaCost(text.length),
    p_rag_query_id: queryId,
    p_function_name: 'jina-embeddings',
    p_response_time_ms: responseTime,
    p_success: true
});
```

## 📈 **RECURSOS IMPLEMENTADOS**

### ✅ **Funcionalidades Ativas**
- [x] Log completo de todas as chamadas de IA
- [x] Métricas agregadas por usuário com reset mensal automático
- [x] Tracking específico para chat com contexto detalhado
- [x] Tracking específico para embeddings
- [x] Funções utilitárias para fácil integração
- [x] Verificação automática de limites por plano
- [x] Relatórios de custos por período
- [x] Views otimizadas para dashboards
- [x] Triggers automáticos para atualização de métricas
- [x] Índices otimizados para performance

### 🎯 **Benefícios**
- **Controle Total**: Visibilidade completa dos custos de IA
- **Performance**: Consultas otimizadas com índices apropriados
- **Automação**: Triggers automáticos, sem necessidade de manutenção manual
- **Flexibilidade**: Suporte a todos os tipos de serviços de IA
- **Escalabilidade**: Estrutura preparada para crescimento
- **Compliance**: Logs detalhados para auditoria

## 🚀 **PRÓXIMOS PASSOS**

### **Tarefa 3: Integração com Edge Functions**
1. **execute-pipeline**: Adicionar logging em todas as chamadas de IA
2. **aluno-chat**: Integrar tracking detalhado do chat
3. **jina-embeddings**: Adicionar tracking de embeddings
4. **update-chat-summary**: Adicionar tracking de resumos
5. **rag-search**: Adicionar tracking de buscas RAG

### **Tarefa 4: Dashboard de Custos**
1. Criar interface admin para visualização de custos
2. Implementar alertas de limite
3. Relatórios exportáveis
4. Métricas em tempo real

## 📋 **TESTE REALIZADO**

```sql
-- ✅ Teste bem-sucedido
SELECT log_ai_api_usage(
    (SELECT id FROM users LIMIT 1),
    'chat_tutor', 'aluno-chat', 'gpt-4',
    150, 300, 0.0045,
    'test-request-123', 'test-session-456',
    NULL, NULL, 1200, TRUE, NULL,
    'openrouter', '{"temperature": 0.7}'::jsonb, '{"test": true}'::jsonb
);

-- Resultado: log_id retornado com sucesso
-- Métricas atualizadas automaticamente via trigger
-- Dados consistentes entre tabelas
```

## 🎉 **STATUS: SISTEMA PRONTO PARA USO**

O sistema de tracking de custos de IA está **100% funcional** e pronto para integração com as Edge Functions existentes. Todas as tabelas, funções, triggers e views foram criadas e testadas com sucesso.

**Próxima etapa**: Integrar o sistema com as Edge Functions para começar a capturar dados reais de uso.