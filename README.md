# Tutor1000 — Redação ENEM com IA

Plataforma de correção automática de redações e chat tutor (Supabase + React/Vite).

## Começar em desenvolvimento

Ver **[docs/SETUP_LOCAL.md](docs/SETUP_LOCAL.md)**.

## Deploy

- Frontend: **[docs/VERCEL.md](docs/VERCEL.md)** (`vercel.json` na raiz)
- Edge Functions: `deploy-functions.ps1`
- Migrações: `supabase db push`

## Segurança

**[docs/SECURITY.md](docs/SECURITY.md)** — rotacione service role se foi exposta no frontend.

## Escopo atual

- ✅ Aluno: enviar redação, histórico, chat IA
- ⏸️ Professor: desativado na UI (dados mock no código)
- ⚙️ Admin: disponível para operação interna
