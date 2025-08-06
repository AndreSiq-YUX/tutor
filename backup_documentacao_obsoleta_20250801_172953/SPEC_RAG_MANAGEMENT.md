# 📚 Especificação Técnica: Sistema de Gestão RAG

**Versão:** 1.0  
**Data:** 16/07/2025  
**Prioridade:** Alta  
**Fase:** Pós-MVP (Q3 2025)

## 📋 Visão Geral

Esta especificação detalha a implementação do **Sistema de Gestão de Conteúdo RAG**, permitindo que administradores gerenciem de forma autônoma a base de conhecimento vetorizada da plataforma.

## 🎯 Objetivos

| Objetivo | Métrica de Sucesso |
|----------|-------------------|
| Autonomia de conteúdo | 100% dos uploads via interface admin |
| Qualidade da base RAG | >95% de documentos processados com sucesso |
| Velocidade de busca | <200ms para consultas RAG |
| Facilidade de uso | <5min para adicionar novo documento |

## 🏗️ Arquitetura do Sistema

### Fluxo de Processamento

```mermaid
graph TD
    A[Admin Upload] --> B[File Validation]
    B --> C[Content Extraction]
    C --> D[Intelligent Chunking]
    D --> E[Jina Embeddings v4]
    E --> F[Vector Storage]
    F --> G[Search Index]
    
    H[Search Query] --> I[Vector Search]
    I --> J[Similarity Ranking]
    J --> K[Context Assembly]
```

## 🗄️ Estrutura de Dados

### Tabela Principal (Existente)
```sql
-- Já existe, mas vamos adicionar campos
ALTER TABLE rag_knowledge_base ADD COLUMN IF NOT EXISTS file_path TEXT;
ALTER TABLE rag_knowledge_base ADD COLUMN IF NOT EXISTS file_size INTEGER;
ALTER TABLE rag_knowledge_base ADD COLUMN IF NOT EXISTS processing_status TEXT DEFAULT 'pending';
ALTER TABLE rag_knowledge_base ADD COLUMN IF NOT EXISTS error_message TEXT;
ALTER TABLE rag_knowledge_base ADD COLUMN IF NOT EXISTS uploaded_by UUID REFERENCES users(id);
```

### Nova Tabela: Processamento de Arquivos
```sql
CREATE TABLE rag_file_processing (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size INTEGER,
  mime_type TEXT,
  uploaded_by UUID REFERENCES users(id),
  status TEXT CHECK (status IN ('uploading', 'processing', 'completed', 'failed')),
  chunks_created INTEGER DEFAULT 0,
  processing_time_ms INTEGER,
  error_details JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
);
```

### Nova Tabela: Métricas de Uso RAG
```sql
CREATE TABLE rag_usage_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES rag_knowledge_base(id),
  query_text TEXT,
  similarity_score DECIMAL(5,4),
  used_in_context BOOLEAN DEFAULT FALSE,
  user_id UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## 🔧 Edge Functions

### 1. `upload-rag-document` (Nova)

**Arquivo:** `supabase/functions/upload-rag-document/index.ts`

```typescript
interface DocumentUploadRequest {
  file: File | string; // File object ou base64
  metadata: {
    title: string;
    content_type: 'cartilha' | 'redacao_modelo' | 'guia_gramatical' | 'repertorio';
    competencia?: 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'geral';
    source_url?: string;
    tags?: string[];
  };
}

interface DocumentUploadResponse {
  success: boolean;
  document_id?: string;
  chunks_created?: number;
  processing_time_ms?: number;
  error?: string;
}

