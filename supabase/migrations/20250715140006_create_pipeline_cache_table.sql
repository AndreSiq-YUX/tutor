-- Cria a tabela para o cache semântico dos resultados dos passos da pipeline.
CREATE TABLE IF NOT EXISTS pipeline_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_hash TEXT NOT NULL, -- hash da redação + passo
  step_name TEXT NOT NULL,
  model_used TEXT NOT NULL,
  cached_result JSONB NOT NULL,
  similarity_threshold DECIMAL(3,2) DEFAULT 0.95,
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '30 days')
);

CREATE UNIQUE INDEX ON pipeline_cache (content_hash, step_name, model_used);

COMMENT ON TABLE pipeline_cache IS 'Cache para resultados de passos da pipeline para redações com alta similaridade.';
COMMENT ON COLUMN pipeline_cache.content_hash IS 'Hash gerado a partir do conteúdo da redação e do passo da pipeline para uma busca rápida.';