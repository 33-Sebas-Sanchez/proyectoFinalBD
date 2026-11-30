param(
    [switch]$LimpiarDatos
)

$ErrorActionPreference = 'Stop'
$repoRoot = $PSScriptRoot
$dockerBin = Join-Path $env:ProgramFiles 'Docker\Docker\resources\bin'

if ((Test-Path -LiteralPath $dockerBin) -and ($env:Path -notlike "*$dockerBin*")) {
    $env:Path = "$dockerBin;$env:Path"
}

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    throw 'No encuentro Docker. Instala e inicia Docker Desktop.'
}

Push-Location $repoRoot
try {
    $downArgs = @('-f', (Join-Path $repoRoot 'compose.yaml'), 'down')
    if ($LimpiarDatos) {
        $downArgs += '-v'
        Write-Host 'Deteniendo servicios y eliminando volumen de base de datos local…'
    } else {
        Write-Host 'Deteniendo todos los contenedores de Pixecodex…'
    }
    docker compose @downArgs
    if ($LASTEXITCODE -ne 0) { throw 'No se pudieron detener los servicios.' }
    Write-Host 'Servicios detenidos correctamente.'
} finally {
    Pop-Location
}
