param(
    [switch]$Neon,
    [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'
$repoRoot = $PSScriptRoot
$dockerBin = Join-Path $env:ProgramFiles 'Docker\Docker\resources\bin'
$dockerDesktop = Join-Path $env:ProgramFiles 'Docker\Docker\Docker Desktop.exe'

if ((Test-Path -LiteralPath $dockerBin) -and ($env:Path -notlike "*$dockerBin*")) {
    $env:Path = "$dockerBin;$env:Path"
}

# 1. Instalar Docker Desktop automáticamente si falta
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host 'Docker no está instalado. Ejecutando instalador automático…'
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $repoRoot 'install-windows.ps1')
    $installCode = $LASTEXITCODE
    if ($installCode -eq 3010) {
        exit 0
    }
    if ($installCode -ne 0) {
        throw 'No se pudo instalar Docker Desktop automáticamente.'
    }
    if ((Test-Path -LiteralPath $dockerBin) -and ($env:Path -notlike "*$dockerBin*")) {
        $env:Path = "$dockerBin;$env:Path"
    }
    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
        throw 'Docker quedó instalado pero no aparece en PATH. Reinicia PowerShell (o Windows) y vuelve a ejecutar iniciar-windows.bat.'
    }
}

# 2. Iniciar Docker Desktop automáticamente si el motor aún no responde
$engineReady = $false
try {
    docker info *> $null
    $engineReady = ($LASTEXITCODE -eq 0)
} catch {
    $engineReady = $false
}

if (-not $engineReady) {
    if (Test-Path -LiteralPath $dockerDesktop) {
        if (-not (Get-Process -Name 'Docker Desktop' -ErrorAction SilentlyContinue)) {
            Write-Host 'Iniciando Docker Desktop…'
            Start-Process -FilePath $dockerDesktop
        }
    }
    Write-Host 'Esperando a que Docker Engine esté listo (puede tardar 1-2 minutos la primera vez)…'
    $deadline = (Get-Date).AddMinutes(3)
    while ((Get-Date) -lt $deadline) {
        Start-Sleep -Seconds 4
        try {
            docker info *> $null
            if ($LASTEXITCODE -eq 0) {
                $engineReady = $true
                break
            }
        } catch {
            # Sigue esperando
        }
    }
    if (-not $engineReady) {
        throw 'Docker Engine no respondió a tiempo. Si es la primera vez que abres Docker Desktop, acepta sus términos o reinicia Windows si WSL 2 lo solicita, y vuelve a abrir iniciar-windows.bat.'
    }
}

# 3. Seleccionar modo: local (PostgreSQL 18 en Docker, sin dependencias) u opcional -Neon
$composeArgs = @('-f', (Join-Path $repoRoot 'compose.yaml'))
if ($Neon) {
    $keyFile = Join-Path $repoRoot 'claves_neon.txt'
    $backendEnv = Join-Path $repoRoot 'Backend/.env'
    if (Test-Path -LiteralPath $keyFile) {
        & (Join-Path $repoRoot 'scripts/New-NeonEnv.ps1')
        if ($LASTEXITCODE -ne 0) { throw 'No se pudo generar Backend/.env desde claves_neon.txt.' }
    } elseif (-not (Test-Path -LiteralPath $backendEnv)) {
        throw 'Modo -Neon requiere claves_neon.txt en la raíz o Backend/.env.'
    }
    $composeArgs = @('--env-file', $backendEnv, '-f', (Join-Path $repoRoot 'compose.yaml'), '-f', (Join-Path $repoRoot 'compose.neon.yaml'))
    Write-Host 'Modo seleccionado: bases de datos en Neon (cloud).'
} else {
    Write-Host 'Modo seleccionado: stack completo 100% local en Docker (PostgreSQL 18 + 6 microservicios + frontend).'
}

Push-Location $repoRoot
try {
    Write-Host 'Validando configuración de Docker Compose…'
    docker compose @composeArgs config --quiet
    if ($LASTEXITCODE -ne 0) { throw 'La configuración de Docker Compose no es válida.' }

    Write-Host 'Construyendo imágenes de Pixecodex (la primera vez descarga dependencias y puede tardar varios minutos)…'
    docker compose --parallel 1 @composeArgs build
    if ($LASTEXITCODE -ne 0) { throw 'Falló la construcción de las imágenes.' }

    $backendServices = @(
        'catalogo-service', 'compras-service', 'inventarios-service',
        'ventas-service', 'identidad-service', 'reportes-service'
    )
    Write-Host 'Iniciando base de datos y los seis microservicios…'
    docker compose @composeArgs up -d @backendServices
    if ($LASTEXITCODE -ne 0) { throw 'No se pudieron iniciar los microservicios.' }

    $probes = @(
        @{ Name = 'Catálogo'; Url = 'http://localhost:8081/api/productos?limite=1'; Minimum = 1 },
        @{ Name = 'Compras'; Url = 'http://localhost:8082/api/ordenes-compra?limite=1'; Minimum = 0 },
        @{ Name = 'Inventarios'; Url = 'http://localhost:8083/api/inventarios?limite=1'; Minimum = 1 },
        @{ Name = 'Ventas'; Url = 'http://localhost:8084/api/pedidos?limite=1'; Minimum = 1 },
        @{ Name = 'Identidad'; Url = 'http://localhost:8085/api/empleados'; Minimum = 1 },
        @{ Name = 'Reportes (FDW + 12 vistas)'; Url = 'http://localhost:8086/api/reportes/vistas'; Minimum = 12 }
    )

    foreach ($probe in $probes) {
        $ready = $false
        $deadline = (Get-Date).AddMinutes(4)
        $lastError = ''
        while ((Get-Date) -lt $deadline) {
            try {
                $data = Invoke-RestMethod -Uri $probe.Url -TimeoutSec 8
                if (@($data).Count -ge $probe.Minimum) {
                    $ready = $true
                    break
                }
                $lastError = "respuesta con menos de $($probe.Minimum) registros"
            } catch {
                $lastError = $_.Exception.Message
            }
            Start-Sleep -Seconds 3
        }
        if (-not $ready) {
            throw "$($probe.Name) no respondió a tiempo. Detalle: $lastError"
        }
        Write-Host "OK: $($probe.Name) listo."
    }

    Write-Host 'Iniciando el frontend Pixecodex…'
    docker compose @composeArgs up -d frontend
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo iniciar el frontend.' }

    Write-Host ''
    Write-Host '=================================================================='
    Write-Host 'Pixecodex está funcionando: http://localhost:5173'
    Write-Host 'Usuario demo: user1  |  Contraseña: pwd1'
    Write-Host 'Para detener todo: doble clic en detener-windows.bat'
    Write-Host '=================================================================='
    docker compose @composeArgs ps

    if (-not $NoBrowser) {
        Start-Process 'http://localhost:5173'
    }
} finally {
    Pop-Location
}
