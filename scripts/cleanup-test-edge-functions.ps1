# Remove Edge Functions de teste/debug do projeto Supabase (produção enxuta).
# Requer: supabase CLI logado (supabase login) e SUPABASE_PROJECT_REF

$ErrorActionPreference = 'Continue'
$projectRef = $env:SUPABASE_PROJECT_REF
if (-not $projectRef) {
  $projectRef = 'ktkbqhrddoxbiufcyahi'
  Write-Host "SUPABASE_PROJECT_REF não definido; usando $projectRef" -ForegroundColor Yellow
}

$toDelete = @(
  'aluno-chat-debug',
  'get-chat-messages',
  'test-chat-table',
  'test-insert-only',
  'test-jina-direct',
  'test-jina-minimal',
  'test-jina-only',
  'test-model',
  'test-simple',
  'test-simple-upload',
  'tutor-virtual',
  'upload-minimal',
  'upload-rag-document-debug',
  'upload-rag-integrated',
  'upload-rag-simple',
  'upload-simple-with-jina',
  'upload-text-only',
  'upload-with-jina-debug'
)

Write-Host "Removendo $($toDelete.Count) Edge Functions de teste do projeto $projectRef ..." -ForegroundColor Cyan

foreach ($name in $toDelete) {
  Write-Host "  -> $name" -ForegroundColor Gray
  $null = supabase functions delete $name --project-ref $projectRef 2>&1
  if ($LASTEXITCODE -ne 0) {
    Write-Host "    aviso: falha ou função já removida ($name)" -ForegroundColor Yellow
  }
}

Write-Host "Concluído. Liste o restante: supabase functions list --project-ref $projectRef" -ForegroundColor Green