async function uploadDocument(request: DocumentUploadRequest): Promise<DocumentUploadResponse> {
  try {
    // 1. Validação do arquivo
    const validation = await validateFile(request.file);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // 2. Extração de conteúdo
    const content = await extractContent(request.file);
    
    // 3. Chunking inteligente
    const chunks = await intelligentChunking(content, request.metadata);
    
    // 4. Geração de embeddings
    const embeddings = await generateEmbeddings(chunks);
    
    // 5. Salvamento no banco
    const documentId = await saveToDatabase(chunks, embeddings, request.metadata);
    
    return {
      success: true,
      document_id: documentId,
      chunks_created: chunks.length,
      processing_time_ms: Date.now() - startTime
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}
```

#### Funções Auxiliares

```typescript
async function validateFile(file: File | string): Promise<{valid: boolean, error?: string}> {
  // Validações:
  // - Tamanho máximo: 10MB
  // - Tipos permitidos: .txt, .pdf, .docx, .md
  // - Conteúdo não vazio
  // - Encoding válido (UTF-8)
}

async function extractContent(file: File | string): Promise<string> {
  // Extração baseada no tipo:
  // - .txt/.md: leitura direta
  // - .pdf: usar pdf-parse
  // - .docx: usar mammoth
  // - Imagens: usar Jina v4 multimodal
}

async function intelligentChunking(
  content: string, 
  metadata: any
): Promise<Array<{text: string, metadata: any}>> {
  // Estratégias de chunking:
  // - Por parágrafos (padrão)
  // - Por seções (se houver headers)
  // - Por competência (para cartilhas)
  // - Overlap de 50 palavras entre chunks
  // - Tamanho máximo: 500 tokens
}

async function generateEmbeddings(chunks: Array<any>): Promise<Array<number[]>> {
  // Usa a função jina-embeddings existente
  // Processa em batches de 10 chunks
  // Retry automático em caso de falha
}
```

### 2. `manage-rag-documents` (Nova)

**Arquivo:** `supabase/functions/manage-rag-documents/index.ts`

```typescript
interface ManagementRequest {
  action: 'list' | 'delete' | 'update' | 'reprocess' | 'search';
  document_id?: string;
  filters?: {
    content_type?: string;
    competencia?: string;
    date_range?: [string, string];
  };
  search_query?: string;
  pagination?: {
    page: number;
    limit: number;
  };
}

async function manageDocuments(request: ManagementRequest) {
  switch (request.action) {
    case 'list':
      return await listDocuments(request.filters, request.pagination);
    case 'delete':
      return await deleteDocument(request.document_id);
    case 'update':
      return await updateDocument(request.document_id, request.metadata);
    case 'reprocess':
      return await reprocessDocument(request.document_id);
    case 'search':
      return await searchDocuments(request.search_query, request.filters);
  }
}
```

### 3. `rag-analytics` (Nova)

**Arquivo:** `supabase/functions/rag-analytics/index.ts`

```typescript
interface AnalyticsResponse {
  overview: {
    total_documents: number;
    total_chunks: number;
    storage_size_mb: number;
    avg_processing_time_ms: number;
  };
  by_type: Array<{
    content_type: string;
    count: number;
    avg_similarity_score: number;
    usage_frequency: number;
  }>;
  recent_uploads: Array<{
    title: string;
    uploaded_at: string;
    status: string;
    chunks_created: number;
  }>;
  search_performance: {
    avg_query_time_ms: number;
    cache_hit_rate: number;
    most_searched_topics: string[];
  };
}
```

## 🎨 Frontend - Interface de Gestão

### 1. Página Principal RAG Management

**Arquivo:** `frontend/src/pages/admin/RAGManagement.tsx`

```typescript
interface RAGManagementProps {}

export function RAGManagement() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);

  return (
    <div className="space-y-6">
      <RAGHeader analytics={analytics} />
      <UploadSection onUpload={handleUpload} progress={uploadProgress} />
      <DocumentsTable documents={documents} onAction={handleDocumentAction} />
      <AnalyticsSection data={analytics} />
    </div>
  );
}
```

### 2. Componente de Upload

**Arquivo:** `frontend/src/components/admin/rag/UploadSection.tsx`

```typescript
interface UploadSectionProps {
  onUpload: (file: File, metadata: DocumentMetadata) => void;
  progress: UploadProgress[];
}

