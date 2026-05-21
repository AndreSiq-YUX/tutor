-- Migração: Tabela para controle de upload e processamento de documentos RAG
-- Parte do Sprint 1: Infraestrutura Backend
-- Requisitos: 4.2, 5.1, 5.3

-- Criar tabela rag_file_processing
CREATE TABLE IF NOT EXISTS rag_file_processing (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size INTEGER NOT NULL CHECK (file_size > 0),
  mime_type TEXT NOT NULL,
  uploaded_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Status de processamento
  status TEXT NOT NULL DEFAULT 'uploading' CHECK (status IN (
    'uploading',
    'processing', 
    'completed',
    'failed',
    'cancelled'
  )),
  
  -- Métricas de processamento
  chunks_created INTEGER DEFAULT 0,
  processing_time_ms INTEGER,
  
  -- Metadados do documento
  document_metadata JSONB DEFAULT '{}'::jsonb,
  content_type TEXT CHECK (content_type IN (
    'cartilha',
    'redacao_modelo', 
    'guia_gramatical',
    'repertorio',
    'exercicio',
    'exemplo'
  )),
  competencia TEXT CHECK (competencia IN ('C1', 'C2', 'C3', 'C4', 'C5', 'geral')),
  tags TEXT[] DEFAULT ARRAY[]::TEXT[],
  
  -- Tratamento de erros
  error_details JSONB,
  retry_count INTEGER DEFAULT 0,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  
  -- Relacionamento com documentos processados
  rag_document_ids UUID[] DEFAULT ARRAY[]::UUID[]
);

-- Criar índices para consultas eficientes
CREATE INDEX IF NOT EXISTS idx_rag_file_processing_status 
ON rag_file_processing (status);

CREATE INDEX IF NOT EXISTS idx_rag_file_processing_uploaded_by 
ON rag_file_processing (uploaded_by);

CREATE INDEX IF NOT EXISTS idx_rag_file_processing_created_at 
ON rag_file_processing (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_rag_file_processing_content_type 
ON rag_file_processing (content_type) WHERE content_type IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_rag_file_processing_competencia 
ON rag_file_processing (competencia) WHERE competencia IS NOT NULL;

-- Índice para busca por tags
CREATE INDEX IF NOT EXISTS idx_rag_file_processing_tags 
ON rag_file_processing USING GIN (tags);

-- Função para atualizar status de processamento
CREATE OR REPLACE FUNCTION update_processing_status(
  p_file_id UUID,
  p_new_status TEXT,
  p_error_details JSONB DEFAULT NULL,
  p_chunks_created INTEGER DEFAULT NULL,
  p_processing_time_ms INTEGER DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
  current_status TEXT;
BEGIN
  -- Verificar se o arquivo existe
  SELECT status INTO current_status 
  FROM rag_file_processing 
  WHERE id = p_file_id;
  
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;
  
  -- Atualizar status e metadados
  UPDATE rag_file_processing 
  SET 
    status = p_new_status,
    error_details = COALESCE(p_error_details, error_details),
    chunks_created = COALESCE(p_chunks_created, chunks_created),
    processing_time_ms = COALESCE(p_processing_time_ms, processing_time_ms),
    started_at = CASE 
      WHEN p_new_status = 'processing' AND started_at IS NULL 
      THEN NOW() 
      ELSE started_at 
    END,
    completed_at = CASE 
      WHEN p_new_status IN ('completed', 'failed', 'cancelled') 
      THEN NOW() 
      ELSE completed_at 
    END,
    retry_count = CASE 
      WHEN p_new_status = 'processing' AND current_status = 'failed' 
      THEN retry_count + 1 
      ELSE retry_count 
    END
  WHERE id = p_file_id;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- Função para obter estatísticas de processamento
CREATE OR REPLACE FUNCTION get_processing_stats(
  p_days_back INTEGER DEFAULT 30,
  p_user_id UUID DEFAULT NULL
)
RETURNS TABLE (
  total_files BIGINT,
  completed_files BIGINT,
  failed_files BIGINT,
  processing_files BIGINT,
  avg_processing_time_ms NUMERIC,
  total_chunks_created BIGINT,
  success_rate NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) as total_files,
    COUNT(*) FILTER (WHERE rfp.status = 'completed') as completed_files,
    COUNT(*) FILTER (WHERE rfp.status = 'failed') as failed_files,
    COUNT(*) FILTER (WHERE rfp.status = 'processing') as processing_files,
    ROUND(AVG(rfp.processing_time_ms) FILTER (WHERE rfp.status = 'completed'), 2) as avg_processing_time_ms,
    COALESCE(SUM(rfp.chunks_created), 0) as total_chunks_created,
    ROUND(
      (COUNT(*) FILTER (WHERE rfp.status = 'completed')::NUMERIC / 
       NULLIF(COUNT(*) FILTER (WHERE rfp.status IN ('completed', 'failed'))::NUMERIC, 0)) * 100, 
      2
    ) as success_rate
  FROM rag_file_processing rfp
  WHERE 
    rfp.created_at >= NOW() - INTERVAL '1 day' * p_days_back
    AND (p_user_id IS NULL OR rfp.uploaded_by = p_user_id);
END;
$$ LANGUAGE plpgsql;

-- Função para limpar arquivos antigos falhos
CREATE OR REPLACE FUNCTION cleanup_failed_processing()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM rag_file_processing 
  WHERE 
    status = 'failed' 
    AND created_at < NOW() - INTERVAL '7 days'
    AND retry_count >= 3;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Comentários para documentação
COMMENT ON TABLE rag_file_processing IS 'Controla o upload e processamento de documentos para a base RAG';
COMMENT ON COLUMN rag_file_processing.status IS 'Status atual do processamento do arquivo';
COMMENT ON COLUMN rag_file_processing.chunks_created IS 'Número de chunks criados durante o processamento';
COMMENT ON COLUMN rag_file_processing.document_metadata IS 'Metadados extraídos do documento (JSON)';
COMMENT ON COLUMN rag_file_processing.rag_document_ids IS 'IDs dos documentos criados na rag_knowledge_base';
COMMENT ON FUNCTION update_processing_status(UUID, TEXT, JSONB, INTEGER, INTEGER) IS 'Atualiza o status de processamento de um arquivo';
COMMENT ON FUNCTION get_processing_stats(INTEGER, UUID) IS 'Retorna estatísticas de processamento de arquivos';
COMMENT ON FUNCTION cleanup_failed_processing() IS 'Remove registros de processamentos falhos antigos';