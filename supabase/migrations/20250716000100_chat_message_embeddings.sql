-- Migração: Tabela para embeddings de mensagens históricas
-- Parte do Sprint 1: Infraestrutura Backend
-- Requisitos: 3.4, 3.5

-- Criar tabela chat_message_embeddings
CREATE TABLE IF NOT EXISTS chat_message_embeddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  embedding VECTOR(1536) NOT NULL, -- Jina v4 base embedding
  message_type TEXT CHECK (message_type IN ('question', 'essay_draft', 'feedback_request', 'general')),
  message_content TEXT NOT NULL, -- Cache do conteúdo para busca
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT uq_chat_message_embeddings_message_id UNIQUE (message_id)
);

-- Criar índice para busca vetorial eficiente
CREATE INDEX IF NOT EXISTS idx_chat_message_embeddings_embedding 
ON chat_message_embeddings USING ivfflat (embedding vector_cosine_ops);

-- Criar índice para consultas por usuário
CREATE INDEX IF NOT EXISTS idx_chat_message_embeddings_user_id 
ON chat_message_embeddings (user_id);

-- Criar índice para consultas por tipo de mensagem
CREATE INDEX IF NOT EXISTS idx_chat_message_embeddings_message_type 
ON chat_message_embeddings (message_type);

-- Criar índice para ordenação temporal
CREATE INDEX IF NOT EXISTS idx_chat_message_embeddings_created_at 
ON chat_message_embeddings (created_at DESC);

-- Criar índice composto para consultas otimizadas
CREATE INDEX IF NOT EXISTS idx_chat_message_embeddings_user_type_date 
ON chat_message_embeddings (user_id, message_type, created_at DESC);

-- Função para classificar automaticamente o tipo de mensagem
CREATE OR REPLACE FUNCTION classify_message_type(content TEXT)
RETURNS TEXT AS $$
BEGIN
  -- Detectar redação (>300 palavras)
  IF LENGTH(TRIM(content)) > 1500 AND content ~* '(introdução|desenvolvimento|conclusão|tema|problema|sociedade)' THEN
    RETURN 'essay_draft';
  END IF;
  
  -- Detectar pedido de feedback
  IF content ~* '(como|posso|melhorar|feedback|correção|avaliação|nota)' THEN
    RETURN 'feedback_request';
  END IF;
  
  -- Detectar pergunta
  IF content ~* '(\?|como|quando|onde|por que|o que|qual)' THEN
    RETURN 'question';
  END IF;
  
  -- Padrão geral
  RETURN 'general';
END;
$$ LANGUAGE plpgsql;

-- Comentários para documentação
COMMENT ON TABLE chat_message_embeddings IS 'Armazena embeddings de mensagens do chat para busca semântica de longo prazo';
COMMENT ON COLUMN chat_message_embeddings.embedding IS 'Embedding vetorial da mensagem usando Jina v4 (1536 dimensões)';
COMMENT ON COLUMN chat_message_embeddings.message_type IS 'Classificação automática do tipo de mensagem';
COMMENT ON COLUMN chat_message_embeddings.message_content IS 'Cache do conteúdo da mensagem para otimização de busca';
COMMENT ON FUNCTION classify_message_type(TEXT) IS 'Classifica automaticamente o tipo de mensagem baseado no conteúdo';