-- Arquivo de verificação criado em 2025-08-19
-- Instruções: cole estas queries no SQL Editor do Supabase e execute.
-- Objetivo: verificar model_slugs, prompts, roteamento (get_task_routing) e chaves ativas usadas por correcao_c1 / correcao_c2 / correcao_c3

-- 1) Prompts e model_recomendado (mostra o slug exato usado pelos prompts)
SELECT task_id, modelo_recomendado, parametros
FROM llm_prompts
WHERE task_id IN ('correcao_c1','correcao_c2','correcao_c3');

-- 2) Configuração completa retornada pela RPC get_task_routing (traz model_slug, api_key_name, fallback, etc.)
-- Execute uma por vez para inspecionar os resultados:
SELECT * FROM get_task_routing('correcao_c1');
SELECT * FROM get_task_routing('correcao_c2');
SELECT * FROM get_task_routing('correcao_c3');

-- 3) Perfis de roteamento (llm_routing_profiles) — caso vocês usem essa tabela para model_slug
SELECT task_id, model_slug, nome_modelo, fallbacks, ativo
FROM llm_routing_profiles
WHERE task_id IN ('correcao_c1','correcao_c2','correcao_c3');

-- 4) Tabela de modelos (opcional) — procure por slugs relacionados a GPT/4/5
SELECT * FROM llm_models
WHERE lower(coalesce(model_slug, '')) LIKE '%gpt%' OR lower(coalesce(model_slug,'')) LIKE '%openai%';

-- 5) Chaves ativas para provedores (verifique se existe chave openai e/ou openrouter)
SELECT id, nome, servico, api_endpoint, ativo, substring(api_key from 1 for 6) AS api_key_preview_start, substring(api_key from char_length(api_key)-5 for 6) AS api_key_preview_end
FROM api_keys_config
WHERE servico IN ('openai','openrouter') AND ativo = true;

-- 6) Pipeline steps (inspecionar último run para o pipeline de teste)
-- Substitua '<PIPELINE_EXECUTION_ID>' pelo pipeline_execution_id retornado no teste ou verifique por redacao_id
SELECT * FROM pipeline_steps
WHERE pipeline_execution_id = '<PIPELINE_EXECUTION_ID>'
ORDER BY created_at DESC
LIMIT 100;

-- Se você não tem pipeline_execution_id, pesquise pelo essay_id (substitua <REDAÇÃO_ID>):
SELECT * FROM pipeline_steps
WHERE input_text IS NOT NULL AND input_text LIKE '%' || '<TEXTO_DE_TESTE_PEQUENO>' || '%'
ORDER BY created_at DESC
LIMIT 100;

-- 7) Últimos registros salvos de analyze_c1 / analyze_c2_c3 (útil para ver o output_result salvo no DB)
SELECT pipeline_execution_id, step_name, model_used, cache_used, execution_time_ms, output_result, created_at
FROM pipeline_steps
WHERE step_name IN ('analyze_c1','analyze_c2_c3')
ORDER BY created_at DESC
LIMIT 50;

-- 8) Verificar conteúdo do output_result (se foi salva a resposta JSON da LLM) — exemplo para as últimas 10 entradas analyze_c1
SELECT id, pipeline_execution_id, created_at, output_result
FROM pipeline_steps
WHERE step_name = 'analyze_c1'
ORDER BY created_at DESC
LIMIT 10;

-- 9) Buscar prompts e parâmetros completos (útil para confirmar max_tokens definido)
SELECT task_id, modelo_recomendado, parametros ->> 'temperatura' AS temperatura, parametros ->> 'max_tokens' AS max_tokens
FROM llm_prompts
WHERE task_id IN ('correcao_c1','correcao_c2','correcao_c3');

-- Observações:
-- - Substitua <PIPELINE_EXECUTION_ID>, <REDAÇÃO_ID> ou <TEXTO_DE_TESTE_PEQUENO> conforme necessário.
-- - Cole os resultados relevantes (especialmente os valores exatos de model_slug e os logs/JSON em output_result ou o body de erro) aqui no chat para eu analisar.
