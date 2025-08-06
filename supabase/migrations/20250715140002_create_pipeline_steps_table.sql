-- Cria a tabela para registrar os resultados de cada passo individual da Pipeline.
CREATE TABLE pipeline_steps (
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

CREATE INDEX idx_pipeline_steps_execution_id ON pipeline_steps(pipeline_execution_id);

COMMENT ON TABLE pipeline_steps IS 'Armazena o resultado detalhado de cada passo executado dentro de uma pipeline_execution.';
COMMENT ON COLUMN pipeline_steps.step_name IS 'Nome do passo específico da pipeline (ex: C1, C4, synthesis).';
COMMENT ON COLUMN pipeline_steps.rag_context IS 'Contexto do RAG que foi utilizado para enriquecer o prompt da LLM.';
COMMENT ON COLUMN pipeline_steps.output_result IS 'O JSON bruto ou processado retornado pelo modelo de IA.';
COMMENT ON COLUMN pipeline_steps.fallback_triggered IS 'Indica se um modelo de fallback foi utilizado neste passo.';