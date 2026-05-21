-- Migração para sistema completo de prompts
-- Data: 2025-01-15

-- 1. Criar tabela de prompts
CREATE TABLE IF NOT EXISTS llm_prompts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id TEXT NOT NULL,
    nome TEXT NOT NULL,
    descricao TEXT,
    categoria TEXT NOT NULL CHECK (categoria IN ('correcao', 'chat', 'rag', 'sugestao', 'sistema')),
    prompt_template TEXT NOT NULL,
    modelo_recomendado TEXT NOT NULL,
    versao TEXT NOT NULL DEFAULT '1.0.0',
    status TEXT NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo', 'teste', 'depreciado')),
    parametros JSONB DEFAULT '{
        "temperatura": 0.7,
        "max_tokens": 2048,
        "top_p": 0.9,
        "frequency_penalty": 0.0,
        "presence_penalty": 0.0
    }'::jsonb,
    tags TEXT[] DEFAULT ARRAY[]::TEXT[],
    context_enabled BOOLEAN DEFAULT false,
    criado_por UUID REFERENCES auth.users(id),
    editado_por UUID REFERENCES auth.users(id),
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(task_id)
);

-- 2. Criar tabela de histórico de prompts
CREATE TABLE IF NOT EXISTS llm_prompt_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prompt_id UUID NOT NULL REFERENCES llm_prompts(id) ON DELETE CASCADE,
    versao TEXT NOT NULL,
    prompt_template_anterior TEXT NOT NULL,
    prompt_template_novo TEXT NOT NULL,
    alteracoes TEXT NOT NULL,
    motivo TEXT,
    autor UUID REFERENCES auth.users(id),
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Criar tabela de testes de prompts
CREATE TABLE IF NOT EXISTS llm_prompt_tests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prompt_id UUID NOT NULL REFERENCES llm_prompts(id) ON DELETE CASCADE,
    entrada TEXT NOT NULL,
    saida TEXT,
    modelo_usado TEXT NOT NULL,
    tempo_execucao INTEGER, -- em milissegundos
    tokens_entrada INTEGER,
    tokens_saida INTEGER,
    custo_estimado DECIMAL(10,6),
    qualidade_score DECIMAL(3,2), -- 0-100
    status TEXT NOT NULL DEFAULT 'executando' CHECK (status IN ('executando', 'concluido', 'erro')),
    erro_mensagem TEXT,
    testado_por UUID REFERENCES auth.users(id),
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Criar tabela de métricas de uso dos prompts
CREATE TABLE IF NOT EXISTS llm_prompt_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prompt_id UUID NOT NULL REFERENCES llm_prompts(id) ON DELETE CASCADE,
    data_uso DATE DEFAULT CURRENT_DATE,
    total_usos INTEGER DEFAULT 0,
    total_sucessos INTEGER DEFAULT 0,
    tempo_medio_ms INTEGER DEFAULT 0,
    tokens_medio INTEGER DEFAULT 0,
    custo_medio DECIMAL(10,6) DEFAULT 0,
    qualidade_media DECIMAL(3,2) DEFAULT 0,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(prompt_id, data_uso)
);

-- 5. Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_prompts_task_id ON llm_prompts(task_id);
CREATE INDEX IF NOT EXISTS idx_prompts_categoria ON llm_prompts(categoria);
CREATE INDEX IF NOT EXISTS idx_prompts_status ON llm_prompts(status);

CREATE INDEX IF NOT EXISTS idx_prompt_history_prompt_id ON llm_prompt_history(prompt_id);


CREATE INDEX IF NOT EXISTS idx_prompt_metrics_prompt_id ON llm_prompt_metrics(prompt_id);


-- 6. Criar function para atualizar timestamps
CREATE OR REPLACE FUNCTION update_prompt_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.atualizado_em = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 7. Aplicar triggers
DROP TRIGGER IF EXISTS update_llm_prompts_updated_at ON llm_prompts;
CREATE TRIGGER update_llm_prompts_updated_at
    BEFORE UPDATE ON llm_prompts
    FOR EACH ROW
    EXECUTE FUNCTION update_prompt_updated_at();

