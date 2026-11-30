param(
    [switch]$Start,
    [switch]$Build
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot

function Refresh-ToolPath {
    $machinePath = [Environment]::GetEnvironmentVariable('Path', 'Machine')
    $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
    $env:Path = "$machinePath;$userPath"

    $extraDirs = @(
        (Join-Path $env:ProgramFiles 'nodejs')
    )
    $adoptiumBase = Join-Path $env:ProgramFiles 'Eclipse Adoptium'
    if (Test-Path -LiteralPath $adoptiumBase) {
        Get-ChildItem -LiteralPath $adoptiumBase -Directory | Sort-Object Name -Descending | ForEach-Object {
            $extraDirs += (Join-Path $_.FullName 'bin')
        }
    }

    foreach ($dir in $extraDirs) {
        if ((Test-Path -LiteralPath $dir) -and ($env:Path -notlike "*$dir*")) {
            $env:Path = "$dir;$env:Path"
        }
    }
}

function Ensure-WingetPackage {
    param(
        [Parameter(Mandatory = $true)][string]$CommandName,
        [Parameter(Mandatory = $true)][string]$PackageId,
        [Parameter(Mandatory = $true)][string]$DisplayName
    )

    Refresh-ToolPath
    if (Get-Command $CommandName -ErrorAction SilentlyContinue) {
        Write-Host "$DisplayName ya está disponible."
        return
    }

    $winget = Get-Command winget -ErrorAction SilentlyContinue
    if (-not $winget) {
        throw "No se encontró winget para instalar $DisplayName ($PackageId). Instálalo manualmente y vuelve a intentar."
    }

    Write-Host "Instalando $DisplayName ($PackageId) mediante winget..."
    & $winget.Source install --id $PackageId --exact --accept-source-agreements --accept-package-agreements
    if ($LASTEXITCODE -ne 0 -and $LASTEXITCODE -ne 3010) {
        throw "No se pudo instalar $DisplayName (código $LASTEXITCODE)."
    }

    Refresh-ToolPath
    if (-not (Get-Command $CommandName -ErrorAction SilentlyContinue)) {
        Write-Warning "$DisplayName quedó instalado, pero puede requerir abrir una nueva terminal para actualizar el PATH."
    } else {
        Write-Host "$DisplayName instalado y listo."
    }
}

Ensure-WingetPackage -CommandName 'java' -PackageId 'EclipseAdoptium.Temurin.25.JDK' -DisplayName 'Eclipse Temurin JDK 25'
Ensure-WingetPackage -CommandName 'node' -PackageId 'OpenJS.NodeJS.LTS' -DisplayName 'Node.js LTS'

if ($Start) {
    $launcher = Join-Path $PSScriptRoot 'launcher.mjs'
    $args = @($launcher, 'start')
    if ($Build) { $args += '--build' }
    & node @args
    exit $LASTEXITCODE
}

Write-Host ''
Write-Host 'Entorno nativo listo. Para iniciar la aplicación ejecuta:'
Write-Host '  node scripts/launcher.mjs start'
