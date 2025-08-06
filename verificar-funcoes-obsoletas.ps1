# Script PowerShell para identificar funções Supabase obsoletas
# Autor: Kiro AI Assistant
# Data: 01/08/2025

Write-Host "🔍 Verificando funções Supabase obsoletas..." -ForegroundColor Yellow
Write-Host "=========================================="

# Funções principais que DEVEM ser mantidas (baseado na análise do código)
$funcoesEssenciais = @(
    "aluno-chat",
    "upload-rag-async",
    "process-rag-embeddings",
    "rag-search",
    "ocr",
    "execute-pipeline",
    "corrigir-redacao",
    "test-chat"
)

# Funções de backup/teste que PODEM ser removidas
$funcoesParaRemover = @(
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

# Funções backup que PODEM ser removidas
$funcoesBackupParaRemover = @(
    "aluno-chat/index-backup-original.ts",
    "aluno-chat/index-with-tracking.ts",
    "execute-pipeline/index-backup-original.ts",
    "execute-pipeline/index-backup.ts",
    "execute-pipeline/index-corrupted-backup.ts",
    "execute-pipeline/index-debug-v2.ts",
    "execute-pipeline/index-debug.ts",
    "execute-pipeline/index-fixed-v2.ts",
    "execute-pipeline/index-fixed.ts",
    "execute-pipeline/index-hybrid.ts",
    "execute-pipeline/index-multi-llm.ts",
    "execute-pipeline/index-production.ts",
    "execute-pipeline/index-simple-test.ts",
    "execute-pipeline/index-test.ts",
    "execute-pipeline/index-with-tracking.ts",
    "execute-pipeline/index-working.ts",
    "jina-embeddings/index-backup-original.ts",
    "jina-embeddings/index-with-cache.ts",
    "jina-embeddings/index-with-tracking.ts",
    "rag-search/index-backup-original.ts",
    "rag-search/index-with-tracking.ts",
    "update-chat-summary/index-backup-original.ts",
    "update-chat-summary/index-with-tracking.ts",
    "corrigir-redacao/index-backup.ts",
    "corrigir-redacao/index-test.ts",
    "test-model/index-backup.ts",
    "test-model/index-simple.ts"
)

Write-Host "✅ Funções essenciais que serão mantidas:" -ForegroundColor Green
foreach ($funcao in $funcoesEssenciais) {
    Write-Host "   - $funcao" -ForegroundColor Green
}

Write-Host "`n⚠️ Funções que podem ser removidas:" -ForegroundColor Yellow
foreach ($funcao in $funcoesParaRemover) {
    Write-Host "   - $funcao" -ForegroundColor Yellow
}

Write-Host "`nArquivos de backup que podem ser removidos:" -ForegroundColor Red
foreach ($arquivo in $funcoesBackupParaRemover) {
    Write-Host "   - supabase/functions/$arquivo" -ForegroundColor Red
}

Write-Host "`n📊 Resumo:" -ForegroundColor Cyan
Write-Host "   Funções essenciais: $($funcoesEssenciais.Count)" -ForegroundColor Green
Write-Host "   Funções para remover: $($funcoesParaRemover.Count)" -ForegroundColor Yellow
Write-Host "   Arquivos backup para remover: $($funcoesBackupParaRemover.Count)" -ForegroundColor Red

# Criar pasta de backup
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupFolder = "backup_funcoes_obsoletas_$timestamp"
New-Item -ItemType Directory -Path $backupFolder -Force | Out-Null
Write-Host "`n📁 Pasta de backup criada: $backupFolder" -ForegroundColor Blue

# Contadores
$arquivosMovidos = 0
$arquivosErro = 0

# Mover funções obsoletas para backup
Write-Host "`n🚚 Movendo funções obsoletas para backup..." -ForegroundColor Cyan

foreach ($funcao in $funcoesParaRemover) {
    $caminhoFuncao = "supabase/functions/$funcao"
    if (Test-Path $caminhoFuncao) {
        try {
            # Criar estrutura de pastas no backup
            $destinoBackup = "$backupFolder/$caminhoFuncao"
            $pastaDestino = Split-Path $destinoBackup -Parent
            New-Item -ItemType Directory -Path $pastaDestino -Force | Out-Null
            
            # Mover pasta inteira
            Move-Item $caminhoFuncao $destinoBackup -Force
            Write-Host "✅ Movido: $funcao" -ForegroundColor Green
            $arquivosMovidos++
        }
        catch {
            Write-Host "❌ Erro ao mover $funcao : $($_.Exception.Message)" -ForegroundColor Red
            $arquivosErro++
        }
    }
    else {
        Write-Host "⚠️  Pasta não encontrada: $funcao" -ForegroundColor Yellow
    }
}

# Mover arquivos de backup individuais
Write-Host "`n📄 Movendo arquivos de backup individuais..." -ForegroundColor Cyan

foreach ($arquivo in $funcoesBackupParaRemover) {
    $caminhoArquivo = "supabase/functions/$arquivo"
    if (Test-Path $caminhoArquivo) {
        try {
            # Criar estrutura de pastas no backup
            $destinoBackup = "$backupFolder/$caminhoArquivo"
            $pastaDestino = Split-Path $destinoBackup -Parent
            New-Item -ItemType Directory -Path $pastaDestino -Force | Out-Null
            
            # Mover arquivo
            Move-Item $caminhoArquivo $destinoBackup -Force
            Write-Host "✅ Movido: $arquivo" -ForegroundColor Green
            $arquivosMovidos++
        }
        catch {
            Write-Host "❌ Erro ao mover $arquivo : $($_.Exception.Message)" -ForegroundColor Red
            $arquivosErro++
        }
    }
    else {
        Write-Host "⚠️  Arquivo não encontrado: $arquivo" -ForegroundColor Yellow
    }
}

Write-Host "`n==========================================" -ForegroundColor Yellow
Write-Host "📊 RESUMO FINAL" -ForegroundColor Yellow
Write-Host "==========================================" -ForegroundColor Yellow
Write-Host "Arquivos movidos: $arquivosMovidos" -ForegroundColor Green
Write-Host "Arquivos com erro: $arquivosErro" -ForegroundColor Red
Write-Host "Backup criado em: $backupFolder" -ForegroundColor Blue
Write-Host "==========================================" -ForegroundColor Yellow

if ($arquivosErro -eq 0) {
    Write-Host "🎉 Limpeza de funções obsoletas concluída com sucesso!" -ForegroundColor Green
}
else {
    Write-Host "⚠️  Limpeza concluída com $arquivosErro erros." -ForegroundColor Yellow
}
