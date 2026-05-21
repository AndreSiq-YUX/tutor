-- Popula a tabela de configuração do roteador com os valores padrão do PRD.
INSERT INTO llm_routing_config (task_name, primary_model, fallback_models, timeout_ms)
VALUES
    ('proactive_repertoire', 'perplexity-sonar', '["tavily-api", "gemini-2.0-flash"]'::jsonb, 10000),
    ('analyze_c1', 'deepseek-r1', '["gemini-2.5-flash", "gpt-4.1-mini"]'::jsonb, 5000),
    ('analyze_c4', 'gpt-o3', '["deepseek-r1", "gemini-2.5-pro"]'::jsonb, 15000),
    ('analyze_c2_c3', 'gpt-o3', '["deepseek-r1", "gemini-2.5-pro"]'::jsonb, 20000),
    ('analyze_c5', 'deepseek-r1', '["gemini-2.5-flash", "gpt-4.1-mini"]'::jsonb, 5000),
    ('generate_synthesis', 'gpt-o3', '["deepseek-r1", "gemini-2.5-pro"]'::jsonb, 10000),
    ('reactive_search', 'perplexity-sonar', '["tavily-api"]'::jsonb, 8000)
ON CONFLICT (task_name) DO UPDATE
SET primary_model = EXCLUDED.primary_model,
    fallback_models = EXCLUDED.fallback_models,
    timeout_ms = EXCLUDED.timeout_ms;
