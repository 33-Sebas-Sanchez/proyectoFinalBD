$ErrorActionPreference = 'Stop'
$repoRoot = $PSScriptRoot
$backendEnv = Join-Path $repoRoot 'Backend/.env'
$keyFile = Join-Path $repoRoot 'claves_neon.txt'
$compose = Join-Path $repoRoot 'compose.yaml'

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    throw 'Docker no está instalado. Instala e inicia Docker Desktop y vuelve a ejecutar este archivo.'
}

try {
    docker info *> $null
    if ($LASTEXITCODE -ne 0) { throw 'Docker Engine no responde.' }
} catch {
    throw 'Inicia Docker Desktop, espera a que indique que está listo y vuelve a ejecutar run-windows.ps1.'
}

if (Test-Path -LiteralPath $keyFile) {
    & (Join-Path $repoRoot 'scripts/New-NeonEnv.ps1')
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo generar Backend/.env desde las claves de Neon.' }
} elseif (-not (Test-Path -LiteralPath $backendEnv)) {
    throw 'Faltan las credenciales de Neon. Copia claves_neon.txt a la raíz del repo de forma segura.'
}

Push-Location $repoRoot
try {
    Write-Host 'Validando configuración de Docker Compose…'
    docker compose --env-file $backendEnv -f $compose config --quiet
    if ($LASTEXITCODE -ne 0) { throw 'La configuración de Docker Compose no es válida.' }

    Write-Host 'Construyendo Pixecodex y seis microservicios (primera vez: varios minutos)…'
    docker compose --parallel 1 --env-file $backendEnv -f $compose build
    if ($LASTEXITCODE -ne 0) { throw 'Falló la construcción de las imágenes.' }

    $backendServices = @(
        'catalogo-service', 'compras-service', 'inventarios-service',
        'ventas-service', 'identidad-service', 'reportes-service'
    )
    Write-Host 'Iniciando los servicios de datos en Docker…'
    docker compose --env-file $backendEnv -f $compose up -d $backendServices
    if ($LASTEXITCODE -ne 0) { throw 'No se pudieron iniciar los microservicios.' }

    $probes = @(
        @{ Name = 'Catálogo/Neon'; Url = 'http://localhost:8081/api/productos?limite=1'; Minimum = 1 },
        @{ Name = 'Compras/Neon'; Url = 'http://localhost:8082/api/ordenes-compra?limite=1'; Minimum = 0 },
        @{ Name = 'Inventario/Neon'; Url = 'http://localhost:8083/api/inventarios?limite=1'; Minimum = 1 },
        @{ Name = 'Ventas/Neon'; Url = 'http://localhost:8084/api/pedidos?limite=1'; Minimum = 1 },
        @{ Name = 'Identidad/Neon'; Url = 'http://localhost:8085/api/empleados'; Minimum = 1 },
        @{ Name = 'Reportes/FDW-Neon'; Url = 'http://localhost:8086/api/reportes/vistas'; Minimum = 12 }
    )

    foreach ($probe in $probes) {
        $ready = $false
        $deadline = (Get-Date).AddMinutes(3)
        $lastError = ''
        while ((Get-Date) -lt $deadline) {
            try {
                $data = Invoke-RestMethod -Uri $probe.Url -TimeoutSec 8
                if (@($data).Count -ge $probe.Minimum) {
                    $ready = $true
                    break
                }
                $lastError = "respuesta vacía o con menos de $($probe.Minimum) registros"
            } catch {
                $lastError = $_.Exception.Message
            }
            Start-Sleep -Seconds 3
        }
        if (-not $ready) {
            throw "$($probe.Name) no confirmó conexión a Neon/FDW. Detalle: $lastError. Revisa Docker Desktop y las credenciales."
        }
        Write-Host "OK: $($probe.Name) responde con datos cloud."
    }

    Write-Host 'Iniciando el frontend Pixecodex…'
    docker compose --env-file $backendEnv -f $compose up -d frontend
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo iniciar el frontend.' }

    Write-Host ''
    Write-Host 'Pixecodex está listo: http://localhost:5173'
    Write-Host 'Todos los contenedores usan Neon; no se inició PostgreSQL local.'
    docker compose --env-file $backendEnv -f $compose ps
} finally {
    Pop-Location
}
