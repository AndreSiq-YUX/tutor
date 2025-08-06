# Integração do Editor de Prompts com Edge Functions

## Resumo das Mudanças

Todas as Edge Functions de análise agora utilizam os prompts configuráveis do Editor de Prompts em vez de prompts hardcoded.

## Funções Atualizadas

### ✅ `analyze-c1` (Competência 1)
- **Prompt usado:** `correcao_c1`
- **Mudanças:** Busca prompt, modelo e parâmetros do banco
- **RAG:** Habilitado se `context_enabled = true`

### ✅ `analyze-c2-c3` (Competências 2 e 3)
- **Prompts usados:** `correcao_c2` e `correcao_c3`
- **Mudanças:** Combina ambos os prompts em uma única análise
- **RAG:** Habilitado se qualquer um dos prompts tiver `context_enabled = true`

### ✅ `analyze-c4` (Competência 4)
- **Prompt usado:** `correcao_c4`
- **Mudanças:** Busca prompt, modelo e parâmetros do banco
- **RAG:** Habilitado se `context_enabled = true`

### ✅ `analyze-c5` (Competência 5)
- **Prompt usado:** `correcao_c5`
- **Mudanças:** Busca prompt, modelo e parâmetros do banco
- **RAG:** Habilitado se `context_enabled = true`

### ✅ `generate-synthesis` (Síntese Final)
- **Prompt usado:** `sintese_final`
- **Mudanças:** Usa template com placeholders para notas e feedbacks
- **Placeholders:** `{nota_c1}`, `{nota_c2}`, `{nota_c3}`, `{nota_c4}`, `{nota_c5}`, `{nota_final}`, `{feedbacks_individuais}`

### ✅ `aluno-chat` e `rag-search` (Chat)
- **Prompt usado:** `ia_chat`
- **Status:** Já estava implementado corretamente

## Placeholders Suportados

### Prompts de Correção (C1-C5)
- `{redacao}` - Texto da redação a ser analisada
- `{contexto_rag}` - Contexto da base de conhecimento (se habilitado)
- `{tema}` - Tema da redação (apenas C2)

### Prompt de Síntese Final
- `{nota_c1}` a `{nota_c5}` - Notas individuais das competências
- `{nota_final}` - Soma das 5 competências
- `{feedbacks_individuais}` - JSON com feedbacks de cada competência

### Prompt de Chat
- `{rag_context}` - Contexto da base de conhecimento
- `{student_profile}` - Perfil do aluno
- `{chat_history}` - Histórico da conversa

## Configurações Dinâmicas

Todas as funções agora respeitam:
- **Modelo:** `modelo_recomendado` da tabela `llm_prompts`
- **Parâmetros:** `temperatura`, `max_tokens`, `top_p`, `frequency_penalty`, `presence_penalty`
- **RAG:** Habilitado/desabilitado via `context_enabled`
- **Status:** Apenas prompts com `status = 'ativo'` são utilizados

## Tabelas Utilizadas

- `llm_prompts` - Armazena os prompts e configurações
- `api_keys_config` - Chaves de API (OpenRouter, Jina)
- `llm_routing_profiles` - Roteamento de modelos (apenas para chat)

## Limpeza Realizada

- ❌ Removido prompt `chat_ia` duplicado e inativo
- ✅ Mantido apenas `ia_chat` ativo para o sistema de chat

## Como Testar

1. Execute o script `update-prompts-integration.sql`
2. Acesse o Editor de Prompts em `/admin/editor-prompts`
3. Edite qualquer prompt de correção
4. Teste uma correção de redação
5. Verifique se as mudanças foram aplicadas

## Benefícios

- ✅ Prompts editáveis em tempo real via interface admin
- ✅ Versionamento automático de prompts
- ✅ Métricas de uso e performance
- ✅ Testes A/B de prompts
- ✅ Configuração dinâmica de modelos e parâmetros
- ✅ Controle granular de contexto RAG por função