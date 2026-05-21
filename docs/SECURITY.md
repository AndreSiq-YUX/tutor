# Segurança — checklist Tutor1000

## Feito nesta reorganização

- Removida `SUPABASE_SERVICE_ROLE_KEY` do `frontend/.env`
- Credenciais Supabase apenas via `VITE_SUPABASE_*` (arquivo local gitignored)
- Chaves hardcoded removidas de `supabase.ts` e teste de conectividade em `api.ts`

## Ação recomendada (você no painel Supabase)

1. **Rotacionar** a service role se ela já foi colocada no frontend ou compartilhada.
2. Revisar **anon key** se o repositório antigo vazou tokens em commits.

## Antes de abrir ao público

- Habilitar **RLS** em `essays`, `chat_messages`, `pipeline_executions`, etc.
- Resolver alertas do Supabase Advisor (Security)
- Não commitar `.env`
- Mercado Pago: usar chaves de **produção** só na Vercel, nunca access token secreto no cliente
