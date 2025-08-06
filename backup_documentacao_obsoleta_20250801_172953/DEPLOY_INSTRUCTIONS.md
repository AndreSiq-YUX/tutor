# Instruções de Deploy - Integração Editor de Prompts

## ✅ Status: Pronto para Deploy

Todas as Edge Functions foram atualizadas para usar os prompts do Editor de Prompts.

## 📋 Passos para Deploy

### 1. Aplicar Migração de Prompts
**IMPORTANTE:** Execute primeiro a migração no Supabase SQL Editor:

```sql
-- Copie e cole todo o conteúdo do arquivo:
-- supabase/migrations/20250115_prompts_system.sql
```

### 2. Configurar Prompts
Depois execute o arquivo `final-prompts-setup.sql`:

Este script vai configurar todos os prompts automaticamente.

### 3. Deploy das Edge Functions
Execute o script de deploy das funções:

```powershell
# Deploy das funções atualizadas
./deploy-functions.ps1
```

Ou deploy individual:
```bash
supabase functions deploy analyze-c1
supabase functions deploy analyze-c2-c3
supabase functions deploy analyze-c4
supabase functions deploy analyze-c5
supabase functions deploy generate-synthesis
```

### 4. Testar a Integração

1. **Acesse o Editor de Prompts:**
   - Vá para `/admin/editor-prompts`
   - Verifique se todos os prompts estão listados e ativos

2. **Teste uma Edição:**
   - Edite o prompt `correcao_c1`
   - Salve as alterações
   - Execute uma correção de redação
   - Verifique se as mudanças foram aplicadas

3. **Verificar Logs:**
   - Monitore os logs das Edge Functions
   - Confirme que não há erros de "prompt não encontrado"

## 🔧 Funções Atualizadas

| Função | Prompt Usado | Status |
|--------|-------------|--------|
| `analyze-c1` | `correcao_c1` | ✅ Atualizada |
| `analyze-c2-c3` | `correcao_c2` + `correcao_c3` | ✅ Atualizada |
| `analyze-c4` | `correcao_c4` | ✅ Atualizada |
| `analyze-c5` | `correcao_c5` | ✅ Atualizada |
| `generate-synthesis` | `sintese_final` | ✅ Atualizada |
| `aluno-chat` | `ia_chat` | ✅ Já funcionava |
| `rag-search` | `ia_chat` | ✅ Já funcionava |

## 🎯 Benefícios Após Deploy

- ✅ Prompts editáveis em tempo real via interface admin
- ✅ Não precisa mais fazer deploy para alterar prompts
- ✅ Controle de versão automático dos prompts
- ✅ Métricas de uso e performance
- ✅ Testes A/B de diferentes prompts
- ✅ Configuração dinâmica de modelos IA

## 🚨 Possíveis Problemas

### Erro: "Prompt não encontrado"
**Solução:** Verifique se o prompt está ativo:
```sql
SELECT task_id, status FROM llm_prompts WHERE task_id = 'correcao_c1';
UPDATE llm_prompts SET status = 'ativo' WHERE task_id = 'correcao_c1';
```

### Erro: "API key não encontrada"
**Solução:** Verifique se as chaves estão na tabela correta:
```sql
SELECT servico, ativo FROM api_keys_config WHERE servico = 'openrouter';
```

### Erro: "Modelo não encontrado"
**Solução:** Verifique se o modelo está configurado:
```sql
SELECT task_id, modelo_recomendado FROM llm_prompts WHERE task_id = 'correcao_c1';
```

## ✅ Checklist Final

- [ ] Script SQL executado com sucesso
- [ ] Edge Functions deployadas
- [ ] Editor de Prompts acessível
- [ ] Teste de edição de prompt realizado
- [ ] Correção de redação testada
- [ ] Logs verificados sem erros

**🎉 Após completar todos os passos, o Editor de Prompts estará totalmente integrado e funcional!**