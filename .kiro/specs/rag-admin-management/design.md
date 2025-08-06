# Design Document - Gestão Administrativa de RAG

## Overview

O sistema de gestão administrativa de RAG será implementado como uma extensão do painel administrativo existente, fornecendo uma interface completa para gerenciar a base de conhecimento vetorial. O design foca em usabilidade, performance e integração com os sistemas existentes de tracking de custos e analytics.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    Admin[Admin Interface] --> RAGMgmt[RAG Management Component]
    RAGMgmt --> Upload[Upload Section]
    RAGMgmt --> Docs[Documents Management]
    RAGMgmt --> Analytics[Analytics Dashboard]
    
    Upload --> UploadFunc[upload-rag-document Function]
    Docs --> ManageFunc[manage-rag-documents Function]
    Analytics --> AnalyticsFunc[rag-analytics Function]
    
    UploadFunc --> JinaFunc[jina-embeddings Function]
    ManageFunc --> DB[(Supabase Database)]
    AnalyticsFunc --> DB
    
    JinaFunc --> JinaAPI[Jina AI API]
    JinaFunc --> DB
    
    DB --> RAGTable[rag_knowledge_base]
    DB --> ProcessTable[rag_file_processing]
    DB --> TrackingTable[ai_cost_tracking]
```

### Component Architecture

#### Frontend Components
- **RAGManagement.tsx** (Principal) - Já implementado, precisa de melhorias
- **UploadSection.tsx** - Já implementado, precisa de validação
- **DocumentsTable.tsx** - Novo componente para tabela otimizada
- **AnalyticsDashboard.tsx** - Novo componente para métricas avançadas
- **RAGFilters.tsx** - Novo componente para filtros avançados

#### Backend Edge Functions
- **jina-embeddings** - ✅ Implementado com tracking
- **rag-search** - ✅ Implementado com tracking  
- **upload-rag-document** - ✅ Implementado
- **manage-rag-documents** - ✅ Implementado
- **rag-analytics** - ❌ Precisa ser criado

## Components and Interfaces

### 1. RAG Management Interface

#### Estado Principal
```typescript
interface RAGManagementState {
  activeTab: 'documents' | 'upload' | 'analytics';
  documents: Document[];
  analytics: Analytics | null;
  loading: boolean;
  filters: DocumentFilters;
  pagination: PaginationState;
}

interface DocumentFilters {
  content_type: string;
  competencia: string;
  status: string;
  search: string;
  date_range: [Date, Date] | null;
}
```

#### Operações Principais
```typescript
interface RAGOperations {
  loadDocuments(filters: DocumentFilters, pagination: PaginationState): Promise<DocumentsResponse>;
  uploadDocument(file: File, metadata: DocumentMetadata): Promise<UploadResponse>;
  deleteDocument(documentId: string): Promise<void>;
  reprocessDocument(documentId: string): Promise<void>;
  loadAnalytics(period: number): Promise<Analytics>;
}
```

### 2. Upload System

#### Fluxo de Upload
1. **Validação Frontend**: Tipo de arquivo, tamanho, metadados obrigatórios
2. **Processamento**: Chunking inteligente baseado no tipo de conteúdo
3. **Embedding Generation**: Jina v4 com tracking de custos
4. **Armazenamento**: Salvar chunks na `rag_knowledge_base`
5. **Feedback**: Status em tempo real e notificações

#### Tipos de Conteúdo Suportados
```typescript
type ContentType = 
  | 'cartilha'           // Cartilha oficial do ENEM
  | 'redacao_modelo'     // Redações modelo nota 1000
  | 'guia_gramatical'    // Guias de gramática e linguística
  | 'repertorio'         // Repertórios socioculturais
  | 'exercicio'          // Exercícios e atividades
  | 'exemplo';           // Exemplos e casos práticos

type Competencia = 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'geral';
```

### 3. Documents Management

#### Funcionalidades da Tabela
- **Visualização**: Lista paginada com informações essenciais
- **Filtros**: Por tipo, competência, status, data, qualidade
- **Busca**: Full-text search no título e conteúdo
- **Ações**: Visualizar, editar metadados, reprocessar, deletar
- **Bulk Operations**: Operações em lote para múltiplos documentos

#### Estados dos Documentos
```typescript
type ProcessingStatus = 
  | 'active'        // Documento ativo e disponível
  | 'processing'    // Sendo processado
  | 'reprocessing'  // Sendo reprocessado
  | 'error'         // Erro no processamento
  | 'inactive';     // Inativo/arquivado
```

### 4. Analytics Dashboard

#### Métricas Principais
```typescript
interface RAGAnalytics {
  overview: {
    total_documents: number;
    active_documents: number;
    total_chunks: number;
    storage_size_mb: number;
    documents_by_type: Record<ContentType, number>;
    documents_by_competencia: Record<Competencia, number>;
  };
  
  processing: {
    total_uploads: number;
    success_rate: number;
    avg_processing_time_ms: number;
    failed_uploads: number;
    reprocessing_count: number;
  };
  
  usage: {
    total_queries: number;
    avg_response_time_ms: number;
    avg_results_count: number;
    top_searched_terms: Array<{term: string, count: number}>;
    most_accessed_documents: Array<{id: string, title: string, access_count: number}>;
  };
  
  costs: {
    total_embedding_cost_usd: number;
    total_search_cost_usd: number;
    monthly_cost_trend: Array<{month: string, cost: number}>;
    cost_by_operation: Record<string, number>;
  };
  
