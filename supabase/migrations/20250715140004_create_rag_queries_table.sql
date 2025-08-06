-- Cria a tabela para logar as buscas vetoriais realizadas pelo sistema RAG.
CREATE TABLE rag_queries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pipeline_step_id UUID REFERENCES pipeline_steps(id) ON DELETE SET NULL,
  query_text TEXT NOT NULL,
  query_embedding VECTOR(1536),
  results_found INTEGER,
  top_similarity DECIMAL(10,9),
  execution_time_ms INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_rag_queries_step_id ON rag_queries(pipeline_step_id);

COMMENT ON TABLE rag_queries IS 'Log de todas as buscas vetoriais realizadas para fins de análise e depuração do RAG.';
COMMENT ON COLUMN rag_queries.query_text IS 'O texto que foi usado para gerar o embedding da busca.';
COMMENT ON COLUMN rag_queries.top_similarity IS 'A similaridade do resultado mais relevante encontrado.';