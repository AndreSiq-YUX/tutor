
UPDATE llm_routing_config
SET task_name = 'correcao_c1'
WHERE task_name = 'analyze_c1';

UPDATE llm_routing_config
SET task_name = 'correcao_c2_c3'
WHERE task_name = 'analyze_c2_c3';

UPDATE llm_routing_config
SET task_name = 'correcao_c4'
WHERE task_name = 'analyze_c4';

UPDATE llm_routing_config
SET task_name = 'correcao_c5'
WHERE task_name = 'analyze_c5';

UPDATE llm_routing_config
SET task_name = 'sintese_final'
WHERE task_name = 'generate_synthesis';

COMMENT ON TABLE llm_routing_config IS 'Atualiza os nomes das tarefas na tabela llm_routing_config para corresponderem aos IDs de tarefa usados pela função execute-pipeline.';
