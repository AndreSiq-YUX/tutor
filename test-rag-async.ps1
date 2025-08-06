# Script para testar a arquitetura RAG assíncrona
# Uso: .\test-rag-async.ps1

Write-Host "🧪 Testando arquitetura RAG assíncrona..." -ForegroundColor Green

# Testar upload assíncrono
Write-Host "📤 Testando upload assíncrono..." -ForegroundColor Yellow

# Dados de teste
$testData = @{
    title = "Teste de Documento Assíncrono"
    content = "Este é um documento de teste para verificar o funcionamento do sistema RAG assíncrono. O conteúdo deve ser processado em background para gerar embeddings."
    content_type = "cartilha"
    competencia = "C1"
    metadata = @{
        original_filename = "teste_async.txt"
        file_size = 150
        mime_type = "text/plain"
    }
} | ConvertTo-Json -Depth 10

Write-Host "📝 Dados de teste:" -ForegroundColor Cyan
Write-Host $testData -ForegroundColor Gray

# Chamar a função de upload assíncrono
Write-Host "🚀 Chamando upload-rag-async..." -ForegroundColor Yellow
$response = Invoke-RestMethod -Uri "https://ktkbqhrddoxbiufcyahi.supabase.co/functions/v1/upload-rag-async" -Method POST -Body $testData -ContentType "application/json"

Write-Host "📥 Resposta do upload:" -ForegroundColor Cyan
$response | ConvertTo-Json -Depth 10

if ($response.success) {
    Write-Host "✅ Upload assíncrono funcionou!" -ForegroundColor Green
    $documentId = $response.document_id
    Write-Host "📄 Document ID: $documentId" -ForegroundColor Gray
    
    # Testar processamento do embedding
    Write-Host "⚙️ Testando processamento de embedding..." -ForegroundColor Yellow
    
    $processData = @{
        document_id = $documentId
    } | ConvertTo-Json -Depth 10
    
    Write-Host "🚀 Chamando process-rag-embeddings..." -ForegroundColor Yellow
    $processResponse = Invoke-RestMethod -Uri "https://ktkbqhrddoxbiufcyahi.supabase.co/functions/v1/process-rag-embeddings" -Method POST -Body $processData -ContentType "application/json"
    
    Write-Host "📥 Resposta do processamento:" -ForegroundColor Cyan
    $processResponse | ConvertTo-Json -Depth 10
    
    if ($processResponse.success) {
        Write-Host "✅ Processamento de embedding funcionou!" -ForegroundColor Green
        Write-Host "📊 Processados: $($processResponse.processed_count)" -ForegroundColor Gray
        Write-Host "📊 Falhas: $($processResponse.failed_count)" -ForegroundColor Gray
    } else {
        Write-Host "❌ Processamento de embedding falhou!" -ForegroundColor Red
        Write-Host "📝 Erro: $($processResponse.error)" -ForegroundColor Gray
    }
} else {
    Write-Host "❌ Upload assíncrono falhou!" -ForegroundColor Red
    Write-Host "📝 Erro: $($response.error)" -ForegroundColor Gray
}

Write-Host "🏁 Teste da arquitetura RAG assíncrona concluído!" -ForegroundColor Green