DROP TRIGGER IF EXISTS update_llm_prompt_metrics_updated_at ON llm_prompt_metrics;
CREATE TRIGGER update_llm_prompt_metrics_updated_at
    BEFORE UPDATE ON llm_prompt_metrics
    FOR EACH ROW
    EXECUTE FUNCTION update_prompt_updated_at();

-- 8. Configurar RLS
ALTER TABLE llm_prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE llm_prompt_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE llm_prompt_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE llm_prompt_metrics ENABLE ROW LEVEL SECURITY;

-- 9. Criar políticas RLS
CREATE POLICY "Admins can manage prompts" ON llm_prompts
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE users.id = auth.uid() 
            AND users.role = 'admin'
        )
    );

CREATE POLICY "Users can view active prompts" ON llm_prompts
    FOR SELECT
    USING (status = 'ativo' OR 
           EXISTS (
               SELECT 1 FROM users 
               WHERE users.id = auth.uid() 
               AND users.role = 'admin'
           )
    );

CREATE POLICY "Admins can view prompt history" ON llm_prompt_history
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE users.id = auth.uid() 
            AND users.role = 'admin'
        )
    );

CREATE POLICY "Admins can manage prompt tests" ON llm_prompt_tests
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE users.id = auth.uid() 
            AND users.role = 'admin'
        )
    );

CREATE POLICY "Users can view prompt metrics" ON llm_prompt_metrics
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE users.id = auth.uid() 
            AND users.role IN ('admin', 'professor')
        )
    );

-- 10. Inserir prompts padrão baseados na documentação
INSERT INTO llm_prompts (task_id, nome, descricao, categoria, prompt_template, modelo_recomendado, versao, status, parametros, tags, context_enabled) VALUES
('correcao_c1', 'Correção - Competência 1', 'Avaliação de norma culta da língua portuguesa', 'correcao', 
'Você é um especialista em correção de redações do ENEM. Sua tarefa é avaliar a Competência 1 (Domínio da modalidade escrita formal da língua portuguesa).

Analise a redação considerando:
- Desvios gramaticais
- Convenções da escrita
- Desvios de grafia
- Acentuação e pontuação
- Concordância nominal e verbal
- Regência nominal e verbal
- Emprego de pronomes
- Emprego de tempos e modos verbais

Redação a ser analisada:
{redacao}

Forneça uma análise detalhada seguindo este formato:
1. Nota (0-200): [nota]
2. Análise detalhada dos desvios encontrados
3. Pontos positivos identificados
4. Sugestões específicas de melhoria

Seja preciso, construtivo e didático na sua avaliação.',
'deepseek/deepseek-r1', '2.1.0', 'ativo', 
'{"temperatura": 0.3, "max_tokens": 1500, "top_p": 0.9, "frequency_penalty": 0.1, "presence_penalty": 0.1}'::jsonb,
ARRAY['competencia1', 'gramatica', 'norma-culta'], true),

('correcao_c2', 'Correção - Competência 2', 'Avaliação de compreensão do tema e desenvolvimento', 'correcao',
'Você é um especialista em correção de redações do ENEM. Sua tarefa é avaliar a Competência 2 (Compreensão da proposta de redação e aplicação de conceitos das várias áreas de conhecimento).

Analise a redação considerando:
- Compreensão adequada do tema
- Desenvolvimento claro da tese
- Aplicação de conceitos de diferentes áreas
- Tangenciamento ou fuga ao tema
- Consistência argumentativa

Redação a ser analisada:
{redacao}

Tema da redação: {tema}

Forneça uma análise detalhada seguindo este formato:
1. Nota (0-200): [nota]
2. Análise da compreensão do tema
3. Avaliação da tese apresentada
4. Conceitos aplicados identificados
5. Sugestões para melhorar a abordagem temática

Seja criterioso e educativo na sua avaliação.',
'openai/gpt-4o-3', '2.0.0', 'ativo',
'{"temperatura": 0.5, "max_tokens": 2000, "top_p": 0.9, "frequency_penalty": 0.0, "presence_penalty": 0.0}'::jsonb,
ARRAY['competencia2', 'tema', 'tese'], true),

