-- Cria a tabela para registrar cada execução completa da Pipeline de IA.
CREATE TABLE IF NOT EXISTS pipeline_executions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  essay_id UUID REFERENCES essays(id) ON DELETE SET NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status TEXT CHECK (status IN ('running', 'completed', 'failed', 'partial')),
  phase1_completed BOOLEAN DEFAULT FALSE,
  phase2_completed BOOLEAN DEFAULT FALSE,
  phase3_triggered BOOLEAN DEFAULT FALSE,
  phase3_completed BOOLEAN DEFAULT FALSE,
  total_time_ms INTEGER,
  total_cost_usd DECIMAL(10,6),
  models_used JSONB, -- Ex: '[{"step": "C1", "model": "deepseek-r1"}, ...]'
  cache_hits INTEGER DEFAULT 0,
  fallbacks_triggered INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
);

COMMENT ON TABLE pipeline_executions IS 'Registra cada execução da Pipeline de correção de redação, seu status e metadados gerais.';
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'pipeline_executions' AND column_name = 'status'
  ) THEN
    COMMENT ON COLUMN pipeline_executions.status IS 'Status atual da execução da pipeline: running, completed, failed, partial.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'pipeline_executions' AND column_name = 'total_cost_usd'
  ) THEN
    COMMENT ON COLUMN pipeline_executions.total_cost_usd IS 'Custo total estimado em USD para a execução completa da pipeline.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'pipeline_executions' AND column_name = 'models_used'
  ) THEN
    COMMENT ON COLUMN pipeline_executions.models_used IS 'JSONB array documentando os modelos de IA usados em cada passo.';
  END IF;
END $$;