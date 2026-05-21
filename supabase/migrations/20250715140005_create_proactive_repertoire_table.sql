-- Cria a tabela para cachear sugestões de repertório por tema (Fase 1 Proativa).
CREATE TABLE IF NOT EXISTS proactive_repertoire (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tema TEXT NOT NULL UNIQUE,
  sources JSONB NOT NULL, -- array de {title, url, description, relevance}
  embedding VECTOR(1536), -- embedding do tema para busca em cache
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '7 days')
);

CREATE INDEX IF NOT EXISTS proactive_repertoire_embedding_idx ON proactive_repertoire USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

COMMENT ON TABLE proactive_repertoire IS 'Cache de sugestões de repertório (Fase 1) para evitar buscas web repetitivas.';