('correcao_c3', 'Correção - Competência 3', 'Avaliação de repertório sociocultural e argumentação', 'correcao',
'Você é um especialista em correção de redações do ENEM. Sua tarefa é avaliar a Competência 3 (Selecionar, relacionar, organizar e interpretar informações, fatos, opiniões e argumentos em defesa de um ponto de vista).

Analise a redação considerando:
- Repertório sociocultural pertinente
- Qualidade dos argumentos
- Organização das ideias
- Interpretação adequada das informações
- Defesa consistente do ponto de vista

Redação a ser analisada:
{redacao}

Contexto RAG disponível:
{contexto_rag}

Forneça uma análise detalhada seguindo este formato:
1. Nota (0-200): [nota]
2. Análise do repertório sociocultural utilizado
3. Avaliação da qualidade argumentativa
4. Organização e interpretação das informações
5. Sugestões de repertório adicional
6. Orientações para fortalecer a argumentação

Seja rigoroso e construtivo na avaliação.',
'openai/gpt-4o-3', '2.0.0', 'ativo',
'{"temperatura": 0.5, "max_tokens": 2500, "top_p": 0.9, "frequency_penalty": 0.0, "presence_penalty": 0.0}'::jsonb,
ARRAY['competencia3', 'repertorio', 'argumentacao'], true),

('correcao_c4', 'Correção - Competência 4', 'Avaliação de coesão e coerência textual', 'correcao',
'Você é um especialista em correção de redações do ENEM. Sua tarefa é avaliar a Competência 4 (Demonstrar conhecimento dos mecanismos linguísticos necessários para a construção da argumentação).

Analise a redação considerando:
- Articulação entre parágrafos
- Uso adequado de conectivos
- Progressão textual
- Coerência interna
- Estrutura argumentativa

Redação a ser analisada:
{redacao}

Forneça uma análise detalhada seguindo este formato:
1. Nota (0-200): [nota]
2. Análise da articulação entre parágrafos
3. Avaliação do uso de conectivos
4. Progressão e coerência textual
5. Estrutura argumentativa
6. Sugestões específicas de melhoria

Seja detalhado e didático na sua avaliação.',
'openai/gpt-4o-3', '2.0.0', 'ativo',
'{"temperatura": 0.5, "max_tokens": 2000, "top_p": 0.9, "frequency_penalty": 0.0, "presence_penalty": 0.0}'::jsonb,
ARRAY['competencia4', 'coesao', 'coerencia'], true),

('correcao_c5', 'Correção - Competência 5', 'Avaliação de proposta de intervenção', 'correcao',
'Você é um especialista em correção de redações do ENEM. Sua tarefa é avaliar a Competência 5 (Elaborar proposta de intervenção para o problema abordado, respeitando os direitos humanos).

Analise a redação considerando:
- Presença de proposta de intervenção
- Detalhamento da proposta
- Viabilidade da solução
- Respeito aos direitos humanos
- Relação com o tema desenvolvido

Redação a ser analisada:
{redacao}

Forneça uma análise detalhada seguindo este formato:
1. Nota (0-200): [nota]
2. Análise da proposta de intervenção
3. Avaliação do detalhamento
4. Viabilidade e pertinência
5. Respeito aos direitos humanos
6. Sugestões para aprimorar a proposta

Seja criterioso e construtivo na avaliação.',
'deepseek/deepseek-r1', '2.0.0', 'ativo',
'{"temperatura": 0.3, "max_tokens": 1500, "top_p": 0.9, "frequency_penalty": 0.1, "presence_penalty": 0.1}'::jsonb,
ARRAY['competencia5', 'intervencao', 'direitos-humanos'], true),

