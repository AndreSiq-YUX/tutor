-- Cria a tabela para registrar a ocorrência de fallbacks na pipeline.
CREATE TABLE IF NOT EXISTS model_fallbacks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pipeline_step_id UUID REFERENCES pipeline_steps(id) ON DELETE CASCADE,
  original_model TEXT NOT NULL,
  fallback_model TEXT NOT NULL,
  reason TEXT, -- Ex: 'timeout', 'api_error', 'low_confidence'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Garante a coluna caso a tabela já exista sem ela
ALTER TABLE IF EXISTS model_fallbacks
  ADD COLUMN IF NOT EXISTS pipeline_step_id UUID REFERENCES pipeline_steps(id) ON DELETE CASCADE;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema='public' AND table_name='model_fallbacks' AND column_name='pipeline_step_id'
  ) THEN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE c.relkind = 'i' AND c.relname = 'idx_model_fallbacks_step_id' AND n.nspname = 'public'
    ) THEN
      EXECUTE 'CREATE INDEX idx_model_fallbacks_step_id ON public.model_fallbacks(pipeline_step_id)';
    END IF;
  END IF;
END $$;

COMMENT ON TABLE model_fallbacks IS 'Log de todos os eventos de fallback de modelo durante a execução da pipeline.';
COMMENT ON COLUMN model_fallbacks.reason IS 'O motivo pelo qual o fallback foi acionado.';