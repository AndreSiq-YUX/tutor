# Deploy na Vercel

## Configuração do projeto

- **Root Directory:** repositório raiz (usa `vercel.json` na raiz)
- **Build:** `npm --prefix frontend run build`
- **Output:** `frontend/dist`

## Variáveis de ambiente (Production + Preview)

| Variável | Obrigatório |
|----------|-------------|
| `VITE_SUPABASE_URL` | Sim |
| `VITE_SUPABASE_ANON_KEY` | Sim |
| `VITE_APP_URL` | Sim (URL da Vercel ou domínio custom) |
| `VITE_NODE_ENV` | `production` |
| `VITE_MERCADO_PAGO_PUBLIC_KEY` | Se usar checkout |

**Nunca** configure `SUPABASE_SERVICE_ROLE_KEY` na Vercel.

## Supabase Auth

No painel Supabase → Authentication → URL Configuration:

- **Site URL:** URL da Vercel
- **Redirect URLs:** `https://seu-dominio.vercel.app/**`

## Pós-deploy

1. Testar login e `/aluno/enviar-redacao`
2. Testar `/aluno/chat-ia`
3. Confirmar secrets das Edge Functions no Supabase (OpenRouter, Jina)
