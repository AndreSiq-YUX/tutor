-- Cria a tabela para logar as buscas vetoriais realizadas pelo sistema RAG.
CREATE TABLE IF NOT EXISTS rag_queries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pipeline_step_id UUID REFERENCES pipeline_steps(id) ON DELETE SET NULL,
  query_text TEXT NOT NULL,
  query_embedding VECTOR(1536),
  results_found INTEGER,
  top_similarity DECIMAL(10,9),
  execution_time_ms INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Garante a coluna caso a tabela já exista sem ela
ALTER TABLE IF EXISTS rag_queries
  ADD COLUMN IF NOT EXISTS pipeline_step_id UUID REFERENCES pipeline_steps(id) ON DELETE SET NULL;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema='public' AND table_name='rag_queries' AND column_name='pipeline_step_id'
  ) THEN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE c.relkind = 'i' AND c.relname = 'idx_rag_queries_step_id' AND n.nspname = 'public'
    ) THEN
      EXECUTE 'CREATE INDEX idx_rag_queries_step_id ON public.rag_queries(pipeline_step_id)';
    END IF;
  END IF;
END $$;

COMMENT ON TABLE rag_queries IS 'Log de todas as buscas vetoriais realizadas para fins de análise e depuração do RAG.';
-- Garante colunas que podem não existir ainda (ambientes já com tabela criada parcialmente)
ALTER TABLE IF EXISTS rag_queries
  ADD COLUMN IF NOT EXISTS query_text TEXT,
  ADD COLUMN IF NOT EXISTS query_embedding VECTOR(1536),
  ADD COLUMN IF NOT EXISTS results_found INTEGER,
  ADD COLUMN IF NOT EXISTS top_similarity DECIMAL(10,9),
  ADD COLUMN IF NOT EXISTS execution_time_ms INTEGER,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Comentários condicionais às colunas existentes
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema='public' AND table_name='rag_queries' AND column_name='query_text'
  ) THEN
    COMMENT ON COLUMN rag_queries.query_text IS 'O texto que foi usado para gerar o embedding da busca.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema='public' AND table_name='rag_queries' AND column_name='top_similarity'
  ) THEN
    COMMENT ON COLUMN rag_queries.top_similarity IS 'A similaridade do resultado mais relevante encontrado.';
  END IF;
END $$;