-- Migração para corrigir a função de busca RAG
-- Data: 2025-07-13
-- Descrição: Altera a função search_rag_documents para lidar corretamente com arrays de filtro vazios.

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
    (cardinality(content_types) = 0 OR rag.content_type = ANY(content_types))
    AND (cardinality(competencias) = 0 OR rag.competencia = ANY(competencias))
    AND (1 - (rag.embedding <=> query_embedding)) > similarity_threshold
  ORDER BY rag.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

COMMENT ON FUNCTION search_rag_documents(vector, float, int, text[], text[], boolean) IS 'Busca documentos por similaridade usando embeddings. Versão corrigida para lidar com filtros de array vazios.';

SELECT 'Migração para corrigir a função search_rag_documents concluída com sucesso!' as status;