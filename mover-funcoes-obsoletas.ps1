# Script PowerShell para mover funções Supabase obsoletas
# Autor: Kiro AI Assistant
# Data: 01/08/2025

Write-Host "🚚 Movendo funções Supabase obsoletas..." -ForegroundColor Yellow

# Criar pasta de backup
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupFolder = "backup_funcoes_obsoletas_$timestamp"
New-Item -ItemType Directory -Path $backupFolder -Force | Out-Null
Write-Host "📁 Pasta de backup criada: $backupFolder" -ForegroundColor Green

# Funções para mover
$funcoesParaMover = @(
    "rag-backup",
    "rag-performance",
    "test-chat-table",
    "test-insert-only",
    "test-jina-direct",
    "test-jina-minimal",
    "test-jina-only",
    "test-model",
    "test-simple",
    "test-simple-upload",
    "upload-minimal",
    "upload-rag-document-debug",
    "upload-rag-hybrid-final",
    "upload-rag-integrated",
    "upload-rag-simple",
    "upload-simple-with-jina",
    "upload-text-only",
    "upload-with-jina-debug"
)

$arquivosMovidos = 0
$arquivosErro = 0

foreach ($funcao in $funcoesParaMover) {
    $caminhoOrigem = "supabase/functions/$funcao"
    $caminhoDestino = "$backupFolder/supabase/functions/$funcao"
    
    if (Test-Path $caminhoOrigem) {
        try {
            # Criar estrutura de pastas no destino
            $pastaDestino = Split-Path $caminhoDestino -Parent
            New-Item -ItemType Directory -Path $pastaDestino -Force | Out-Null
            
            # Mover pasta
            Move-Item $caminhoOrigem $caminhoDestino -Force
            Write-Host "✅ Movido: $funcao" -ForegroundColor Green
            $arquivosMovidos++
        }
        catch {
            Write-Host "❌ Erro ao mover $funcao" -ForegroundColor Red
            $arquivosErro++
        }
    }
    else {
        Write-Host "⚠️  Não encontrado: $funcao" -ForegroundColor Yellow
    }
}

Write-Host "`n📊 Resumo:" -ForegroundColor Cyan
Write-Host "Arquivos movidos: $arquivosMovidos" -ForegroundColor Green
Write-Host "Arquivos com erro: $arquivosErro" -ForegroundColor Red
Write-Host "Backup em: $backupFolder" -ForegroundColor Blue
