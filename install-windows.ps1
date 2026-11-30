$ErrorActionPreference = 'Stop'

$dockerBin = Join-Path $env:ProgramFiles 'Docker\Docker\resources\bin'
$dockerDesktop = Join-Path $env:ProgramFiles 'Docker\Docker\Docker Desktop.exe'

if ((Test-Path -LiteralPath $dockerDesktop) -or (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host 'Docker Desktop ya está instalado.'
    if ((Test-Path -LiteralPath $dockerBin) -and ($env:Path -notlike "*$dockerBin*")) {
        $env:Path = "$dockerBin;$env:Path"
    }
    if ((Test-Path -LiteralPath $dockerDesktop) -and (-not (Get-Process -Name 'Docker Desktop' -ErrorAction SilentlyContinue))) {
        Start-Process -FilePath $dockerDesktop
    }
    exit 0
}

$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = [Security.Principal.WindowsPrincipal]::new($identity)
$adminRole = [Security.Principal.WindowsBuiltInRole]::Administrator
if (-not $principal.IsInRole($adminRole)) {
    Write-Host 'Se requieren permisos de administrador para instalar WSL 2 y Docker Desktop. Acepta el aviso UAC…'
    $arguments = "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`""
    $proc = Start-Process -FilePath 'powershell.exe' -Verb RunAs -ArgumentList $arguments -Wait -PassThru
    exit $proc.ExitCode
}

$needsReboot = $false

# 1. Asegurar WSL 2 habilitado en Windows
$wslCmd = Get-Command wsl.exe -ErrorAction SilentlyContinue
if ($wslCmd) {
    try {
        & $wslCmd.Source --status *> $null
        $wslOk = ($LASTEXITCODE -eq 0)
    } catch {
        $wslOk = $false
    }
    if (-not $wslOk) {
        Write-Host 'Habilitando plataforma WSL 2 requerida por Docker Desktop…'
        & $wslCmd.Source --install --no-distribution
        if ($LASTEXITCODE -eq 3010) {
            $needsReboot = $true
        } elseif ($LASTEXITCODE -ne 0) {
            Write-Host 'Habilitando características opcionales de WSL y VirtualMachinePlatform vía DISM…'
            & dism.exe /online /enable-feature /featurename:Microsoft-Windows-Subsystem-Linux /all /norestart | Out-Null
            & dism.exe /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart | Out-Null
            $needsReboot = $true
        }
    }
}

# 2. Instalar Docker Desktop (winget o descarga directa oficial)
$installed = $false
$winget = Get-Command winget -ErrorAction SilentlyContinue
if ($winget) {
    Write-Host 'Instalando Docker Desktop mediante winget…'
    & $winget.Source install --id Docker.DockerDesktop --exact --accept-source-agreements --accept-package-agreements
    if ($LASTEXITCODE -eq 0) {
        $installed = $true
    } elseif ($LASTEXITCODE -eq 3010) {
        $installed = $true
        $needsReboot = $true
    } else {
        Write-Warning 'winget no pudo completar la instalación; intentando descarga directa oficial…'
    }
}

if (-not $installed) {
    $arch = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { 'arm64' } else { 'amd64' }
    $installerUrl = "https://desktop.docker.com/win/main/$arch/Docker%20Desktop%20Installer.exe"
    $installerPath = Join-Path $env:TEMP 'DockerDesktopInstaller.exe'

    Write-Host "Descargando Docker Desktop ($arch) desde docker.com…"
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -Uri $installerUrl -OutFile $installerPath -UseBasicParsing

    Write-Host 'Ejecutando instalador de Docker Desktop (WSL 2 backend)…'
    $instProc = Start-Process -FilePath $installerPath -ArgumentList 'install', '--accept-license', '--backend=wsl-2' -Wait -PassThru
    Remove-Item -LiteralPath $installerPath -Force -ErrorAction SilentlyContinue

    if ($instProc.ExitCode -eq 3010) {
        $needsReboot = $true
    } elseif ($instProc.ExitCode -ne 0) {
        throw "El instalador de Docker Desktop terminó con código $($instProc.ExitCode)."
    }
}

if (Test-Path -LiteralPath $dockerBin) {
    $env:Path = "$dockerBin;$env:Path"
}

if ($needsReboot) {
    Write-Host ''
    Write-Host '========================================================================'
    Write-Host 'Se instaló WSL 2 / Docker Desktop y Windows requiere REINICIAR.'
    Write-Host '1. Reinicia el equipo.'
    Write-Host '2. Al volver a iniciar sesión, abre nuevamente iniciar-windows.bat.'
    Write-Host '========================================================================'
    exit 3010
}

if (Test-Path -LiteralPath $dockerDesktop) {
    Write-Host 'Iniciando Docker Desktop…'
    Start-Process -FilePath $dockerDesktop
}

Write-Host 'Docker Desktop quedó instalado.'
exit 0
