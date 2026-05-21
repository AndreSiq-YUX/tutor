-- Migração: Extensões da tabela rag_knowledge_base
-- Parte do Sprint 1: Infraestrutura Backend
-- Requisitos: 4.1, 4.5

-- Adicionar colunas para gestão de arquivos
ALTER TABLE rag_knowledge_base 
ADD COLUMN IF NOT EXISTS file_path TEXT,
ADD COLUMN IF NOT EXISTS file_size INTEGER,
ADD COLUMN IF NOT EXISTS processing_status TEXT DEFAULT 'active' CHECK (processing_status IN ('active', 'inactive', 'reprocessing', 'error')),
ADD COLUMN IF NOT EXISTS uploaded_by UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS upload_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS last_accessed TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS access_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS quality_score NUMERIC(3,2) CHECK (quality_score BETWEEN 0.0 AND 1.0);

-- Adicionar índices para as novas colunas
CREATE INDEX IF NOT EXISTS idx_rag_knowledge_base_uploaded_by 
ON rag_knowledge_base (uploaded_by) WHERE uploaded_by IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_rag_knowledge_base_processing_status 
ON rag_knowledge_base (processing_status);

CREATE INDEX IF NOT EXISTS idx_rag_knowledge_base_upload_date 
ON rag_knowledge_base (upload_date DESC);

CREATE INDEX IF NOT EXISTS idx_rag_knowledge_base_quality_score 
ON rag_knowledge_base (quality_score DESC) WHERE quality_score IS NOT NULL;

-- Índice composto para consultas de gestão
CREATE INDEX IF NOT EXISTS idx_rag_knowledge_base_management 
ON rag_knowledge_base (content_type, competencia, processing_status, upload_date DESC);

