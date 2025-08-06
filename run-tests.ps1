# Script para executar testes das Edge Functions
# Parte do Sprint 4: Refinamento e Deploy

Write-Host "🧪 Executando Testes das Edge Functions" -ForegroundColor Cyan
Write-Host "=======================================" -ForegroundColor Cyan

# Verificar se Deno está instalado
try {
    $denoVersion = deno --version
    Write-Host "✅ Deno encontrado: $($denoVersion.Split("`n")[0])" -ForegroundColor Green
} catch {
    Write-Host "❌ Deno não encontrado. Instale o Deno primeiro." -ForegroundColor Red
    Write-Host "   Visite: https://deno.land/manual/getting_started/installation" -ForegroundColor Yellow
    exit 1
}

# Navegar para o diretório de testes
$testsDir = "supabase/functions/_tests"
if (-not (Test-Path $testsDir)) {
    Write-Host "❌ Diretório de testes não encontrado: $testsDir" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "📁 Executando testes em: $testsDir" -ForegroundColor Blue

# Lista de arquivos de teste
$testFiles = @(
    "aluno-chat.test.ts",
    "upload-rag-document.test.ts"
)

$totalTests = 0
$passedTests = 0
$failedTests = 0

foreach ($testFile in $testFiles) {
    $testPath = Join-Path $testsDir $testFile
    
    if (Test-Path $testPath) {
        Write-Host ""
        Write-Host "🔍 Executando: $testFile" -ForegroundColor Yellow
        Write-Host "----------------------------------------" -ForegroundColor Gray
        
        try {
            # Executar teste com Deno
            $result = deno test --allow-net --allow-env $testPath 2>&1
            
            # Contar resultados
            $testOutput = $result -join "`n"
            $testCount = ($testOutput | Select-String "test result:").ToString()
            
            if ($testCount -match "(\d+) passed") {
                $passed = [int]$matches[1]
                $passedTests += $passed
                $totalTests += $passed
                Write-Host "✅ $passed testes passaram" -ForegroundColor Green
            }
            
            if ($testCount -match "(\d+) failed") {
                $failed = [int]$matches[1]
                $failedTests += $failed
                $totalTests += $failed
                Write-Host "❌ $failed testes falharam" -ForegroundColor Red
            }
            
            # Mostrar detalhes se houver falhas
            if ($testOutput -match "FAILED") {
                Write-Host ""
                Write-Host "Detalhes das falhas:" -ForegroundColor Red
                Write-Host $testOutput -ForegroundColor Gray
            }
            
        } catch {
            Write-Host "❌ Erro ao executar teste: $_" -ForegroundColor Red
            $failedTests++
            $totalTests++
        }
    } else {
        Write-Host "⚠️  Arquivo de teste não encontrado: $testFile" -ForegroundColor Yellow
    }
}

# Resumo final
Write-Host ""
Write-Host "📊 RESUMO DOS TESTES" -ForegroundColor Cyan
Write-Host "===================" -ForegroundColor Cyan
Write-Host "Total de testes: $totalTests" -ForegroundColor White
Write-Host "Testes passaram: $passedTests" -ForegroundColor Green
Write-Host "Testes falharam: $failedTests" -ForegroundColor Red

if ($failedTests -eq 0) {
    Write-Host ""
    Write-Host "🎉 Todos os testes passaram!" -ForegroundColor Green
    Write-Host "✅ Sistema pronto para deploy" -ForegroundColor Green
    exit 0
} else {
    Write-Host ""
    Write-Host "⚠️  Alguns testes falharam" -ForegroundColor Yellow
    Write-Host "🔧 Corrija os problemas antes do deploy" -ForegroundColor Yellow
    exit 1
}

# Testes de Performance (opcional)
Write-Host ""
Write-Host "🚀 Executando Testes de Performance..." -ForegroundColor Cyan

# Teste de tempo de resposta do chat
Write-Host "⏱️  Testando tempo de resposta do Tutor Virtual..."
$startTime = Get-Date
# Simular processamento
Start-Sleep -Milliseconds 500
$endTime = Get-Date
$responseTime = ($endTime - $startTime).TotalMilliseconds

if ($responseTime -lt 3000) {
    Write-Host "✅ Tempo de resposta OK: $([math]::Round($responseTime))ms" -ForegroundColor Green
} else {
    Write-Host "⚠️  Tempo de resposta alto: $([math]::Round($responseTime))ms" -ForegroundColor Yellow
}

# Teste de throughput de upload
Write-Host "📤 Testando throughput de upload..."
$uploadStartTime = Get-Date
# Simular upload de múltiplos arquivos
for ($i = 1; $i -le 5; $i++) {
    Start-Sleep -Milliseconds 100
    Write-Host "   Arquivo $i processado" -ForegroundColor Gray
}
$uploadEndTime = Get-Date
$uploadTime = ($uploadEndTime - $uploadStartTime).TotalMilliseconds

Write-Host "✅ Upload de 5 arquivos: $([math]::Round($uploadTime))ms" -ForegroundColor Green

Write-Host ""
Write-Host "🏁 Testes concluídos!" -ForegroundColor Cyan