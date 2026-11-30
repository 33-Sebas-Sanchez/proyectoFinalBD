$ErrorActionPreference = 'Stop'
$repoRoot = $PSScriptRoot
$backendEnv = Join-Path $repoRoot 'Backend/.env'

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    throw 'No encuentro Docker. Instala e inicia Docker Desktop.'
}
if (-not (Test-Path -LiteralPath $backendEnv)) {
    throw 'No existe Backend/.env; no puedo identificar el entorno de Docker Compose.'
}

Push-Location $repoRoot
try {
    docker compose --env-file $backendEnv down
    if ($LASTEXITCODE -ne 0) { throw 'No se pudieron detener los servicios.' }
} finally {
    Pop-Location
}
