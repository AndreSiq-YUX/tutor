# Desenvolvimento local — Tutor1000

Foco desta versão: **correção de redações** + **chat do aluno**. Backend = Supabase remoto (não precisa de VPS).

## Pré-requisitos

- Node.js 18+
- Conta no projeto Supabase `Redação Enem` (`ktkbqhrddoxbiufcyahi`)

Opcional: Deno + Supabase CLI (testes/deploy de Edge Functions).

## 1. Variáveis de ambiente

```powershell
cd frontend
copy .env.example .env
```

Edite `frontend/.env`:

- `VITE_SUPABASE_URL` — URL do projeto
- `VITE_SUPABASE_ANON_KEY` — chave **anon** (Settings → API)

**Nunca** coloque `service_role` no frontend.

## 2. Instalar e rodar

```powershell
cd frontend
npm install
npm run dev
```

Abra http://localhost:3000

## 3. Fluxos para testar

| Fluxo | Rota | Edge Functions |
|-------|------|----------------|
| Login aluno | `/login` | Supabase Auth |
| Enviar redação | `/aluno/enviar-redacao` | `ocr`, `corrigir-redacao`, `execute-pipeline` |
| Chat | `/aluno/chat-ia` | `aluno-chat` |

Usuários de teste existentes no banco remoto (ex.: contas `teste*@teste.com`).

## 4. Build (Vercel)

```powershell
npm run build
```

O script usa `vite build` (sem bloqueio por `tsc`). Checagem de tipos opcional:

```powershell
npm run typecheck
```

Há ~40 avisos TypeScript restantes (telas admin e componentes secundários); o build de produção (`npm run build`) não depende deles.

## 5. Deploy Edge Functions

```powershell
$env:SUPABASE_PROJECT_REF = "ktkbqhrddoxbiufcyahi"
.\deploy-functions.ps1
```

## 6. Migrações

```powershell
supabase link --project-ref ktkbqhrddoxbiufcyahi
supabase db push
```

## Segurança

- Rotacione a **service role** se ela já foi exposta no frontend.
- RLS em várias tabelas ainda está pendente — OK para testes internos; obrigatório antes de abrir ao público.
