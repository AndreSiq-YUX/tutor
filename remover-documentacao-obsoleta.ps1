# Script PowerShell para remover documentação obsoleta do projeto Tutor1000
# Autor: Kiro AI Assistant
# Data: 01/08/2025

Write-Host "Removendo documentacao obsoleta do projeto Tutor1000..."
Write-Host "======================================================="

# Arquivos .md obsoletos para remover (28 arquivos identificados)
$arquivosObsoletos = @(
    "adendo-jina-v4.md",
    "AI_COST_TRACKING_SYSTEM.md",
    "comparison-api-vs-corrections.md",
    "CONTROLE_IA_IMPROVEMENTS.md",
    "CORRECTIONS_SUMMARY.md",
    "COST_CALCULATION_FIXES.md",
    "cost-calculation-issues.md",
    "DADOS_REAIS_STATUS.md",
    "DEPLOY_INSTRUCTIONS.md",
    "estado-chat.md",
    "frontend-rag-direct.md",
    "GUIA_EXECUCAO_ETAPAS.md",
    "GUIA_EXECUCAO_SQL.md",
    "IMPLEMENTATION_PLAN.md",
    "IMPLEMENTATION_SUMMARY.md",
    "INSTRUÇÕES_FINAIS.md",
    "INSTRUÇÕES_MIGRAÇÃO.md",
    "INTEGRACAO_JINA_V4_RESUMO.md",
    "LOGS_METRICS_IMPLEMENTATION.md",
    "MACHINE_LEARNING_ANOMALY_DETECTION.md",
    "MERCADO_PAGO_SETUP.md",
    "PROMPTS_INTEGRATION_CHANGELOG.md",
    "RAG_ASYNC_ARCHITECTURE.md",
    "RAG_SOLUTION_SUMMARY.md",
    "REAL_API_INTEGRATION.md",
    "REAL_COST_SOLUTION.md",
    "REAL_COSTS_IMPLEMENTATION.md",
    "REAL_METRICS_IMPLEMENTATION.md",
    "SPEC_FRONTEND_EVOLUTION.md",
    "SPEC_RAG_MANAGEMENT.md",
    "SYSTEM_STRUCTURE_ANALYSIS.md"
)

# Criar pasta de backup
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupFolder = "backup_documentacao_obsoleta_$timestamp"
New-Item -ItemType Directory -Path $backupFolder -Force | Out-Null
Write-Host "Pasta de backup criada: $backupFolder"

Write-Host ""
Write-Host "Arquivos .md obsoletos identificados para remocao:"
foreach ($arquivo in $arquivosObsoletos) {
    Write-Host "   - $arquivo"
}

Write-Host ""
Write-Host "Total de arquivos para remover: $($arquivosObsoletos.Count)"

# Contadores
$arquivosMovidos = 0
$arquivosErro = 0

Write-Host ""
Write-Host "Movendo arquivos obsoletos para backup..."

foreach ($arquivo in $arquivosObsoletos) {
    if (Test-Path $arquivo) {
        try {
            # Mover arquivo para pasta de backup
            Move-Item $arquivo "$backupFolder/" -Force
            Write-Host "Movido: $arquivo"
            $arquivosMovidos++
        }
        catch {
            Write-Host "Erro ao mover $arquivo : $($_.Exception.Message)"
            $arquivosErro++
        }
    }
    else {
        Write-Host "Arquivo nao encontrado: $arquivo"
        $arquivosErro++
    }
}

Write-Host ""
Write-Host "======================================================="
Write-Host "RESUMO FINAL DA LIMPEZA"
Write-Host "======================================================="
Write-Host "Arquivos movidos com sucesso: $arquivosMovidos"
Write-Host "Arquivos com erro: $arquivosErro"
Write-Host "Backup criado em: $backupFolder"
Write-Host "======================================================="

if ($arquivosErro -eq 0) {
    Write-Host "Limpeza de documentacao obsoleta concluida com sucesso!"
    Write-Host "Os arquivos foram movidos para a pasta de backup."
}
else {
    Write-Host "Limpeza concluida com $arquivosErro erros ou arquivos nao encontrados."
}

Write-Host ""
Write-Host "Arquivos .md mantidos no projeto:"
Write-Host "   - Documentacao Completa.md"
Write-Host "   - PRD - Redacao.md"
Write-Host "   - ROADMAP.md"
Write-Host "   - Attributions.md"
Write-Host "   - DEPLOY_GUIDE.md"
Write-Host "   - RAG_SYSTEM_DOCUMENTATION.md"
Write-Host "   - SPEC_TUTOR_VIRTUAL.md"
Write-Host "   - LIMPEZA_CONCLUIDA.md"
Write-Host "   - LIMPEZA_SUPABASE_CONCLUIDA.md"
Write-Host "   - ANALISE_ARQUIVOS_MD.md"

Write-Host ""
Write-Host "Proximos passos:"
Write-Host "   1. Verifique o conteudo da pasta de backup"
Write-Host "   2. Apos confirmacao, voce pode excluir a pasta de backup"
Write-Host "   3. Os arquivos mantidos contem a documentacao atualizada"