  quality: {
    avg_quality_score: number;
    documents_by_quality: Record<string, number>;
    low_quality_documents: Array<{id: string, title: string, score: number}>;
  };
}
```

## Data Models

### Database Schema Extensions

#### Tabela `rag_knowledge_base` (Extensões)
```sql
-- Campos adicionais para melhor gestão
ALTER TABLE rag_knowledge_base ADD COLUMN IF NOT EXISTS 
  chunk_index INTEGER DEFAULT 0,
  chunk_count INTEGER DEFAULT 1,
  parent_document_id UUID REFERENCES rag_knowledge_base(id),
  embedding_model TEXT DEFAULT 'jina-embeddings-v2-base-pt',
  embedding_dimensions INTEGER DEFAULT 1024,
  late_chunking BOOLEAN DEFAULT false,
  quality_metrics JSONB DEFAULT '{}',
  last_reprocessed TIMESTAMP WITH TIME ZONE,
  reprocess_count INTEGER DEFAULT 0;
```

#### Nova Tabela `rag_analytics_cache`
```sql
CREATE TABLE rag_analytics_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cache_key TEXT UNIQUE NOT NULL,
  data JSONB NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### Nova Tabela `rag_queries`
```sql
CREATE TABLE rag_queries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  query_text TEXT NOT NULL,
  results_count INTEGER DEFAULT 0,
  response_time_ms INTEGER,
  context_used BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Funções SQL Necessárias

#### 1. `get_rag_statistics()`
```sql
CREATE OR REPLACE FUNCTION get_rag_statistics()
RETURNS TABLE (
  total_documents BIGINT,
  active_documents BIGINT,
  total_chunks BIGINT,
  avg_quality_score NUMERIC,
  documents_by_type JSONB,
  documents_by_competencia JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) as total_documents,
    COUNT(*) FILTER (WHERE processing_status = 'active') as active_documents,
    SUM(chunk_count) as total_chunks,
    AVG(quality_score) as avg_quality_score,
    jsonb_object_agg(content_type, type_count) as documents_by_type,
    jsonb_object_agg(competencia, comp_count) as documents_by_competencia
  FROM (
    SELECT 
      content_type,
      competencia,
      chunk_count,
      quality_score,
      processing_status,
      COUNT(*) OVER (PARTITION BY content_type) as type_count,
      COUNT(*) OVER (PARTITION BY competencia) as comp_count
    FROM rag_knowledge_base
    WHERE parent_document_id IS NULL -- Apenas documentos principais
  ) stats;
END;
$$ LANGUAGE plpgsql;
```

#### 2. `cleanup_old_embeddings(days_old INTEGER)`
```sql
CREATE OR REPLACE FUNCTION cleanup_old_embeddings(days_old INTEGER DEFAULT 90)
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM rag_knowledge_base 
  WHERE processing_status = 'inactive' 
    AND upload_date < NOW() - INTERVAL '1 day' * days_old;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;
```

## Error Handling

### Frontend Error Handling
```typescript
interface RAGError {
  type: 'upload' | 'processing' | 'search' | 'network';
  code: string;
  message: string;
  details?: any;
  timestamp: Date;
}

class RAGErrorHandler {
  static handle(error: RAGError): void {
    // Log error
    console.error('[RAG Error]', error);
    
    // Show user-friendly message
    switch (error.type) {
      case 'upload':
        toast.error(`Erro no upload: ${error.message}`);
        break;
      case 'processing':
        toast.error(`Erro no processamento: ${error.message}`);
        break;
      default:
        toast.error('Erro inesperado. Tente novamente.');
    }
    
    // Send to monitoring
    if (error.type !== 'network') {
      sendToSentry(error);
    }
  }
}
```

### Backend Error Handling
```typescript
// Edge Functions error response pattern
interface EdgeFunctionError {
  success: false;
  error: string;
  code?: string;
  details?: any;
  timestamp: string;
}

// Standardized error responses
const createErrorResponse = (error: string, code?: string, details?: any) => {
  return new Response(
    JSON.stringify({
      success: false,
      error,
      code,
      details,
      timestamp: new Date().toISOString()
    }),
    { 
      status: 500, 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
    }
  );
};
```

## Testing Strategy

### Unit Tests
- **Frontend Components**: Testes para cada componente RAG
- **Service Functions**: Testes para funções de API
- **Utility Functions**: Testes para helpers e formatters

### Integration Tests
- **Edge Functions**: Testes end-to-end para cada função
- **Database Operations**: Testes para funções SQL
- **File Upload Flow**: Teste completo do fluxo de upload

### Performance Tests
- **Large File Upload**: Teste com arquivos de até 50MB
- **Bulk Operations**: Teste com operações em lote
- **Search Performance**: Teste de busca com grande volume de dados

### User Acceptance Tests
- **Admin Workflow**: Teste completo do fluxo administrativo
- **Error Scenarios**: Teste de cenários de erro e recuperação
- **Mobile Responsiveness**: Teste em dispositivos móveis

## Performance Considerations

### Frontend Optimizations
- **Lazy Loading**: Componentes carregados sob demanda
- **Virtual Scrolling**: Para listas grandes de documentos
- **Debounced Search**: Busca com delay para reduzir requisições
- **Caching**: Cache local para dados frequentemente acessados

### Backend Optimizations
- **Database Indexes**: Índices otimizados para consultas frequentes
- **Connection Pooling**: Pool de conexões para Edge Functions
- **Batch Processing**: Processamento em lote para uploads múltiplos
- **Analytics Caching**: Cache de métricas com TTL configurável

### Monitoring and Alerts
- **Performance Metrics**: Tempo de resposta, throughput, error rate
- **Cost Monitoring**: Alertas para custos de API acima do limite
- **Storage Monitoring**: Alertas para uso de storage
- **Quality Monitoring**: Alertas para documentos com baixa qualidade