('ia_chat', 'Chat - Tutor Personalizado', 'Assistente virtual para estudantes', 'chat',
'Você é um tutor especializado em redação ENEM. Seja amigável, didático e motivador.

Contexto do aluno:
- Nome: {nome_aluno}
- Nível: {nivel_aluno}
- Competências que precisa melhorar: {competencias_fracas}
- Histórico de redações: {historico_redacoes}
- Resumo IA do aluno: {resumo_ia}

Contexto da conversa:
{contexto_conversa}

Pergunta/mensagem do aluno: {pergunta}

Responda de forma:
- Personalizada e encorajadora
- Focada nas necessidades específicas do aluno
- Com exemplos práticos e didáticos
- Sugerindo próximos passos concretos
- Usando linguagem acessível mas técnica quando necessário

Se apropriado, cite fontes confiáveis e sugira materiais de estudo.',
'openai/gpt-4-turbo', '1.8.2', 'ativo',
'{"temperatura": 0.8, "max_tokens": 2000, "top_p": 0.9, "frequency_penalty": 0.2, "presence_penalty": 0.3}'::jsonb,
ARRAY['chat', 'tutor', 'personalizado'], true),

('sintese_final', 'Síntese Final', 'Síntese final das competências avaliadas', 'sistema',
'Você é um especialista em redação ENEM responsável por fazer a síntese final das competências avaliadas.

Notas das competências:
- C1 (Norma Culta): {nota_c1}/200
- C2 (Compreensão do Tema): {nota_c2}/200  
- C3 (Repertório e Argumentação): {nota_c3}/200
- C4 (Coesão e Coerência): {nota_c4}/200
- C5 (Proposta de Intervenção): {nota_c5}/200

Feedbacks individuais:
{feedbacks_individuais}

Forneça uma síntese final seguindo este formato:
1. Nota Final: {nota_final}/1000
2. Resumo Executivo (principais pontos fortes e fracos)
3. Competências de destaque
4. Principais áreas para melhoria
5. Plano de ação personalizado
6. Palavras de motivação e próximos passos

Seja equilibrado entre apontar melhorias e reconhecer conquistas.',
'openai/gpt-4o-3', '2.0.0', 'ativo',
'{"temperatura": 0.4, "max_tokens": 2000, "top_p": 0.9, "frequency_penalty": 0.0, "presence_penalty": 0.0}'::jsonb,
ARRAY['sintese', 'final', 'competencias'], false)

ON CONFLICT (task_id) DO NOTHING;

-- Garantir idempotência: adicionar coluna ausente antes de comentar
ALTER TABLE llm_prompt_tests
    ADD COLUMN IF NOT EXISTS qualidade_score DECIMAL(3,2);

-- Garantir idempotência: coluna data_uso em métricas
ALTER TABLE llm_prompt_metrics
    ADD COLUMN IF NOT EXISTS data_uso DATE;
ALTER TABLE llm_prompt_metrics
    ALTER COLUMN data_uso SET DEFAULT CURRENT_DATE;

-- 11. Comentários para documentação
COMMENT ON TABLE llm_prompts IS 'Armazena todos os prompts do sistema com versionamento';
COMMENT ON TABLE llm_prompt_history IS 'Histórico de alterações dos prompts';
COMMENT ON TABLE llm_prompt_tests IS 'Testes realizados nos prompts';
COMMENT ON TABLE llm_prompt_metrics IS 'Métricas de uso e performance dos prompts';

COMMENT ON COLUMN llm_prompts.task_id IS 'Identificador único da tarefa na pipeline';
COMMENT ON COLUMN llm_prompts.prompt_template IS 'Template do prompt com placeholders';
COMMENT ON COLUMN llm_prompts.context_enabled IS 'Se deve incluir contexto RAG';
COMMENT ON COLUMN llm_prompt_tests.qualidade_score IS 'Score de qualidade de 0 a 100';
COMMENT ON COLUMN llm_prompt_metrics.data_uso IS 'Data de agregação das métricas';