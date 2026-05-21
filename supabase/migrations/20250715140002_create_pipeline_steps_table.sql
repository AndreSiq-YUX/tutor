-- Cria a tabela para registrar os resultados de cada passo individual da Pipeline.
CREATE TABLE IF NOT EXISTS pipeline_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pipeline_execution_id UUID REFERENCES pipeline_executions(id) ON DELETE CASCADE,
  step_name TEXT NOT NULL, -- Ex: 'C1', 'C4', 'C2_C3', 'C5', 'synthesis', 'phase1', 'phase3'
  model_used TEXT NOT NULL,
  rag_context JSONB, -- Contexto RAG que foi injetado no prompt
  input_text TEXT, -- O texto (ou parte dele) analisado
  output_result JSONB, -- O resultado JSON retornado pela LLM
  confidence_score DECIMAL(3,2),
  execution_time_ms INTEGER,
  cost_usd DECIMAL(10,6),
  cache_used BOOLEAN DEFAULT FALSE,
  fallback_triggered BOOLEAN DEFAULT FALSE,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pipeline_steps_execution_id ON pipeline_steps(pipeline_execution_id);

-- Garante colunas caso a tabela já exista com schema antigo
ALTER TABLE IF EXISTS pipeline_steps
  ADD COLUMN IF NOT EXISTS step_name TEXT,
  ADD COLUMN IF NOT EXISTS model_used TEXT,
  ADD COLUMN IF NOT EXISTS rag_context JSONB,
  ADD COLUMN IF NOT EXISTS input_text TEXT,
  ADD COLUMN IF NOT EXISTS output_result JSONB,
  ADD COLUMN IF NOT EXISTS confidence_score DECIMAL(3,2),
  ADD COLUMN IF NOT EXISTS execution_time_ms INTEGER,
  ADD COLUMN IF NOT EXISTS cost_usd DECIMAL(10,6),
  ADD COLUMN IF NOT EXISTS cache_used BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS fallback_triggered BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS error_message TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

COMMENT ON TABLE pipeline_steps IS 'Armazena o resultado detalhado de cada passo executado dentro de uma pipeline_execution.';
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'pipeline_steps' AND column_name = 'step_name'
  ) THEN
    COMMENT ON COLUMN pipeline_steps.step_name IS 'Nome do passo específico da pipeline (ex: C1, C4, synthesis).';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'pipeline_steps' AND column_name = 'rag_context'
  ) THEN
    COMMENT ON COLUMN pipeline_steps.rag_context IS 'Contexto do RAG que foi utilizado para enriquecer o prompt da LLM.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'pipeline_steps' AND column_name = 'output_result'
  ) THEN
    COMMENT ON COLUMN pipeline_steps.output_result IS 'O JSON bruto ou processado retornado pelo modelo de IA.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'pipeline_steps' AND column_name = 'fallback_triggered'
  ) THEN
    COMMENT ON COLUMN pipeline_steps.fallback_triggered IS 'Indica se um modelo de fallback foi utilizado neste passo.';
  END IF;
END $$;