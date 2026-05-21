# Script de deploy incremental das Edge Functions (Produção)
# - Lê SUPABASE_PROJECT_REF do ambiente
# - Publica apenas funções alteradas (hash por função + _shared)
# - Mantém um cache de hashes em .supabase/deploy/functions-hashes.json

Write-Host "Deploy das Edge Functions - Tutor1000 (produção)" -ForegroundColor Cyan

$ErrorActionPreference = 'Stop'

# Variáveis de ambiente necessárias
$projectRef = $env:SUPABASE_PROJECT_REF
$accessTokenPresent = [string]::IsNullOrWhiteSpace($env:SUPABASE_ACCESS_TOKEN) -eq $false

if (-not $projectRef) {
  Write-Host "ERRO: Variável de ambiente SUPABASE_PROJECT_REF não definida (produção)." -ForegroundColor Red
  Write-Host "Defina SUPABASE_PROJECT_REF com o REFERENCE ID do projeto de produção (ex: abcdefghijklmnopqrst)." -ForegroundColor Yellow
  exit 1
}

if (-not $accessTokenPresent) {
  Write-Host "AVISO: SUPABASE_ACCESS_TOKEN não definido. O CLI usará o login local (se existir)." -ForegroundColor Yellow
}

# Caminhos
$repoRoot = (Get-Location).Path
$functionsRoot = Join-Path $repoRoot 'supabase/functions'
$sharedDir = Join-Path $functionsRoot '_shared'
$stateDir = Join-Path $repoRoot '.supabase/deploy'
$hashFile = Join-Path $stateDir 'functions-hashes.json'

# Garantir diretório de estado
if (-not (Test-Path $stateDir)) { New-Item -ItemType Directory -Path $stateDir | Out-Null }

# Carregar hashes anteriores
$previousHashes = @{}
if (Test-Path $hashFile) {
  try {
    $json = Get-Content $hashFile -Raw | ConvertFrom-Json
    if ($json) { $previousHashes = $json }
  } catch { Write-Host "AVISO: Falha ao ler cache de hashes, será recriado." -ForegroundColor Yellow }
}

# Descobrir funções (pastas com index.ts), ignorando pastas iniciadas com '_'
$functionDirs = Get-ChildItem -Path $functionsRoot -Directory |
  Where-Object { $_.Name -notlike '_*' -and (Test-Path (Join-Path $_.FullName 'index.ts')) }

if (-not $functionDirs -or $functionDirs.Count -eq 0) {
  Write-Host "Nenhuma função encontrada para deploy. Abortando." -ForegroundColor Red
  exit 1
}

# Função utilitária: calcular hash combinado de uma função + _shared
function Get-FunctionHash([string]$funcDirPath, [string]$sharedPath) {
  $files = @()
  if (Test-Path $funcDirPath) { $files += (Get-ChildItem -Path $funcDirPath -Recurse -File -Include *.ts,*.tsx,*.json) }
  if (Test-Path $sharedPath) { $files += (Get-ChildItem -Path $sharedPath -Recurse -File -Include *.ts,*.tsx,*.json) }

  if ($files.Count -eq 0) { return '' }

  # Ordena para estabilidade
  $files = $files | Sort-Object FullName

  $concat = New-Object System.Text.StringBuilder
  foreach ($f in $files) {
    try {
      $fh = Get-FileHash -Algorithm SHA256 -Path $f.FullName
      [void]$concat.AppendLine("$($fh.Hash) $($f.FullName)")
    } catch { [void]$concat.AppendLine("ERR $($f.FullName)") }
  }

  $bytes = [System.Text.Encoding]::UTF8.GetBytes($concat.ToString())
  $sha = [System.Security.Cryptography.SHA256]::Create()
  $hashBytes = $sha.ComputeHash($bytes)
  ($hashBytes | ForEach-Object { $_.ToString('x2') }) -join ''
}

# Determinar funções alteradas
$changed = @()
$currentHashes = @{}
foreach ($dir in $functionDirs) {
  $name = $dir.Name
  $hash = Get-FunctionHash -funcDirPath $dir.FullName -sharedPath $sharedDir
  $currentHashes[$name] = $hash

  $prev = $null
  if ($previousHashes.PSObject.Properties.Name -contains $name) { $prev = $previousHashes.$name }

  if (-not $prev -or $prev -ne $hash) {
    $changed += $name
  }
}

if ($changed.Count -eq 0) {
  Write-Host "Nenhuma função alterada detectada. Nada a publicar." -ForegroundColor Green
  exit 0
}

Write-Host "Funções alteradas (serão publicadas): $($changed -join ', ')" -ForegroundColor Yellow

# Deploy
$anyError = $false
foreach ($func in $changed) {
  Write-Host "Deploy: $func" -ForegroundColor Blue
  supabase functions deploy $func --project-ref $projectRef
  if ($LASTEXITCODE -eq 0) {
    Write-Host "SUCESSO: $func" -ForegroundColor Green
  } else {
    Write-Host "ERRO: $func (exit=$LASTEXITCODE)" -ForegroundColor Red
    $anyError = $true
  }
}

# Persistir hashes somente se todos os deploys foram bem-sucedidos
if (-not $anyError) {
  try {
    ($currentHashes | ConvertTo-Json -Depth 4) | Set-Content -Path $hashFile -Encoding UTF8
    Write-Host "Cache de hashes atualizado em $hashFile" -ForegroundColor DarkGray
  } catch {
    Write-Host "AVISO: Falha ao gravar cache de hashes: $($_.Exception.Message)" -ForegroundColor Yellow
  }
} else {
  Write-Host "Alguns deploys falharam. O cache de hashes não foi atualizado." -ForegroundColor Yellow
  exit 2
}

Write-Host "Deploy concluído." -ForegroundColor Cyan