-- Cria a tabela para registrar a ocorrência de fallbacks na pipeline.
CREATE TABLE model_fallbacks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pipeline_step_id UUID REFERENCES pipeline_steps(id) ON DELETE CASCADE,
  original_model TEXT NOT NULL,
  fallback_model TEXT NOT NULL,
  reason TEXT, -- Ex: 'timeout', 'api_error', 'low_confidence'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_model_fallbacks_step_id ON model_fallbacks(pipeline_step_id);

COMMENT ON TABLE model_fallbacks IS 'Log de todos os eventos de fallback de modelo durante a execução da pipeline.';
COMMENT ON COLUMN model_fallbacks.reason IS 'O motivo pelo qual o fallback foi acionado.';