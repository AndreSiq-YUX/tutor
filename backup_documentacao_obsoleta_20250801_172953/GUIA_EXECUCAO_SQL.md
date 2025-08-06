# 🛠️ Guia de Execução - Funções SQL de Qualidade RAG

**Data:** 28/01/2025  
**Objetivo:** Executar as funções SQL de qualidade no Supabase sem erros

---

## 🚨 Problema Identificado

**Erro:** `ERROR: 42P13: cannot change return type of existing function`  
**Causa:** Função já existe com tipo de retorno diferente  
**Solução:** Usar script seguro que remove funções existentes

---

## 📋 Passo a Passo

### **1. Executar Script Seguro**
1. Abra o **Supabase Dashboard**
2. Vá para **SQL Editor**
3. Cole o conteúdo do arquivo `create-quality-analysis-function-safe.sql`
4. Clique em **Run**

### **2. Verificar Execução**
Após executar, você deve ver mensagens como:
```
NOTICE: Coluna quality_score adicionada à tabela rag_knowledge_base
NOTICE: Coluna access_count adicionada à tabela rag_knowledge_base
NOTICE: ✅ Funções de qualidade RAG criadas com sucesso!
```

### **3. Testar Funções**
1. Execute o arquivo `test-quality-functions.sql`
2. Verifique se todas as funções retornam dados
3. Confirme que não há erros

---

## 🔧 O Que o Script Faz

### **Verificações de Segurança**
- ✅ Verifica se colunas necessárias existem
- ✅ Adiciona colunas faltantes automaticamente
- ✅ Remove funções existentes antes de recriar
- ✅ Usa `COALESCE` para valores nulos

### **Colunas Adicionadas (se necessário)**
- `quality_score` - DECIMAL(3,2) - Score de qualidade 0-1
- `access_count` - INTEGER DEFAULT 0 - Contador de acessos
- `last_accessed` - TIMESTAMP - Último acesso
- `is_active` - BOOLEAN DEFAULT true - Status ativo
- `file_size` - BIGINT - Tamanho do arquivo

### **Funções Criadas**
1. **`get_documents_needing_attention()`**
   - Retorna documentos com problemas
   - 5 tipos de issues detectados
   - Score de prioridade 0-10

2. **`get_quality_statistics()`**
   - Estatísticas completas de qualidade
   - Distribuições por faixa
   - Resumo de problemas

3. **`search_rag_documents(...)`**
   - Busca avançada com filtros
   - Paginação integrada
   - Ordenação configurável

### **Índices Criados**
- `idx_rag_knowledge_base_quality_score`
- `idx_rag_knowledge_base_access_count`
- `idx_rag_knowledge_base_upload_date`
- `idx_rag_knowledge_base_is_active`
- `idx_rag_knowledge_base_content_type`
- `idx_rag_knowledge_base_competencia`

---

## 🧪 Testes de Validação

### **Teste 1: Verificar Funções**
```sql
SELECT routine_name FROM information_schema.routines 
WHERE routine_name LIKE '%documents%' OR routine_name LIKE '%quality%';
```

### **Teste 2: Documentos com Problemas**
```sql
SELECT * FROM get_documents_needing_attention() LIMIT 5;
```

### **Teste 3: Estatísticas**
```sql
SELECT get_quality_statistics();
```

### **Teste 4: Busca Avançada**
```sql
SELECT search_rag_documents(null, null, null, null, 'excellent', 'month', null, 'upload_date', 'desc', 1, 5);
```

---

## ⚠️ Possíveis Problemas e Soluções

### **Problema 1: Tabela não existe**
**Erro:** `relation "rag_knowledge_base" does not exist`  
**Solução:** Verificar nome da tabela no seu projeto

### **Problema 2: Permissões**
**Erro:** `permission denied`  
**Solução:** Usar Service Role Key ou executar como admin

### **Problema 3: Coluna não existe**
**Erro:** `column "quality_score" does not exist`  
**Solução:** O script já trata isso automaticamente

### **Problema 4: Função ainda existe**
**Erro:** `function already exists`  
**Solução:** Execute primeiro:
```sql
DROP FUNCTION IF EXISTS get_documents_needing_attention();
DROP FUNCTION IF EXISTS get_quality_statistics();
DROP FUNCTION IF EXISTS search_rag_documents(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER);
```

---

## 📊 Resultados Esperados

### **Após Execução Bem-Sucedida:**
- ✅ 3 funções SQL criadas
- ✅ 6 índices para performance
- ✅ Colunas necessárias adicionadas
- ✅ Sistema de qualidade operacional

### **Funcionalidades Disponíveis:**
- 🎯 Detecção automática de problemas
- 📊 Estatísticas de qualidade em tempo real
- 🔍 Busca avançada com filtros
- ⚡ Performance otimizada com índices

---

## 🚀 Próximos Passos

1. ✅ **Executar SQL** - `create-quality-analysis-function-safe.sql`
2. ✅ **Testar funções** - `test-quality-functions.sql`
3. ⏳ **Deploy Edge Functions** - Atualizar rag-analytics
4. ⏳ **Testar frontend** - Verificar componente DocumentQualityAlerts
5. ⏳ **Executar testes** - `test-rag-sprint-3.ps1`

---

## 📞 Suporte

Se encontrar problemas:
1. Verifique os logs do Supabase
2. Confirme permissões de admin
3. Execute os testes passo a passo
4. Verifique se a tabela `rag_knowledge_base` existe

**Status:** 🟡 **Aguardando execução SQL**  
**Próximo:** Deploy das Edge Functions atualizadas