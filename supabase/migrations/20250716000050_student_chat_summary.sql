-- Migração: Tabela para resumos de conversa otimizados
-- Parte do Sprint 1: Infraestrutura Backend
-- Requisitos: 3.1, 3.3

-- Criar tabela student_chat_summary
CREATE TABLE IF NOT EXISTS student_chat_summary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  summary_text TEXT,
  summary_embedding VECTOR(384), -- Jina v4 small embedding
  conversation_count INTEGER DEFAULT 0,
  last_topics JSONB DEFAULT '[]'::jsonb, -- ['redação', 'conectivos', 'repertório']
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT uq_student_chat_summary_user_id UNIQUE (user_id)
);

-- Criar índice para busca vetorial eficiente
CREATE INDEX IF NOT EXISTS idx_student_chat_summary_embedding 
ON student_chat_summary USING ivfflat (summary_embedding vector_cosine_ops);

-- Criar índice para consultas por usuário
CREATE INDEX IF NOT EXISTS idx_student_chat_summary_user_id 
ON student_chat_summary (user_id);

-- Criar índice para ordenação por data
CREATE INDEX IF NOT EXISTS idx_student_chat_summary_updated_at 
ON student_chat_summary (updated_at DESC);

-- Função para atualizar timestamp automaticamente
CREATE OR REPLACE FUNCTION update_student_chat_summary_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para atualizar timestamp
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE t.tgname = 'trigger_update_student_chat_summary_updated_at'
      AND n.nspname = 'public'
      AND c.relname = 'student_chat_summary'
  ) THEN
    CREATE TRIGGER trigger_update_student_chat_summary_updated_at
      BEFORE UPDATE ON public.student_chat_summary
      FOR EACH ROW
      EXECUTE FUNCTION update_student_chat_summary_updated_at();
  END IF;
END;
$$;

-- Comentários para documentação
COMMENT ON TABLE student_chat_summary IS 'Armazena resumos otimizados das conversas dos estudantes para contexto de curto prazo';
COMMENT ON COLUMN student_chat_summary.summary_text IS 'Resumo textual da conversa atual do estudante';
COMMENT ON COLUMN student_chat_summary.summary_embedding IS 'Embedding vetorial do resumo usando Jina v4 (384 dimensões)';
COMMENT ON COLUMN student_chat_summary.conversation_count IS 'Número de conversas incluídas no resumo';
COMMENT ON COLUMN student_chat_summary.last_topics IS 'Array JSON dos últimos tópicos discutidos';