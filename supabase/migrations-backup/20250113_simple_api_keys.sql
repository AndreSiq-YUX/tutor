-- Migração simples para testar criação da tabela de API keys

-- Drop table if exists to recreate
DROP TABLE IF EXISTS api_keys_config CASCADE;

-- Create simple table without RLS first
CREATE TABLE api_keys_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    servico TEXT NOT NULL,
    nome TEXT NOT NULL,
    api_key TEXT NOT NULL,
    descricao TEXT,
    ativo BOOLEAN DEFAULT true,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Add indexes
CREATE INDEX idx_api_keys_config_servico ON api_keys_config(servico);
CREATE INDEX idx_api_keys_config_ativo ON api_keys_config(ativo);

-- Add trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.atualizado_em = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_api_keys_config_updated_at
    BEFORE UPDATE ON api_keys_config
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE api_keys_config ENABLE ROW LEVEL SECURITY;

-- Create simple policy that allows everything for authenticated users
CREATE POLICY "Allow authenticated users" ON api_keys_config
    FOR ALL
    USING (auth.uid() IS NOT NULL)
    WITH CHECK (auth.uid() IS NOT NULL);

-- Add some test data
INSERT INTO api_keys_config (servico, nome, api_key, descricao) VALUES
('openrouter', 'Teste OpenRouter', 'sk-or-test-key', 'Chave de teste para OpenRouter'),
('perplexity', 'Teste Perplexity', 'pplx-test-key', 'Chave de teste para Perplexity'); 