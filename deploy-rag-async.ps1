# Script para deploy das funções RAG assíncronas
# Uso: .\deploy-rag-async.ps1

Write-Host "🚀 Iniciando deploy das funções RAG assíncronas..." -ForegroundColor Green

# Deploy da função de upload assíncrono
Write-Host "📦 Deploying upload-rag-async function..." -ForegroundColor Yellow
supabase functions deploy upload-rag-async

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ upload-rag-async deployed successfully!" -ForegroundColor Green
} else {
    Write-Host "❌ Failed to deploy upload-rag-async" -ForegroundColor Red
    exit 1
}

# Deploy da função de processamento de embeddings
Write-Host "📦 Deploying process-rag-embeddings function..." -ForegroundColor Yellow
supabase functions deploy process-rag-embeddings

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ process-rag-embeddings deployed successfully!" -ForegroundColor Green
} else {
    Write-Host "❌ Failed to deploy process-rag-embeddings" -ForegroundColor Red
    exit 1
}

# Atualizar função de busca RAG
Write-Host "📦 Deploying updated rag-search function..." -ForegroundColor Yellow
supabase functions deploy rag-search

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ rag-search deployed successfully!" -ForegroundColor Green
} else {
    Write-Host "❌ Failed to deploy rag-search" -ForegroundColor Red
    exit 1
}

Write-Host "🎉 Todas as funções RAG assíncronas foram deployadas com sucesso!" -ForegroundColor Green
Write-Host "📋 Próximos passos:" -ForegroundColor Cyan
Write-Host "   1. Teste o upload assíncrono usando a função upload-rag-async" -ForegroundColor Cyan
Write-Host "   2. Execute o processamento em background usando process-rag-embeddings" -ForegroundColor Cyan
Write-Host "   3. Verifique que o RAG continua funcionando normalmente" -ForegroundColor Cyan
