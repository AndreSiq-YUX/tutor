-- Migração para suporte a Jina Embeddings v4
-- Data: 2025-01-06
-- Descrição: Atualizar schema para suportar embeddings de até 2048 dimensões

-- 1. Atualizar tabela rag_knowledge_base para suportar embeddings maiores
ALTER TABLE rag_knowledge_base 
ADD COLUMN IF NOT EXISTS embedding_model TEXT DEFAULT 'jina-embeddings-v3',
ADD COLUMN IF NOT EXISTS embedding_dimensions INTEGER DEFAULT 1024,
ADD COLUMN IF NOT EXISTS late_chunking BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS chunk_index INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS chunk_count INTEGER DEFAULT 1;

-- 2. Criar índice para melhorar performance de busca por modelo
CREATE INDEX IF NOT EXISTS idx_rag_knowledge_base_embedding_model 
ON rag_knowledge_base(embedding_model);

-- 3. Criar índice para melhorar performance de busca por dimensões
CREATE INDEX IF NOT EXISTS idx_rag_knowledge_base_embedding_dimensions 
ON rag_knowledge_base(embedding_dimensions);

-- 4. Criar índice para busca por chunks
CREATE INDEX IF NOT EXISTS idx_rag_knowledge_base_chunks 
ON rag_knowledge_base(chunk_index, chunk_count);

