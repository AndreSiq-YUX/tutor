-- RLS para tabelas sensíveis expostas via Data API (foco: aluno vê só seus dados; admin gerencia)

-- ========== USERS (perfil) ==========
DROP POLICY IF EXISTS users_update_own ON public.users;
CREATE POLICY users_update_own ON public.users
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ========== ESSAYS & CORRECTIONS ==========
ALTER TABLE public.essays ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS essays_select_own ON public.essays;
CREATE POLICY essays_select_own ON public.essays
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS essays_insert_own ON public.essays;
CREATE POLICY essays_insert_own ON public.essays
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS essays_update_own ON public.essays;
CREATE POLICY essays_update_own ON public.essays
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS essays_delete_own ON public.essays;
CREATE POLICY essays_delete_own ON public.essays
  FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS essays_admin_all ON public.essays;
CREATE POLICY essays_admin_all ON public.essays
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'admin')
  );

ALTER TABLE public.essay_corrections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS essay_corrections_select_own ON public.essay_corrections;
CREATE POLICY essay_corrections_select_own ON public.essay_corrections
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS essay_corrections_insert_own ON public.essay_corrections;
CREATE POLICY essay_corrections_insert_own ON public.essay_corrections
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS essay_corrections_update_own ON public.essay_corrections;
CREATE POLICY essay_corrections_update_own ON public.essay_corrections
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS essay_corrections_admin_all ON public.essay_corrections;
CREATE POLICY essay_corrections_admin_all ON public.essay_corrections
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'admin')
  );

ALTER TABLE public.essay_versions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS essay_versions_select_via_essay ON public.essay_versions;
CREATE POLICY essay_versions_select_via_essay ON public.essay_versions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.essays e WHERE e.id = essay_id AND e.user_id = auth.uid())
  );

DROP POLICY IF EXISTS essay_versions_admin_all ON public.essay_versions;
CREATE POLICY essay_versions_admin_all ON public.essay_versions
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'admin')
  );

-- ========== CHAT ==========
ALTER TABLE public.chat_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS chat_sessions_own ON public.chat_sessions;
CREATE POLICY chat_sessions_own ON public.chat_sessions
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS chat_messages_own ON public.chat_messages;
CREATE POLICY chat_messages_own ON public.chat_messages
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ========== PIPELINE ==========
ALTER TABLE public.pipeline_executions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS pipeline_executions_select_own ON public.pipeline_executions;
CREATE POLICY pipeline_executions_select_own ON public.pipeline_executions
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS pipeline_executions_insert_own ON public.pipeline_executions;
CREATE POLICY pipeline_executions_insert_own ON public.pipeline_executions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS pipeline_executions_admin_all ON public.pipeline_executions;
CREATE POLICY pipeline_executions_admin_all ON public.pipeline_executions
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'admin')
  );

ALTER TABLE public.pipeline_steps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS pipeline_steps_select_via_execution ON public.pipeline_steps;
CREATE POLICY pipeline_steps_select_via_execution ON public.pipeline_steps
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.pipeline_executions pe
      WHERE pe.id = pipeline_execution_id AND pe.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS pipeline_steps_admin_all ON public.pipeline_steps;
CREATE POLICY pipeline_steps_admin_all ON public.pipeline_steps
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'admin')
  );

-- ========== PLANO / TUTOR ==========
ALTER TABLE public.plan_activities ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS plan_activities_select_via_plan ON public.plan_activities;
CREATE POLICY plan_activities_select_via_plan ON public.plan_activities
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.study_plans sp
      WHERE sp.id = study_plan_id AND sp.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS plan_activities_mutate_via_plan ON public.plan_activities;
CREATE POLICY plan_activities_mutate_via_plan ON public.plan_activities
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.study_plans sp
      WHERE sp.id = study_plan_id AND sp.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.study_plans sp
      WHERE sp.id = study_plan_id AND sp.user_id = auth.uid()
    )
  );

