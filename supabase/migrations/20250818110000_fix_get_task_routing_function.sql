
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
    WITH routing_config AS (
        -- 1. Pega a configuração da tarefa e extrai o primeiro fallback
        SELECT
            rc.task_name,
            rc.primary_model AS primary_model_slug,
            (rc.fallback_models ->> 0) AS first_fallback_model_slug -- Pega o primeiro modelo do array JSON
        FROM
            llm_routing_config rc
        WHERE
            rc.task_name = p_task_id AND rc.is_active = TRUE
    ),
    primary_model_details AS (
        -- 2. Junta com a tabela de modelos para obter detalhes do modelo PRIMÁRIO
        SELECT
            rc.task_name,
            rc.first_fallback_model_slug,
            m.nome AS primary_nome_modelo,
            m.model_slug AS primary_model_slug,
            k.nome AS primary_api_key_name,
            k.id AS primary_api_key_id,
            m.endpoint AS primary_api_endpoint,
            m.provedor AS primary_provider
        FROM
            routing_config rc
        JOIN
            llm_models m ON m.model_slug = rc.primary_model_slug
        LEFT JOIN
            api_keys_config k ON k.id = m.api_key_id
    )
    -- 3. Junta novamente com a tabela de modelos para obter detalhes do modelo de FALLBACK
    SELECT
        pmd.task_name,
        -- Detalhes do modelo primário
        pmd.primary_nome_modelo,
        pmd.primary_model_slug,
        pmd.primary_api_key_name,
        pmd.primary_api_key_id,
        pmd.primary_api_endpoint,
        pmd.primary_provider,
        -- Detalhes do modelo de fallback
        fm.nome AS fallback_nome_modelo,
        fm.model_slug AS fallback_model_slug,
        fk.nome AS fallback_api_key_name,
        fk.id AS fallback_api_key_id,
        fm.endpoint AS fallback_api_endpoint,
        fm.provedor AS fallback_provider
    FROM
        primary_model_details pmd
    LEFT JOIN
        llm_models fm ON fm.model_slug = pmd.first_fallback_model_slug
    LEFT JOIN
        api_keys_config fk ON fk.id = fm.api_key_id;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION get_task_routing(TEXT) IS 'Obtém a configuração de roteamento completa (primário e fallback) para uma tarefa específica, buscando os dados diretamente da tabela llm_routing_config e juntando com as tabelas de modelos e chaves de API.';

