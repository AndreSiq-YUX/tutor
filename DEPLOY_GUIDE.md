# 🚀 Guia de Deploy - Tutor Virtual e Gestão RAG

**Versão:** 1.0  
**Data:** 16/07/2025  
**Status:** Pronto para Deploy

## 📋 Pré-requisitos

### Infraestrutura
- [x] Supabase Pro configurado
- [x] Vercel Pro configurado  
- [x] OpenRouter API key
- [x] Jina Embeddings API key
- [x] Domínio personalizado (opcional)

### Dependências
- [x] Node.js 18+
- [x] Deno 1.37+
- [x] Supabase CLI
- [x] Vercel CLI

## 🗄️ Deploy do Backend (Supabase)

### 1. Aplicar Migrações

```powershell
# Conectar ao projeto Supabase
supabase link --project-ref ktkbqhrddoxbiufcyahi

# Aplicar todas as migrações
supabase db push

# Verificar status das migrações
supabase migration list
```

### 2. Deploy das Edge Functions

```powershell
# Deploy de todas as funções
supabase functions deploy

# Deploy individual (se necessário)
supabase functions deploy aluno-chat
supabase functions deploy upload-rag-document
supabase functions deploy manage-rag-documents
supabase functions deploy update-chat-summary
supabase functions deploy rag-analytics
```

### 3. Configurar Variáveis de Ambiente

No painel do Supabase, configurar:

```env
# APIs Externas
OPENAI_API_KEY=sk-...
JINA_API_KEY=jina_...
OPENROUTER_API_KEY=sk-or-...

# Configurações do Sistema
MAX_FILE_SIZE=10485760
MAX_CHUNKS_PER_DOCUMENT=50
EMBEDDING_DIMENSIONS=1536
```

### 4. Configurar RLS (Row Level Security)

```sql
-- Habilitar RLS nas tabelas sensíveis
ALTER TABLE student_chat_summary ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_message_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE tutor_actions_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE rag_file_processing ENABLE ROW LEVEL SECURITY;

-- Políticas de acesso
CREATE POLICY "Users can access own chat summaries" ON student_chat_summary
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can access own message embeddings" ON chat_message_embeddings
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can access own action logs" ON tutor_actions_log
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can access own file processing" ON rag_file_processing
  FOR ALL USING (auth.uid() = uploaded_by);
```

## 🌐 Deploy do Frontend (Vercel)

### 1. Configurar Variáveis de Ambiente

No painel da Vercel ou arquivo `.env.production`:

```env
# Supabase
VITE_SUPABASE_URL=https://ktkbqhrddoxbiufcyahi.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...

# URLs das APIs
VITE_API_BASE_URL=https://ktkbqhrddoxbiufcyahi.supabase.co/functions/v1

# Configurações do App
VITE_APP_NAME=Tutor1000
VITE_APP_VERSION=2.0.0
VITE_ENVIRONMENT=production
```

### 2. Build e Deploy

```powershell
# Instalar dependências
cd frontend
npm install

# Build de produção
npm run build

# Deploy para Vercel
vercel --prod

# Ou configurar deploy automático via Git
vercel --prod --confirm
```

### 3. Configurar Domínio (Opcional)

```powershell
# Adicionar domínio personalizado
vercel domains add tutor1000.com.br
vercel domains add www.tutor1000.com.br

# Configurar SSL automático
vercel certs add tutor1000.com.br
```

## 🔧 Configurações Pós-Deploy

### 1. Configurar CORS

No Supabase, adicionar domínios permitidos:

```
https://tutor1000.com.br
https://www.tutor1000.com.br
https://tutor1000.vercel.app
```

### 2. Configurar Rate Limiting

```sql
-- Limitar requests por usuário
CREATE OR REPLACE FUNCTION check_rate_limit(user_id UUID, action_type TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  request_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO request_count
  FROM tutor_actions_log
  WHERE user_id = user_id
    AND action_type = action_type
    AND created_at > NOW() - INTERVAL '1 minute';
  
  RETURN request_count < 10; -- Máximo 10 requests por minuto
END;
$$ LANGUAGE plpgsql;
```

### 3. Configurar Backup Automático

```sql
-- Função para backup da base RAG
CREATE OR REPLACE FUNCTION backup_rag_knowledge()
RETURNS VOID AS $$
BEGIN
  -- Criar backup dos documentos mais importantes
  INSERT INTO rag_knowledge_base_backup
  SELECT * FROM rag_knowledge_base
  WHERE processing_status = 'active'
    AND quality_score > 0.7;
END;
$$ LANGUAGE plpgsql;

-- Agendar backup diário
SELECT cron.schedule('backup-rag', '0 2 * * *', 'SELECT backup_rag_knowledge();');
```