export function UploadSection({ onUpload, progress }: UploadSectionProps) {
  const [dragActive, setDragActive] = useState(false);
  const [metadata, setMetadata] = useState<DocumentMetadata>({
    title: '',
    content_type: 'cartilha',
    competencia: 'geral',
    tags: []
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Upload de Documentos</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Drag & Drop Area */}
          <DropZone 
            onDrop={handleFileDrop}
            active={dragActive}
            onDragEnter={() => setDragActive(true)}
            onDragLeave={() => setDragActive(false)}
          />
          
          {/* Metadata Form */}
          <MetadataForm 
            metadata={metadata}
            onChange={setMetadata}
            onSubmit={() => onUpload(selectedFile, metadata)}
          />
        </div>
        
        {/* Progress Indicators */}
        {progress.length > 0 && (
          <div className="mt-6">
            <h4 className="font-medium mb-3">Processamento</h4>
            {progress.map(item => (
              <ProgressItem key={item.id} {...item} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

### 3. Tabela de Documentos

**Arquivo:** `frontend/src/components/admin/rag/DocumentsTable.tsx`

```typescript
interface DocumentsTableProps {
  documents: RAGDocument[];
  onAction: (action: string, documentId: string) => void;
}

export function DocumentsTable({ documents, onAction }: DocumentsTableProps) {
  const [filters, setFilters] = useState<DocumentFilters>({});
  const [sortBy, setSortBy] = useState<SortOption>('created_at');

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle>Base de Conhecimento</CardTitle>
          <div className="flex gap-2">
            <FilterDropdown filters={filters} onChange={setFilters} />
            <SortDropdown value={sortBy} onChange={setSortBy} />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Título</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Competência</TableHead>
              <TableHead>Chunks</TableHead>
              <TableHead>Uso</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {documents.map(doc => (
              <DocumentRow 
                key={doc.id} 
                document={doc} 
                onAction={onAction}
              />
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
```

### 4. Dashboard de Analytics

**Arquivo:** `frontend/src/components/admin/rag/AnalyticsSection.tsx`

```typescript
interface AnalyticsSectionProps {
  data: AnalyticsData | null;
}

export function AnalyticsSection({ data }: AnalyticsSectionProps) {
  if (!data) return <AnalyticsLoading />;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Overview Cards */}
      <MetricCard 
        title="Total de Documentos"
        value={data.overview.total_documents}
        icon={FileText}
      />
      <MetricCard 
        title="Chunks Criados"
        value={data.overview.total_chunks}
        icon={Database}
      />
      <MetricCard 
        title="Armazenamento"
        value={`${data.overview.storage_size_mb}MB`}
        icon={HardDrive}
      />
      <MetricCard 
        title="Tempo Médio"
        value={`${data.overview.avg_processing_time_ms}ms`}
        icon={Clock}
      />
      
      {/* Charts */}
      <div className="col-span-full grid grid-cols-1 lg:grid-cols-2 gap-6">
        <UsageByTypeChart data={data.by_type} />
        <SearchPerformanceChart data={data.search_performance} />
      </div>
    </div>
  );
}
```

## 🔄 Fluxos de Uso

### Fluxo 1: Upload de Documento
```
1. Admin acessa /admin/rag-management
2. Arrasta arquivo para área de upload
3. Preenche metadados (título, tipo, competência)
4. Clica "Processar"
5. Sistema valida arquivo
6. Extrai conteúdo e faz chunking
7. Gera embeddings com Jina v4
8. Salva na base vetorial
9. Exibe confirmação com estatísticas
```

### Fluxo 2: Busca e Filtros
```
1. Admin usa filtros (tipo, competência, data)
2. Sistema consulta banco com filtros
3. Exibe resultados paginados
4. Admin pode ordenar por diferentes campos
5. Visualiza detalhes de cada documento
```

### Fluxo 3: Reprocessamento
```
1. Admin identifica documento com problemas
2. Clica "Reprocessar"
3. Sistema deleta chunks antigos
4. Refaz extração e chunking
5. Regenera embeddings
6. Atualiza índices de busca
```

## 📊 Métricas e Monitoramento

### KPIs do Sistema RAG
- **Qualidade**: Taxa de sucesso no processamento (>95%)
- **Performance**: Tempo médio de upload e processamento
- **Uso**: Documentos mais consultados, queries mais comuns
- **Eficiência**: Taxa de cache hit, tempo de resposta

### Dashboard de Métricas
```typescript
interface RAGMetrics {
  processing: {
    success_rate: number;
    avg_processing_time: number;
    failed_uploads: number;
  };
  storage: {
    total_documents: number;
    total_size_mb: number;
    growth_rate: number;
  };
  usage: {
    queries_per_day: number;
    avg_similarity_score: number;
    cache_hit_rate: number;
  };
  quality: {
    embedding_quality_score: number;
    search_relevance_score: number;
    user_satisfaction: number;
  };
}
```

## 🧪 Testes

### Testes de Upload
- [ ] Validação de tipos de arquivo
- [ ] Processamento de arquivos grandes (>5MB)
- [ ] Handling de arquivos corrompidos
- [ ] Extração de conteúdo precisa

### Testes de Busca
- [ ] Velocidade de consulta (<200ms)
- [ ] Relevância dos resultados
- [ ] Filtros funcionando corretamente
- [ ] Paginação eficiente

### Testes de Interface
- [ ] Upload via drag & drop
- [ ] Formulários de metadados
- [ ] Tabela responsiva
- [ ] Feedback visual adequado

## 🚀 Plano de Implementação

### Sprint 1 (Semana 1-2): Backend
- [ ] Criar migrações das novas tabelas
- [ ] Implementar `upload-rag-document`
- [ ] Desenvolver funções de extração de conteúdo

### Sprint 2 (Semana 3-4): Gestão
- [ ] Implementar `manage-rag-documents`
- [ ] Criar sistema de analytics
- [ ] Configurar validações e segurança

### Sprint 3 (Semana 5-6): Frontend
- [ ] Desenvolver página principal RAG Management
- [ ] Implementar componentes de upload
- [ ] Criar tabela de documentos

### Sprint 4 (Semana 7-8): Refinamento
- [ ] Dashboard de analytics
- [ ] Testes end-to-end
- [ ] Otimização de performance

## 🔒 Considerações de Segurança

### Validação de Arquivos
- **Tipos permitidos**: .txt, .pdf, .docx, .md, .jpg, .png
- **Tamanho máximo**: 10MB por arquivo
- **Scan de malware**: Integração com serviço de segurança
- **Validação de conteúdo**: Filtro de conteúdo inadequado

### Controle de Acesso
- **Apenas admins**: Podem fazer upload e gerenciar
- **Logs de auditoria**: Todas as ações são registradas
- **Backup automático**: Base RAG é backupeada diariamente

## 💰 Estimativa de Custos

### Custos de Processamento
- **Jina Embeddings**: ~$0.0001 por 1K tokens
- **Storage**: ~$0.25 por GB/mês (Supabase)
- **Processamento**: ~$0.10 por documento médio

### Estimativa Mensal (1000 documentos)
- **Embeddings**: ~$50
- **Storage**: ~$10
- **Processamento**: ~$100
- **Total**: ~$160/mês