-- Função para atualizar estatísticas de acesso
CREATE OR REPLACE FUNCTION update_rag_access_stats(p_document_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE rag_knowledge_base 
  SET 
    last_accessed = NOW(),
    access_count = access_count + 1
  WHERE id = p_document_id;
END;
$$ LANGUAGE plpgsql;

-- Função para calcular score de qualidade baseado no uso
CREATE OR REPLACE FUNCTION calculate_quality_score(p_document_id UUID)
RETURNS NUMERIC AS $$
DECLARE
  doc_access_count INTEGER;
  doc_age_days INTEGER;
  avg_access_count NUMERIC;
  v_quality_score NUMERIC;
BEGIN
  -- Obter dados do documento
  SELECT 
    access_count,
    EXTRACT(DAYS FROM NOW() - upload_date)
  INTO doc_access_count, doc_age_days
  FROM rag_knowledge_base 
  WHERE id = p_document_id;
  
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;
  
  -- Calcular média de acessos para documentos similares
  SELECT AVG(access_count) INTO avg_access_count
  FROM rag_knowledge_base 
  WHERE 
    content_type = (SELECT content_type FROM rag_knowledge_base WHERE id = p_document_id)
    AND upload_date >= NOW() - INTERVAL '90 days';
  
  -- Calcular score baseado em acesso relativo e idade
  v_quality_score := LEAST(1.0, GREATEST(0.0, 
    (doc_access_count::NUMERIC / NULLIF(avg_access_count, 0)) * 
    (1.0 - (doc_age_days::NUMERIC / 365.0) * 0.1) -- Penalidade por idade
  ));
  
  -- Atualizar o score no banco
  UPDATE rag_knowledge_base 
  SET quality_score = v_quality_score 
  WHERE id = p_document_id;
  
  RETURN v_quality_score;
END;
$$ LANGUAGE plpgsql;

-- Função para obter documentos por qualidade
DROP FUNCTION IF EXISTS get_documents_by_quality(text, text, integer);
CREATE OR REPLACE FUNCTION get_documents_by_quality(
  p_content_type TEXT DEFAULT NULL,
  p_competencia TEXT DEFAULT NULL,
  p_limit INTEGER DEFAULT 50
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  content_type TEXT,
  competencia TEXT,
  quality_score NUMERIC,
  access_count INTEGER,
  upload_date TIMESTAMP WITH TIME ZONE,
  uploaded_by UUID
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    rkb.id,
    rkb.title,
    rkb.content_type,
    rkb.competencia,
    rkb.quality_score,
    rkb.access_count,
    rkb.upload_date,
    rkb.uploaded_by
  FROM rag_knowledge_base rkb
  WHERE 
    rkb.processing_status = 'active'
    AND (p_content_type IS NULL OR rkb.content_type = p_content_type)
    AND (p_competencia IS NULL OR rkb.competencia = p_competencia)
  ORDER BY 
    rkb.quality_score DESC NULLS LAST,
    rkb.access_count DESC,
    rkb.upload_date DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

-- Função para estatísticas da base RAG
DROP FUNCTION IF EXISTS get_rag_statistics();
CREATE OR REPLACE FUNCTION get_rag_statistics()
RETURNS TABLE (
  total_documents BIGINT,
  active_documents BIGINT,
  total_chunks BIGINT,
  avg_quality_score NUMERIC,
  documents_by_type JSONB,
  documents_by_competencia JSONB,
  top_accessed_documents JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) as total_documents,
    COUNT(*) FILTER (WHERE processing_status = 'active') as active_documents,
    COUNT(*) as total_chunks, -- Assumindo 1 chunk por documento por simplicidade
    ROUND(AVG(quality_score), 3) as avg_quality_score,
    
    -- Documentos por tipo
    (SELECT jsonb_object_agg(content_type, count) 
     FROM (
       SELECT content_type, COUNT(*) as count 
       FROM rag_knowledge_base 
       WHERE processing_status = 'active' 
       GROUP BY content_type
     ) t1) as documents_by_type,
    
    -- Documentos por competência
    (SELECT jsonb_object_agg(competencia, count) 
     FROM (
       SELECT competencia, COUNT(*) as count 
       FROM rag_knowledge_base 
       WHERE processing_status = 'active' AND competencia IS NOT NULL
       GROUP BY competencia
     ) t2) as documents_by_competencia,
    
    -- Top 10 documentos mais acessados
    (SELECT jsonb_agg(
       jsonb_build_object(
         'id', id,
         'title', title,
         'access_count', access_count,
         'quality_score', quality_score
       )
     ) 
     FROM (
       SELECT id, title, access_count, quality_score
       FROM rag_knowledge_base 
       WHERE processing_status = 'active'
       ORDER BY access_count DESC 
       LIMIT 10
     ) t3) as top_accessed_documents
  FROM rag_knowledge_base;
END;
$$ LANGUAGE plpgsql;

-- Trigger para atualizar quality_score automaticamente
CREATE OR REPLACE FUNCTION trigger_update_quality_score()
RETURNS TRIGGER AS $$
BEGIN
  -- Recalcular quality score quando access_count é atualizado
  IF OLD.access_count IS DISTINCT FROM NEW.access_count THEN
    PERFORM calculate_quality_score(NEW.id);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE t.tgname = 'trigger_rag_quality_score_update'
      AND n.nspname = 'public'
      AND c.relname = 'rag_knowledge_base'
  ) THEN
    CREATE TRIGGER trigger_rag_quality_score_update
      AFTER UPDATE OF access_count ON public.rag_knowledge_base
      FOR EACH ROW
      EXECUTE FUNCTION trigger_update_quality_score();
  END IF;
END;
$$;

-- Comentários para documentação
COMMENT ON COLUMN rag_knowledge_base.file_path IS 'Caminho do arquivo original no storage';
COMMENT ON COLUMN rag_knowledge_base.file_size IS 'Tamanho do arquivo original em bytes';
COMMENT ON COLUMN rag_knowledge_base.processing_status IS 'Status de processamento do documento';
COMMENT ON COLUMN rag_knowledge_base.uploaded_by IS 'Usuário que fez upload do documento';
COMMENT ON COLUMN rag_knowledge_base.quality_score IS 'Score de qualidade baseado em uso e relevância (0.0-1.0)';
COMMENT ON FUNCTION update_rag_access_stats(UUID) IS 'Atualiza estatísticas de acesso de um documento';
COMMENT ON FUNCTION calculate_quality_score(UUID) IS 'Calcula score de qualidade baseado em uso e idade';
COMMENT ON FUNCTION get_rag_statistics() IS 'Retorna estatísticas completas da base RAG';
COMMENT ON FUNCTION get_documents_by_quality(text, text, integer) IS 'Retorna documentos filtrados por content_type e competencia, ordenados por quality_score e access_count.';