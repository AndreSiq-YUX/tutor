-- Cria a tabela para configurar o roteamento inteligente de LLMs por tarefa.
CREATE TABLE IF NOT EXISTS llm_routing_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_name TEXT NOT NULL UNIQUE, -- Ex: 'analyze_c1', 'proactive_repertoire', 'synthesis'
  primary_model TEXT NOT NULL,
  fallback_models JSONB, -- Ex: '["model1", "model2"]'
  timeout_ms INTEGER DEFAULT 15000,
  is_active BOOLEAN DEFAULT TRUE,
  metadata JSONB, -- Para parâmetros específicos do modelo, etc.
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

COMMENT ON TABLE llm_routing_config IS 'Configuração do Roteador Inteligente para a Pipeline Multi-LLM.';
COMMENT ON COLUMN llm_routing_config.task_name IS 'Identificador único da tarefa a ser executada.';
COMMENT ON COLUMN llm_routing_config.primary_model IS 'O modelo principal a ser usado para a tarefa.';
COMMENT ON COLUMN llm_routing_config.fallback_models IS 'Array ordenado de modelos de fallback a serem tentados em caso de falha.';