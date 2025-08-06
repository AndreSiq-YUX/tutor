-- Criação das tabelas para configuração de modelos de IA

-- Tabela para armazenar chaves de API
CREATE TABLE IF NOT EXISTS api_keys_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    servico TEXT NOT NULL CHECK (servico IN ('openrouter', 'perplexity', 'openai', 'google')),
    nome TEXT NOT NULL,
    api_key TEXT NOT NULL,
    descricao TEXT,
    ativo BOOLEAN DEFAULT true,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(servico, nome)
);

-- Tabela para perfis de roteamento de LLM (já existe mas vou garantir que está atualizada)
CREATE TABLE IF NOT EXISTS llm_routing_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id TEXT NOT NULL UNIQUE,
    model_id TEXT NOT NULL,
    nome TEXT,
    temperature DECIMAL(3,2) DEFAULT 0.7 CHECK (temperature >= 0 AND temperature <= 2),
    max_tokens INTEGER DEFAULT 2048 CHECK (max_tokens > 0 AND max_tokens <= 32768),
    fallbacks TEXT[] DEFAULT ARRAY[]::TEXT[],
    ativo BOOLEAN DEFAULT true,
    parametros_extras JSONB DEFAULT '{}'::jsonb,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Tabela para logs de testes de modelos
CREATE TABLE IF NOT EXISTS model_test_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id TEXT NOT NULL,
    modelo TEXT NOT NULL,
    success BOOLEAN NOT NULL,
    latencia INTEGER NOT NULL, -- em milissegundos
    tokens_usados INTEGER DEFAULT 0,
    custo_estimado DECIMAL(10,6) DEFAULT 0,
    erro TEXT,
    resposta_preview TEXT,
    parametros_teste JSONB DEFAULT '{}'::jsonb,
    testado_por UUID REFERENCES auth.users(id),
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_api_keys_config_servico_ativo ON api_keys_config(servico, ativo);
CREATE INDEX IF NOT EXISTS idx_llm_routing_profiles_task_id ON llm_routing_profiles(task_id);
CREATE INDEX IF NOT EXISTS idx_llm_routing_profiles_ativo ON llm_routing_profiles(ativo);
CREATE INDEX IF NOT EXISTS idx_model_test_logs_task_id ON model_test_logs(task_id);
CREATE INDEX IF NOT EXISTS idx_model_test_logs_modelo ON model_test_logs(modelo);
CREATE INDEX IF NOT EXISTS idx_model_test_logs_criado_em ON model_test_logs(criado_em);

-- Função para atualizar timestamp automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.atualizado_em = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para atualizar automaticamente o campo atualizado_em
DROP TRIGGER IF EXISTS update_api_keys_config_updated_at ON api_keys_config;
CREATE TRIGGER update_api_keys_config_updated_at
    BEFORE UPDATE ON api_keys_config
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_llm_routing_profiles_updated_at ON llm_routing_profiles;
CREATE TRIGGER update_llm_routing_profiles_updated_at
    BEFORE UPDATE ON llm_routing_profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Políticas de segurança RLS
ALTER TABLE api_keys_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE llm_routing_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE model_test_logs ENABLE ROW LEVEL SECURITY;

-- Apenas administradores podem gerenciar API keys
CREATE POLICY "Admins can manage API keys" ON api_keys_config
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE users.id = auth.uid() 
            AND users.role = 'admin'
        )
    );

-- Apenas administradores podem gerenciar configurações de modelos
CREATE POLICY "Admins can manage model configs" ON llm_routing_profiles
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE users.id = auth.uid() 
            AND users.role = 'admin'
        )
    );

-- Administradores podem ver todos os logs, outros usuários apenas os próprios
CREATE POLICY "Users can view model test logs" ON model_test_logs
    FOR SELECT
    USING (
        testado_por = auth.uid() OR
        EXISTS (
            SELECT 1 FROM users 
            WHERE users.id = auth.uid() 
            AND users.role = 'admin'
        )
    );

-- Apenas usuários autenticados podem criar logs de teste
CREATE POLICY "Authenticated users can create test logs" ON model_test_logs
    FOR INSERT
    WITH CHECK (auth.uid() IS NOT NULL);

-- Inserir configurações padrão de modelos baseadas na documentação
INSERT INTO llm_routing_profiles (task_id, model_id, nome, temperature, max_tokens, fallbacks, ativo) VALUES
('fase1_proativa', 'llama-3.1-sonar-large-128k-online', 'Fase 1: Repertório Proativo', 0.7, 2048, ARRAY['llama-3.1-sonar-small-128k-online'], true),
('correcao_c1', 'deepseek/deepseek-r1', 'C1: Norma Culta', 0.3, 1024, ARRAY['google/gemini-2.5-flash', 'openai/gpt-4-turbo'], true),
('correcao_c2', 'openai/gpt-4o-3', 'C2: Compreensão do Tema', 0.5, 2048, ARRAY['deepseek/deepseek-r1', 'google/gemini-2.5-pro'], true),
('correcao_c3', 'openai/gpt-4o-3', 'C3: Repertório Sociocultural', 0.5, 2048, ARRAY['deepseek/deepseek-r1', 'google/gemini-2.5-pro'], true),
('correcao_c4', 'openai/gpt-4o-3', 'C4: Coesão/Coerência', 0.5, 2048, ARRAY['deepseek/deepseek-r1', 'google/gemini-2.5-pro'], true),
('correcao_c5', 'deepseek/deepseek-r1', 'C5: Proposta de Intervenção', 0.3, 1024, ARRAY['google/gemini-2.5-flash', 'openai/gpt-4-turbo'], true),
('sintese_final', 'openai/gpt-4o-3', 'Síntese Final', 0.4, 1024, ARRAY['deepseek/deepseek-r1', 'google/gemini-2.5-pro'], true),
('fase3_reativa', 'llama-3.1-sonar-large-128k-online', 'Fase 3: Busca Reativa', 0.7, 2048, ARRAY['llama-3.1-sonar-small-128k-online'], true),
('ia_chat', 'openai/gpt-4-turbo', 'Chat com IA', 0.8, 2048, ARRAY['openai/gpt-3.5-turbo', 'google/gemini-2.5-flash'], true),
('resumo_ia', 'openai/gpt-4-turbo', 'Resumo IA do Aluno', 0.6, 1024, ARRAY['openai/gpt-3.5-turbo', 'google/gemini-2.5-flash'], true)
ON CONFLICT (task_id) DO NOTHING;

-- Comentários para documentação
COMMENT ON TABLE api_keys_config IS 'Armazena as chaves de API para diferentes provedores de IA';
COMMENT ON TABLE llm_routing_profiles IS 'Configurações de roteamento para diferentes tarefas da pipeline de IA';
COMMENT ON TABLE model_test_logs IS 'Logs dos testes realizados nos modelos de IA';

COMMENT ON COLUMN api_keys_config.servico IS 'Provedor da API (openrouter, perplexity, openai, google)';
COMMENT ON COLUMN api_keys_config.api_key IS 'Chave de API criptografada';
COMMENT ON COLUMN llm_routing_profiles.task_id IS 'Identificador único da tarefa na pipeline';
COMMENT ON COLUMN llm_routing_profiles.model_id IS 'ID do modelo principal para esta tarefa';
COMMENT ON COLUMN llm_routing_profiles.fallbacks IS 'Lista de modelos de fallback em ordem de prioridade';
COMMENT ON COLUMN model_test_logs.latencia IS 'Tempo de resposta em milissegundos';
COMMENT ON COLUMN model_test_logs.custo_estimado IS 'Custo estimado da requisição em USD'; 