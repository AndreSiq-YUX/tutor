-- Cria a tabela para a base de conhecimento vetorizada (RAG).
CREATE TABLE IF NOT EXISTS rag_knowledge_base (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type TEXT CHECK (content_type IN ('cartilha', 'redacao_modelo', 'guia_gramatical', 'repertorio')),
  competencia TEXT, -- 'C1', 'C2', 'C3', 'C4', 'C5', 'geral'
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  metadata JSONB, -- tema, eixo temático, etc
  embedding VECTOR(1536), -- Jina v4 embeddings
  chunk_index INTEGER,
  source_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índice para busca vetorial de similaridade por cosseno
CREATE INDEX IF NOT EXISTS rag_knowledge_base_embedding_idx ON rag_knowledge_base USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

COMMENT ON TABLE rag_knowledge_base IS 'Base de conhecimento vetorizada para o sistema RAG.';
COMMENT ON COLUMN rag_knowledge_base.embedding IS 'Vetor de embedding gerado pelo Jina Embeddings v4 (1536 dimensões).';