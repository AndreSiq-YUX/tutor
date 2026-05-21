# Segurança — checklist Tutor1000

## Feito nesta reorganização

- Removida `SUPABASE_SERVICE_ROLE_KEY` do `frontend/.env`
- Credenciais Supabase apenas via `VITE_SUPABASE_*` (arquivo local gitignored)
- Chaves hardcoded removidas de `supabase.ts` e teste de conectividade em `api.ts`

## Ação recomendada (você no painel Supabase)

1. **Rotacionar** a service role se ela já foi colocada no frontend ou compartilhada.
2. Revisar **anon key** se o repositório antigo vazou tokens em commits.

## RLS (aplicado em maio/2026)

Migração `20260521120000_rls_sensitive_tables.sql`:

- Aluno acessa apenas registros com `user_id = auth.uid()` (essays, correções, chat, pipeline, etc.)
- Admin com `role = 'admin'` tem políticas amplas onde necessário
- Edge Functions com **service role** continuam operando a pipeline

Teste após RLS: login → enviar redação → chat → perfil → estatísticas.

## Antes de abrir ao público

- Resolver alertas restantes do Supabase Advisor (views SECURITY DEFINER, etc.)
- Não commitar `.env`
- Mercado Pago: usar chaves de **produção** só na Vercel, nunca access token secreto no cliente
