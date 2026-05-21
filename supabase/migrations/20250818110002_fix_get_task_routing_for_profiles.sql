
CREATE OR REPLACE FUNCTION get_task_routing(p_task_id TEXT)
RETURNS TABLE (
    task_id TEXT,
    nome_modelo TEXT,
    model_slug TEXT,
    api_key_name TEXT,
    api_key_id UUID,
    api_endpoint TEXT,
    provider TEXT,
    fallback_nome_modelo TEXT,
    fallback_model_slug TEXT,
    fallback_api_key_name TEXT,
    fallback_api_key_id UUID,
    fallback_api_endpoint TEXT,
    fallback_provider TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        lrp.task_id,
        lrp.nome AS nome_modelo,
        lrp.model_id AS model_slug,
        NULL::TEXT AS api_key_name,
        NULL::UUID AS api_key_id,
        NULL::TEXT AS api_endpoint,
        NULL::TEXT AS provider,
        fallback_lrp.nome AS fallback_nome_modelo,
        lrp.fallbacks[1] AS fallback_model_slug,
        NULL::TEXT AS fallback_api_key_name,
        NULL::UUID AS fallback_api_key_id,
        NULL::TEXT AS fallback_api_endpoint,
        NULL::TEXT AS fallback_provider
    FROM
        llm_routing_profiles lrp
    LEFT JOIN
        llm_routing_profiles fallback_lrp ON fallback_lrp.model_id = lrp.fallbacks[1]
    WHERE
        lrp.task_id = p_task_id AND lrp.ativo = TRUE;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION get_task_routing(TEXT) IS 'Obtém a configuração de roteamento para uma tarefa específica da tabela llm_routing_profiles.';
