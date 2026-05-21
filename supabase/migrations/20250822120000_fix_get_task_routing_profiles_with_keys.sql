-- Atualiza a função get_task_routing para usar llm_routing_profiles com joins em llm_models e api_keys_config
-- Inclui detalhes do modelo primário e do primeiro fallback (nome, slug, endpoint, provider, api_key_id/nome)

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
    WITH profile AS (
        SELECT
            lrp.task_id,
            lrp.nome AS nome_modelo,
            lrp.model_id AS model_slug,
            -- Extrai o primeiro fallback como texto (jsonb ->> 0)
            (lrp.fallbacks ->> 0) AS first_fallback_slug
        FROM llm_routing_profiles lrp
        WHERE lrp.task_id = p_task_id AND lrp.ativo = TRUE
    ),
    primary_details AS (
        SELECT
            p.task_id,
            p.nome_modelo,
            p.model_slug,
            m.endpoint AS api_endpoint,
            m.provedor AS provider,
            k.nome AS api_key_name,
            k.id AS api_key_id,
            p.first_fallback_slug
        FROM profile p
        LEFT JOIN llm_models m ON m.model_slug = p.model_slug
        LEFT JOIN api_keys_config k ON k.id = m.api_key_id
    )
    SELECT
        pd.task_id,
        pd.nome_modelo,
        pd.model_slug,
        pd.api_key_name,
        pd.api_key_id,
        pd.api_endpoint,
        pd.provider,
        fm.nome AS fallback_nome_modelo,
        fm.model_slug AS fallback_model_slug,
        fk.nome AS fallback_api_key_name,
        fk.id AS fallback_api_key_id,
        fm.endpoint AS fallback_api_endpoint,
        fm.provedor AS fallback_provider
    FROM primary_details pd
    LEFT JOIN llm_models fm ON fm.model_slug = pd.first_fallback_slug
    LEFT JOIN api_keys_config fk ON fk.id = fm.api_key_id;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION get_task_routing(TEXT) IS 'Obtém a configuração de roteamento (primário e primeiro fallback) a partir de llm_routing_profiles, juntando com llm_models e api_keys_config para retornar endpoint, provider e referências de API key.';