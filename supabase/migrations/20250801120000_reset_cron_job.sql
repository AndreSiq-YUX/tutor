-- Remove a tarefa cron existente para process-rag-embeddings, se houver
SELECT cron.unschedule(jobname) FROM cron.job WHERE jobname = 'process-rag-embeddings-job';

-- Adiciona uma nova tarefa cron para ser executada a cada 5 minutos
SELECT cron.schedule(
  'process-rag-embeddings-job', -- nome do job
  '*/5 * * * *', -- a cada 5 minutos
  $$
  SELECT net.http_post(
    url:='https://ktkbqhrddoxbiufcyahi.supabase.co/functions/v1/process-rag-embeddings',
    headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt0a2JxaHJkZG94Yml1ZmN5YWhpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MjE5MjM1MjksImV4cCI6MjAzNzQ5OTUyOX0.3_s_G5hDONLw3g1aA02t3iHn2yw_K_F3o_i4i_koHjI"}'::jsonb,
    body:='{}'::jsonb
  );
  $$
);