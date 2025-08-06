# Technology Stack & Build System

## Core Technologies

### Frontend
- **React 18** with TypeScript for type safety
- **Vite** as build tool and dev server
- **Tailwind CSS v4** for styling with PostCSS
- **Radix UI** components for accessible UI primitives
- **React Router DOM v7** for client-side routing
- **Framer Motion** for animations

### Backend & Infrastructure
- **Supabase** as primary backend (PostgreSQL, Auth, Storage, Edge Functions)
- **Vercel** for frontend hosting and deployment
- **PostgreSQL** with pgvector extension for vector embeddings
- **Supabase Edge Functions** (Deno runtime) for serverless API endpoints

### AI & Machine Learning
- **OpenRouter API** for multi-LLM access (Claude, GPT, Gemini, Mistral, DeepSeek)
- **Jina Embeddings v4** for vector embeddings and RAG
- **Perplexity API** + Tavily API for web search capabilities

### Development Tools
- **TypeScript** for type safety across the stack
- **ESLint** for code linting
- **npm workspaces** for monorepo management
- **PowerShell scripts** for deployment automation

## Build Commands

### Development
```bash
# Start development server
npm run dev

# Frontend only
npm run dev:frontend
cd frontend && npm run dev
```

### Production Build
```bash
# Build entire project
npm run build

# Frontend build
npm run build:frontend
cd frontend && npm run build
```

### Deployment
```bash
# Deploy Supabase Edge Functions
./deploy-functions.ps1

# Deploy to Vercel (automatic on git push to main)
vercel --prod
```

### Testing
```bash
# Run tests
./run-tests.ps1

# Frontend tests
cd frontend && npm run lint
```

## Key Dependencies

### Frontend Core
- `@supabase/supabase-js` - Supabase client
- `react-router-dom` - Routing
- `@radix-ui/*` - UI components
- `lucide-react` - Icons
- `framer-motion` - Animations

### Payment & Integration
- `@mercadopago/sdk-react` - Payment processing
- `mercadopago` - Backend payment integration

### Development
- `typescript` - Type checking
- `@vitejs/plugin-react` - Vite React support
- `tailwindcss` - CSS framework
- `eslint` - Code linting

## Architecture Patterns

### Monorepo Structure
- Root package.json manages workspaces
- Frontend as separate workspace with own dependencies
- Shared scripts at root level

### Edge Functions Pattern
- Deno-based serverless functions in Supabase
- TypeScript with shared utilities in `_shared` folder
- Individual function deployment via PowerShell scripts

### Component Architecture
- Atomic design with ui/ components folder
- Page-specific components in pages/ folder
- Context providers for global state management

## Environment Configuration

### Required Environment Variables
```bash
# Supabase
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=

# OpenRouter AI
OPENROUTER_API_KEY=

# Jina Embeddings
JINA_API_KEY=

# MercadoPago
MERCADOPAGO_ACCESS_TOKEN=
```

## Performance Considerations
- Code splitting with React.lazy()
- Image optimization through Vercel
- Vector search optimization with pgvector indexes
- Edge function caching strategies
- Bundle size monitoring with Vite analyzer