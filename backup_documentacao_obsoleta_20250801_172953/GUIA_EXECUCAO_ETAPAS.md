# 🛠️ Guia de Execução em Etapas - Correção de Erros SQL

**Data:** 28/01/2025  
**Problema:** Colunas não existem na tabela `rag_knowledge_base`  
**Solução:** Execução em etapas com verificação

---

## 🚨 Erros Identificados

1. **`column "content_type" does not exist`**
2. **`cannot change return type of existing function`**
3. **Estrutura da tabela desconhecida**

---

## 📋 Execução em 3 Etapas

### **ETAPA 1: Verificar Estrutura da Tabela** 🔍

**Arquivo:** `check-table-structure.sql`

1. Abra o **Supabase SQL Editor**
2. Cole e execute o conteúdo de `check-table-structure.sql`
3. **Anote quais colunas existem** na sua tabela

**Resultado esperado:**
```
column_name     | data_type | is_nullable
----------------|-----------|------------
id              | uuid      | NO
titulo          | text      | YES
texto           | text      | YES
upload_date     | timestamp | YES
uploaded_by     | uuid      | YES
...
```

### **ETAPA 2: Executar Funções Minimalistas** ⚡

**Arquivo:** `create-quality-functions-minimal.sql`

1. Execute o arquivo `create-quality-functions-minimal.sql`
2. Este script:
   - ✅ Adiciona apenas 3 colunas essenciais
   - ✅ Cria funções básicas que funcionam
   - ✅ Testa automaticamente as funções

**Resultado esperado:**
```
NOTICE: Coluna quality_score adicionada
NOTICE: Coluna access_count adicionada  
NOTICE: Coluna is_active adicionada
NOTICE: ✅ Função get_documents_needing_attention() criada - 5 documentos com problemas encontrados
NOTICE: ✅ Função get_quality_statistics() criada - Estatísticas geradas
NOTICE: 🚀 Funções de qualidade RAG criadas com sucesso!
```

### **ETAPA 3: Testar Funcionalidades** 🧪

**Testes básicos:**

```sql
-- Teste 1: Documentos com problemas
SELECT * FROM get_documents_needing_attention() LIMIT 3;

-- Teste 2: Estatísticas de qualidade
SELECT get_quality_statistics();

-- Teste 3: Verificar se funções existem
SELECT routine_name FROM information_schema.routines 
WHERE routine_name IN ('get_documents_needing_attention', 'get_quality_statistics');
```

---

## 🎯 O Que as Funções Minimalistas Fazem

### **`get_documents_needing_attention()`**
Detecta 4 tipos de problemas:
- **`no_quality_score`** - Documentos sem análise de qualidade
- **`low_quality`** - Score < 0.4 (40%)
- **`never_accessed`** - Nunca acessados há 6+ meses
- **`outdated`** - Documentos com 1+ ano

### **`get_quality_statistics()`**
Retorna estatísticas JSON:
- Total de documentos
- Distribuição por qualidade
- Distribuição por acessos
- Distribuição por idade
- Contagem de problemas

---

## 🔧 Colunas Adicionadas Automaticamente

O script adiciona apenas 3 colunas essenciais:

```sql
quality_score   DECIMAL(3,2)     -- Score 0.00 a 1.00
access_count    INTEGER DEFAULT 0 -- Contador de acessos
is_active       BOOLEAN DEFAULT true -- Status ativo
```

---

## ✅ Vantagens da Abordagem Minimalista

1. **Compatibilidade** - Funciona com qualquer estrutura de tabela
2. **Segurança** - Não quebra dados existentes
3. **Performance** - Apenas índices essenciais
4. **Simplicidade** - Fácil de entender e manter
5. **Testável** - Testa automaticamente após criação

---

## 🚀 Após Execução Bem-Sucedida

### **Funcionalidades Disponíveis:**
- ✅ Detecção automática de problemas de qualidade
- ✅ Estatísticas em tempo real
- ✅ Sistema de priorização (score 3-10)
- ✅ Recomendações específicas

### **Próximos Passos:**
1. ✅ **Testar Edge Functions** - Verificar se `rag-analytics` funciona
2. ✅ **Testar Frontend** - Componente `DocumentQualityAlerts`
3. ✅ **Deploy completo** - Atualizar todas as funções
4. ✅ **Executar testes** - Script `test-rag-sprint-3.ps1`

---

## 🆘 Se Ainda Houver Erros

### **Erro: Tabela não existe**
```sql
-- Verificar nome exato da tabela
SELECT table_name FROM information_schema.tables 
WHERE table_name LIKE '%rag%' OR table_name LIKE '%knowledge%';
```

### **Erro: Permissão negada**
- Use Service Role Key no Supabase
- Execute como administrador
- Verifique RLS policies

### **Erro: Coluna ainda não existe**
```sql
-- Adicionar manualmente se necessário
ALTER TABLE rag_knowledge_base ADD COLUMN quality_score DECIMAL(3,2);
ALTER TABLE rag_knowledge_base ADD COLUMN access_count INTEGER DEFAULT 0;
ALTER TABLE rag_knowledge_base ADD COLUMN is_active BOOLEAN DEFAULT true;
```

---

## 📊 Status Atual

**Arquivos Criados:**
- ✅ `check-table-structure.sql` - Verificação da estrutura
- ✅ `create-quality-functions-minimal.sql` - Funções básicas
- ✅ `create-quality-analysis-function-safe.sql` - Versão completa (para depois)

**Próxima Ação:**
1. Execute `check-table-structure.sql` primeiro
2. Execute `create-quality-functions-minimal.sql` 
3. Teste as funções
4. Continue com o Sprint 4

**Status:** 🟡 **Aguardando execução das etapas**