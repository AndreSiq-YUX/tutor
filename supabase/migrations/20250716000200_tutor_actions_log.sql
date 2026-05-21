-- Migração: Tabela para log de ações executadas pelo Tutor Virtual
-- Parte do Sprint 1: Infraestrutura Backend
-- Requisitos: 2.4, 8.3

-- Criar tabela tutor_actions_log
CREATE TABLE IF NOT EXISTS tutor_actions_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id TEXT, -- ID da sessão de chat
  action_type TEXT NOT NULL CHECK (action_type IN (
    'trigger_essay_correction',
    'add_study_activity', 
    'search_essay_examples',
    'schedule_reminder',
    'update_study_plan',
    'search_memory',
    'generate_suggestion'
  )),
  action_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  success BOOLEAN NOT NULL DEFAULT false,
  error_message TEXT,
  execution_time_ms INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Metadados adicionais
  context_used JSONB DEFAULT '{}'::jsonb, -- Quais contextos foram usados
  user_feedback INTEGER CHECK (user_feedback BETWEEN 1 AND 5) -- Rating opcional do usuário
);

-- Criar índices para consultas eficientes
CREATE INDEX IF NOT EXISTS idx_tutor_actions_log_user_id 
ON tutor_actions_log (user_id);

CREATE INDEX IF NOT EXISTS idx_tutor_actions_log_action_type 
ON tutor_actions_log (action_type);

CREATE INDEX IF NOT EXISTS idx_tutor_actions_log_created_at 
ON tutor_actions_log (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_tutor_actions_log_success 
ON tutor_actions_log (success);

-- Índice composto para analytics
CREATE INDEX IF NOT EXISTS idx_tutor_actions_log_analytics 
ON tutor_actions_log (user_id, action_type, success, created_at DESC);

-- Índice para sessões
CREATE INDEX IF NOT EXISTS idx_tutor_actions_log_session_id 
ON tutor_actions_log (session_id) WHERE session_id IS NOT NULL;

-- Função para calcular métricas de sucesso
CREATE OR REPLACE FUNCTION get_tutor_action_metrics(
  p_user_id UUID DEFAULT NULL,
  p_action_type TEXT DEFAULT NULL,
  p_days_back INTEGER DEFAULT 30
)
RETURNS TABLE (
  action_type TEXT,
  total_actions BIGINT,
  successful_actions BIGINT,
  success_rate NUMERIC,
  avg_execution_time_ms NUMERIC,
  avg_user_feedback NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    tal.action_type,
    COUNT(*) as total_actions,
    COUNT(*) FILTER (WHERE tal.success = true) as successful_actions,
    ROUND(
      (COUNT(*) FILTER (WHERE tal.success = true)::NUMERIC / COUNT(*)::NUMERIC) * 100, 
      2
    ) as success_rate,
    ROUND(AVG(tal.execution_time_ms), 2) as avg_execution_time_ms,
    ROUND(AVG(tal.user_feedback), 2) as avg_user_feedback
  FROM tutor_actions_log tal
  WHERE 
    (p_user_id IS NULL OR tal.user_id = p_user_id)
    AND (p_action_type IS NULL OR tal.action_type = p_action_type)
    AND tal.created_at >= NOW() - INTERVAL '1 day' * p_days_back
  GROUP BY tal.action_type
  ORDER BY total_actions DESC;
END;
$$ LANGUAGE plpgsql;

-- Função para limpar logs antigos (manter apenas 90 dias)
CREATE OR REPLACE FUNCTION cleanup_old_tutor_actions()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM tutor_actions_log 
  WHERE created_at < NOW() - INTERVAL '90 days';
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Comentários para documentação
COMMENT ON TABLE tutor_actions_log IS 'Log de todas as ações executadas pelo Tutor Virtual para auditoria e métricas';
COMMENT ON COLUMN tutor_actions_log.action_type IS 'Tipo de ação executada pelo tutor';
COMMENT ON COLUMN tutor_actions_log.action_data IS 'Dados específicos da ação executada (JSON)';
COMMENT ON COLUMN tutor_actions_log.context_used IS 'Contextos utilizados na execução da ação';
COMMENT ON COLUMN tutor_actions_log.user_feedback IS 'Avaliação do usuário sobre a ação (1-5)';
COMMENT ON FUNCTION get_tutor_action_metrics(UUID, TEXT, INTEGER) IS 'Calcula métricas de performance das ações do tutor';
COMMENT ON FUNCTION cleanup_old_tutor_actions() IS 'Remove logs de ações antigas (>90 dias)';