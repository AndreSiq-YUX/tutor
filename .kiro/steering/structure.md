# Project Structure & Organization

## Root Directory Layout

```
├── .kiro/                    # Kiro IDE configuration
│   ├── specs/               # Feature specifications
│   └── steering/            # AI assistant guidance rules
├── frontend/                # React frontend application
├── supabase/               # Backend services and database
├── services/               # Shared service utilities
├── Tutor1000-backup/      # Legacy code backup
├── *.md                    # Documentation files
├── *.sql                   # Database migration scripts
├── *.ps1                   # PowerShell deployment scripts
└── package.json            # Root workspace configuration
```

## Frontend Structure (`frontend/`)

```
frontend/
├── src/
│   ├── components/         # React components
│   │   ├── ui/            # Reusable UI components (Radix-based)
│   │   ├── pages/         # Page-specific components
│   │   │   ├── aluno/     # Student-specific pages
│   │   │   ├── professor/ # Teacher-specific pages
│   │   │   └── admin/     # Admin-specific pages
│   │   └── figma/         # Design system components
│   ├── contexts/          # React Context providers
│   ├── services/          # API and external service clients
│   ├── data/             # Static data and mock data
│   └── styles/           # Global CSS and Tailwind styles
├── public/               # Static assets
└── package.json         # Frontend dependencies
```

## Backend Structure (`supabase/`)

```
supabase/
├── functions/            # Edge Functions (Deno/TypeScript)
│   ├── _shared/         # Shared utilities and types
│   ├── _tests/          # Function tests
│   ├── aluno-chat/      # Virtual tutor chat endpoint
│   ├── execute-pipeline/ # Main essay correction pipeline
│   ├── analyze-c1/      # Competency 1 analysis
│   ├── analyze-c2-c3/   # Competencies 2-3 analysis
│   ├── analyze-c4/      # Competency 4 analysis
│   ├── analyze-c5/      # Competency 5 analysis
│   ├── upload-rag-document/ # RAG document processing
│   ├── manage-rag-documents/ # RAG content management
│   ├── rag-search/      # Vector search functionality
│   ├── rag-analytics/   # RAG usage analytics
│   └── update-chat-summary/ # Chat memory management
└── migrations/          # Database schema migrations
```

## Key Component Categories

### UI Components (`frontend/src/components/ui/`)
- Atomic design pattern with Radix UI primitives
- Reusable, accessible components
- Consistent styling with Tailwind CSS variants

### Page Components (`frontend/src/components/pages/`)
- **aluno/**: Student dashboard, chat, study plans, essay submission
- **professor/**: Teacher dashboard, student progress, class management
- **admin/**: Platform administration, user management, RAG content management

### Context Providers (`frontend/src/contexts/`)
- **AppContext**: Global application state
- **UserPreferencesContext**: User settings and preferences
- **GamificationContext**: Badges, progress, achievements
- **NotificationContext**: Toast notifications and alerts

### Services (`frontend/src/services/`)
- **supabase.ts**: Supabase client configuration
- **api.ts**: API wrapper functions
- **mercadopago.ts**: Payment integration

## Edge Functions Architecture

### Shared Utilities (`supabase/functions/_shared/`)
- Common types and interfaces
- Database connection helpers
- AI model integration utilities
- Error handling and logging

### Function Naming Convention
- **Verb-noun pattern**: `execute-pipeline`, `analyze-c1`, `upload-rag-document`
- **Kebab-case**: All lowercase with hyphens
- **Descriptive**: Clear purpose from function name

### Function Structure Pattern
```typescript
// Standard Edge Function structure
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async (req) => {
  // CORS handling
  // Authentication check
  // Input validation
  // Business logic
  // Response formatting
  // Error handling
})
```

## File Naming Conventions

### React Components
- **PascalCase**: `TutorChat.tsx`, `RAGManagement.tsx`
- **Descriptive names**: Component purpose clear from name
- **Co-located files**: Component + styles + tests in same directory when complex

### Database Files
- **Kebab-case**: `create-chat-messages-table.sql`
- **Descriptive prefixes**: `fix-`, `create-`, `alter-`
- **Chronological ordering**: Date prefixes when needed

### Documentation
- **UPPERCASE**: `README.md`, `IMPLEMENTATION_PLAN.md`
- **Descriptive**: Purpose clear from filename
- **Language suffix**: `Documentação Completa.md` (Portuguese content)

## Import/Export Patterns

### Absolute Imports (Frontend)
```typescript
// Use @ alias for src directory
import { Button } from "@/components/ui/button"
import { useAppContext } from "@/contexts/AppContext"
```

### Barrel Exports
```typescript
// components/ui/index.ts
export { Button } from "./button"
export { Input } from "./input"
export { Dialog } from "./dialog"
```

## Configuration Files Location

### Environment Variables
- **Frontend**: `frontend/.env` (Vite prefixed variables)
- **Backend**: Supabase dashboard configuration
- **Examples**: `.env.example` files for reference

### Build Configuration
- **Vite**: `frontend/vite.config.js`
- **Tailwind**: `frontend/tailwind.config.js`
- **TypeScript**: `frontend/tsconfig.json`
- **Vercel**: `vercel.json` (root level)

## Development Workflow

### Feature Development
1. Create spec in `.kiro/specs/` if complex feature
2. Implement backend Edge Functions first
3. Create/update database migrations
4. Implement frontend components
5. Update documentation

### Component Development
1. Start with UI component in `components/ui/`
2. Create page-specific wrapper in `components/pages/`
3. Add to appropriate page route
4. Test with mock data before API integration