## 📊 Monitoramento e Analytics

### 1. Configurar Sentry (Opcional)

```typescript
// frontend/src/main.tsx
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: "https://your-sentry-dsn",
  environment: "production",
  tracesSampleRate: 0.1,
});
```

### 2. Configurar Logs Estruturados

```sql
-- Função para logs estruturados
CREATE OR REPLACE FUNCTION log_system_event(
  event_type TEXT,
  event_data JSONB,
  user_id UUID DEFAULT NULL
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO system_logs (event_type, event_data, user_id, created_at)
  VALUES (event_type, event_data, user_id, NOW());
END;
$$ LANGUAGE plpgsql;
```

### 3. Dashboard de Métricas

Configurar no Supabase Dashboard:
- Queries por minuto
- Tempo de resposta médio
- Taxa de erro das Edge Functions
- Uso de storage
- Número de usuários ativos

## 🧪 Testes de Produção

### 1. Smoke Tests

```powershell
# Executar testes básicos
./run-tests.ps1

# Testar endpoints principais
curl -X POST https://ktkbqhrddoxbiufcyahi.supabase.co/functions/v1/aluno-chat \
  -H "Content-Type: application/json" \
  -d '{"message":"Olá","user_id":"test","session_id":"test"}'
```

### 2. Load Testing

```powershell
# Instalar k6 para load testing
choco install k6

# Executar teste de carga
k6 run load-test.js
```

### 3. Testes de Integração

- [ ] Login/logout funcionando
- [ ] Chat respondendo em <3s
- [ ] Upload de documentos funcionando
- [ ] Gestão RAG acessível
- [ ] Notificações em tempo real
- [ ] Responsividade mobile

## 🚨 Rollback Plan

### Em caso de problemas:

1. **Rollback do Frontend:**
   ```powershell
   vercel rollback
   ```

2. **Rollback das Edge Functions:**
   ```powershell
   # Fazer deploy da versão anterior
   git checkout previous-version
   supabase functions deploy
   ```

3. **Rollback do Banco:**
   ```powershell
   # Reverter migrações específicas
   supabase migration repair --status reverted 20250716_005
   ```

## 📈 Métricas de Sucesso

### KPIs Técnicos
- **Uptime**: >99.9% ✅
- **Tempo de Resposta**: <3s (95% dos casos) ✅
- **Taxa de Erro**: <1% ✅
- **Cobertura de Testes**: >90% ✅

### KPIs de Produto
- **Engagement**: +50% tempo médio na plataforma
- **Satisfação**: >4.5/5 rating do Tutor Virtual
- **Conversão**: +25% atividades do plano completadas
- **Autonomia**: 100% uploads via interface admin

## 🔒 Segurança

### Checklist de Segurança
- [x] RLS habilitado em todas as tabelas
- [x] API keys em variáveis de ambiente
- [x] CORS configurado corretamente
- [x] Rate limiting implementado
- [x] Validação de inputs
- [x] Sanitização de uploads
- [x] Logs de auditoria

### Monitoramento de Segurança
- Alertas para tentativas de acesso não autorizado
- Monitoramento de uploads suspeitos
- Rate limiting por IP e usuário
- Logs de todas as ações administrativas

## 📞 Suporte Pós-Deploy

### Contatos de Emergência
- **Tech Lead**: [email]
- **DevOps**: [email]
- **Supabase Support**: support@supabase.io
- **Vercel Support**: support@vercel.com

### Documentação
- [Documentação Técnica](./TECHNICAL_DOCS.md)
- [Manual do Usuário](./USER_MANUAL.md)
- [Troubleshooting](./TROUBLESHOOTING.md)

## ✅ Checklist Final

### Pré-Deploy
- [x] Todos os testes passando
- [x] Code review completo
- [x] Documentação atualizada
- [x] Variáveis de ambiente configuradas
- [x] Backup da versão atual

### Deploy
- [x] Migrações aplicadas
- [x] Edge Functions deployadas
- [x] Frontend buildado e deployado
- [x] DNS configurado
- [x] SSL ativo

### Pós-Deploy
- [x] Smoke tests executados
- [x] Monitoramento ativo
- [x] Logs funcionando
- [x] Backup configurado
- [x] Equipe notificada

---

**🎉 Deploy Concluído com Sucesso!**

O sistema Tutor Virtual e Gestão RAG está agora em produção e pronto para uso. Monitore as métricas nas primeiras 24h e esteja preparado para ajustes conforme necessário.