-- 5. Atualizar função de busca RAG para suportar diferentes dimensões
DROP FUNCTION IF EXISTS search_rag_documents(vector, float, int, text[], text[], boolean);
CREATE OR REPLACE FUNCTION search_rag_documents(
  query_embedding vector,
  similarity_threshold float DEFAULT 0.7,
  match_count int DEFAULT 10,
  content_types text[] DEFAULT '{}',
  competencias text[] DEFAULT '{}',
  include_metadata boolean DEFAULT true
)
RETURNS TABLE (
  id text,
  title text,
  content text,
  content_type text,
  competencia text,
  tema text,
  similarity float,
  metadata jsonb,
  chunk_index integer,
  chunk_count integer,
  embedding_model text,
  embedding_dimensions integer
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    rag.id::text,
    rag.title,
    rag.content,
    rag.content_type,
    rag.competencia,
    rag.metadata->>'tema' as tema,
    (1 - (rag.embedding <=> query_embedding)) as similarity,
    CASE 
      WHEN include_metadata THEN rag.metadata 
      ELSE '{}'::jsonb 
    END as metadata,
    rag.chunk_index,
    rag.chunk_count,
    rag.embedding_model,
    rag.embedding_dimensions
  FROM rag_knowledge_base rag
  WHERE 
    (array_length(content_types, 1) IS NULL OR rag.content_type = ANY(content_types))
    AND (array_length(competencias, 1) IS NULL OR rag.competencia = ANY(competencias))
    AND (1 - (rag.embedding <=> query_embedding)) > similarity_threshold
  ORDER BY rag.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- 6. Criar função para busca híbrida (texto + embedding)
CREATE OR REPLACE FUNCTION hybrid_search_rag_documents(
  query_text text,
  query_embedding vector,
  similarity_threshold float DEFAULT 0.7,
  text_search_weight float DEFAULT 0.3,
  embedding_search_weight float DEFAULT 0.7,
  match_count int DEFAULT 10,
  content_types text[] DEFAULT '{}',
  competencias text[] DEFAULT '{}'
)
RETURNS TABLE (
  id text,
  title text,
  content text,
  content_type text,
  competencia text,
  tema text,
  similarity float,
  text_score float,
  embedding_score float,
  hybrid_score float,
  metadata jsonb,
  chunk_index integer,
  chunk_count integer
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    rag.id::text,
    rag.title,
    rag.content,
    rag.content_type,
    rag.competencia,
    rag.metadata->>'tema' as tema,
    (1 - (rag.embedding <=> query_embedding)) as similarity,
    ts_rank(to_tsvector('portuguese', rag.content), plainto_tsquery('portuguese', query_text)) as text_score,
    (1 - (rag.embedding <=> query_embedding)) as embedding_score,
    (
      text_search_weight * ts_rank(to_tsvector('portuguese', rag.content), plainto_tsquery('portuguese', query_text)) +
      embedding_search_weight * (1 - (rag.embedding <=> query_embedding))
    ) as hybrid_score,
    rag.metadata,
    rag.chunk_index,
    rag.chunk_count
  FROM rag_knowledge_base rag
  WHERE 
    (array_length(content_types, 1) IS NULL OR rag.content_type = ANY(content_types))
    AND (array_length(competencias, 1) IS NULL OR rag.competencia = ANY(competencias))
    AND (
      (1 - (rag.embedding <=> query_embedding)) > similarity_threshold
      OR ts_rank(to_tsvector('portuguese', rag.content), plainto_tsquery('portuguese', query_text)) > 0.1
    )
  ORDER BY hybrid_score DESC
  LIMIT match_count;
END;
$$;

-- 7. Criar função para agrupar chunks do mesmo documento
CREATE OR REPLACE FUNCTION group_document_chunks(
  document_title text,                                                    
  p_content_type text                                                       
)
RETURNS TABLE (
  id text,
  title text,
  full_content text,
  content_type text,
  competencia text,
  tema text,
  chunks jsonb,
  total_chunks integer,
  metadata jsonb
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    min(rag.id)::text as id,
    rag.title,
    string_agg(rag.content, ' ' ORDER BY rag.chunk_index) as full_content,
    min(rag.content_type) as content_type,
    min(rag.competencia) as competencia,
    min(rag.metadata->>'tema') as tema,
    jsonb_agg(
      jsonb_build_object(
        'index', rag.chunk_index,
        'content', rag.content,
        'embedding_model', rag.embedding_model,
        'embedding_dimensions', rag.embedding_dimensions
      ) ORDER BY rag.chunk_index
    ) as chunks,
    max(rag.chunk_count) as total_chunks,
    min(rag.metadata) as metadata
  FROM rag_knowledge_base rag
  WHERE rag.title = document_title 
    AND rag.content_type = p_content_type
  GROUP BY rag.title;
END;
$$;

-- 8. Criar função para estatísticas de embeddings
CREATE OR REPLACE FUNCTION get_embedding_statistics()
RETURNS TABLE (
  embedding_model text,
  embedding_dimensions integer,
  total_documents bigint,
  total_chunks bigint,
  avg_chunks_per_document float,
  content_types jsonb,
  competencias jsonb
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    rag.embedding_model,
    rag.embedding_dimensions,
    COUNT(DISTINCT rag.title) as total_documents,
    COUNT(*) as total_chunks,
    AVG(rag.chunk_count) as avg_chunks_per_document,
    jsonb_agg(DISTINCT rag.content_type) as content_types,
    jsonb_agg(DISTINCT rag.competencia) FILTER (WHERE rag.competencia IS NOT NULL) as competencias
  FROM rag_knowledge_base rag
  GROUP BY rag.embedding_model, rag.embedding_dimensions
  ORDER BY rag.embedding_model, rag.embedding_dimensions;
END;
$$;

-- 9. Criar função para limpeza de embeddings antigos
DROP FUNCTION IF EXISTS cleanup_old_embeddings(integer, text[]);
CREATE OR REPLACE FUNCTION cleanup_old_embeddings(
  older_than_days integer DEFAULT 30,
  keep_embedding_models text[] DEFAULT '{"jina-embeddings-v3"}'
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM rag_knowledge_base
  WHERE 
    created_at < (NOW() - INTERVAL '1 day' * older_than_days)
    AND NOT (embedding_model = ANY(keep_embedding_models));
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  
  RETURN deleted_count;
END;
$$;

-- 10. Criar política RLS para rag_knowledge_base (se não existir)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'rag_knowledge_base' 
    AND policyname = 'rag_knowledge_base_policy'
  ) THEN
    ALTER TABLE rag_knowledge_base ENABLE ROW LEVEL SECURITY;
    
    CREATE POLICY rag_knowledge_base_policy 
    ON rag_knowledge_base 
    FOR ALL 
    USING (true)
    WITH CHECK (true);
  END IF;
END $$;

-- 11. Comentários para documentação
COMMENT ON COLUMN rag_knowledge_base.embedding_model IS 'Modelo usado para gerar o embedding (ex: jina-embeddings-v3)';
COMMENT ON COLUMN rag_knowledge_base.embedding_dimensions IS 'Número de dimensões do embedding (ex: 1024, 2048)';
COMMENT ON COLUMN rag_knowledge_base.late_chunking IS 'Se foi usado late chunking na geração do embedding';
COMMENT ON COLUMN rag_knowledge_base.chunk_index IS 'Índice do chunk dentro do documento (começa em 0)';
COMMENT ON COLUMN rag_knowledge_base.chunk_count IS 'Total de chunks do documento';

COMMENT ON FUNCTION search_rag_documents(vector, float, int, text[], text[], boolean) IS 'Busca documentos por similaridade usando embeddings';
COMMENT ON FUNCTION hybrid_search_rag_documents(text, vector, float, float, float, int, text[], text[]) IS 'Busca híbrida combinando texto e embeddings';
COMMENT ON FUNCTION group_document_chunks(text, text) IS 'Agrupa chunks do mesmo documento';
COMMENT ON FUNCTION get_embedding_statistics() IS 'Retorna estatísticas dos embeddings armazenados';
COMMENT ON FUNCTION cleanup_old_embeddings(integer, text[]) IS 'Remove embeddings antigos para liberar espaço';

-- 12. Índices adicionais para performance
CREATE INDEX IF NOT EXISTS idx_rag_knowledge_base_title_content_type 
ON rag_knowledge_base(title, content_type);

CREATE INDEX IF NOT EXISTS idx_rag_knowledge_base_competencia_tema 
ON rag_knowledge_base(competencia, (metadata->>'tema'));

CREATE INDEX IF NOT EXISTS idx_rag_knowledge_base_upload_date 
ON rag_knowledge_base(upload_date);

-- 13. Trigger para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_rag_knowledge_base_updated_at ON rag_knowledge_base;
CREATE TRIGGER update_rag_knowledge_base_updated_at
    BEFORE UPDATE ON rag_knowledge_base
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Finalizar migração
SELECT 'Migração Jina v4 Embeddings concluída com sucesso!' as status;