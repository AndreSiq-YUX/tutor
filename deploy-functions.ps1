# Script para fazer deploy das Edge Functions
Write-Host "Deploy das Edge Functions - Tutor Virtual" -ForegroundColor Cyan

# Lista de funcoes principais
$functions = @(
    "aluno-chat", 
    "update-chat-summary", 
    "upload-rag-document", 
    "manage-rag-documents", 
    "rag-analytics", 
    "rag-search",
    "corrigir-redacao", 
    "execute-pipeline",
    "analyze-c1",
    "analyze-c2-c3", 
    "analyze-c4",
    "analyze-c5",
    "generate-synthesis",
    "get-chat-messages",
    "get-proactive-repertoire",
    "get-reactive-sources",
    "jina-embeddings",
    "ocr", 
    "test-model"
)

Write-Host "Verificando Edge Functions..." -ForegroundColor Blue

foreach ($func in $functions) {
    $funcPath = "supabase/functions/$func/index.ts"
    if (Test-Path $funcPath) {
        Write-Host "OK: $func" -ForegroundColor Green
    } else {
        Write-Host "ERRO: $func nao encontrada" -ForegroundColor Red
    }
}

Write-Host "Fazendo deploy das Edge Functions..." -ForegroundColor Yellow

# Deploy individual de cada funcao
foreach ($func in $functions) {
    Write-Host "Deploy: $func" -ForegroundColor Blue
    
    supabase functions deploy $func
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "SUCESSO: $func" -ForegroundColor Green
    } else {
        Write-Host "ERRO: $func" -ForegroundColor Red
    }
    
    Write-Host ""
}

Write-Host "Deploy concluido!" -ForegroundColor Green