ALTER TABLE public.tutor_actions_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tutor_actions_log_own ON public.tutor_actions_log;
CREATE POLICY tutor_actions_log_own ON public.tutor_actions_log
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS tutor_actions_log_insert_own ON public.tutor_actions_log;
CREATE POLICY tutor_actions_log_insert_own ON public.tutor_actions_log
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ========== BADGES ==========
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS badges_read_authenticated ON public.badges;
CREATE POLICY badges_read_authenticated ON public.badges
  FOR SELECT TO authenticated USING (true);

ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_badges_own ON public.user_badges;
CREATE POLICY user_badges_own ON public.user_badges
  FOR SELECT USING (auth.uid() = user_id);

-- ========== INSTITUIÇÕES / TURMAS (leitura para cadastro) ==========
ALTER TABLE public.institutions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS institutions_read_auth ON public.institutions;
CREATE POLICY institutions_read_auth ON public.institutions
  FOR SELECT TO authenticated USING (true);

ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS classes_read_auth ON public.classes;
CREATE POLICY classes_read_auth ON public.classes
  FOR SELECT TO authenticated USING (true);

ALTER TABLE public.student_class_link ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS student_class_link_own ON public.student_class_link;
CREATE POLICY student_class_link_own ON public.student_class_link
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ========== LOGS DE USO (somente próprio usuário) ==========
ALTER TABLE public.ai_api_usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_ai_usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.embeddings_usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_ai_usage_metrics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ai_api_usage_logs_own ON public.ai_api_usage_logs;
CREATE POLICY ai_api_usage_logs_own ON public.ai_api_usage_logs
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS chat_ai_usage_logs_own ON public.chat_ai_usage_logs;
CREATE POLICY chat_ai_usage_logs_own ON public.chat_ai_usage_logs
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS embeddings_usage_logs_own ON public.embeddings_usage_logs;
CREATE POLICY embeddings_usage_logs_own ON public.embeddings_usage_logs
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS user_ai_usage_metrics_own ON public.user_ai_usage_metrics;
CREATE POLICY user_ai_usage_metrics_own ON public.user_ai_usage_metrics
  FOR SELECT USING (auth.uid() = user_id);

-- ========== CORRECTIONS (tabela legada; acesso via essay do aluno) ==========
DROP POLICY IF EXISTS corrections_select_via_essay ON public.corrections;
CREATE POLICY corrections_select_via_essay ON public.corrections
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.essays e WHERE e.id = essay_id AND e.user_id = auth.uid())
  );

DROP POLICY IF EXISTS corrections_admin ON public.corrections;
CREATE POLICY corrections_admin ON public.corrections
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'admin')
  );

-- ========== MÉTRICAS / CACHE internos (admin) ==========
ALTER TABLE public.metrics_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.metrics_quality ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pipeline_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rag_queries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.temp_essay_storage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_study_activities ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS metrics_admin ON public.metrics_usage;
CREATE POLICY metrics_admin ON public.metrics_usage
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'admin')
  );

DROP POLICY IF EXISTS metrics_quality_admin ON public.metrics_quality;
CREATE POLICY metrics_quality_admin ON public.metrics_quality
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'admin')
  );

DROP POLICY IF EXISTS moderation_flags_admin ON public.moderation_flags;
CREATE POLICY moderation_flags_admin ON public.moderation_flags
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'admin')
  );

DROP POLICY IF EXISTS pipeline_cache_admin ON public.pipeline_cache;
CREATE POLICY pipeline_cache_admin ON public.pipeline_cache
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'admin')
  );

DROP POLICY IF EXISTS rag_queries_own ON public.rag_queries;
CREATE POLICY rag_queries_own ON public.rag_queries
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS temp_essay_storage_own ON public.temp_essay_storage;
CREATE POLICY temp_essay_storage_own ON public.temp_essay_storage
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS user_study_activities_own ON public.user_study_activities;
CREATE POLICY user_study_activities_own ON public.user_study_activities
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
