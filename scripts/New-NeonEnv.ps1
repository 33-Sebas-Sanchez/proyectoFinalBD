$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
$keyFile = Join-Path $repoRoot 'claves_neon.txt'
$backendEnv = Join-Path $repoRoot 'Backend/.env'

if (-not (Test-Path -LiteralPath $keyFile)) {
    throw "No encuentro claves_neon.txt en la raíz del repo. Pide el archivo por un canal seguro; no lo subas a GitHub."
}

$labels = @{
    'catalogo y terceros' = 'CATALOGO'
    'compras y abastecimiento' = 'COMPRAS'
    'inventarios y transferencias' = 'INVENTARIOS'
    'compras y ventas' = 'VENTAS'
    'ventas y pagos' = 'VENTAS'
    'identidad y accesos' = 'IDENTIDAD'
    'reportes' = 'REPORTES'
}
$urls = @{}
$currentSection = ''

foreach ($rawLine in Get-Content -LiteralPath $keyFile) {
    $line = $rawLine.Trim().TrimStart([char]0xFEFF)
    if (-not $line -or $line.StartsWith('#')) { continue }

    if ($line -match '^DATABASE_URL="([^"]+)"$') {
        if ($labels.ContainsKey($currentSection)) {
            $urls[$labels[$currentSection]] = $Matches[1]
        }
        continue
    }

    # DATABASE_URL_POOLED no se usa para estos servicios.
    if ($line.StartsWith('DATABASE_URL')) { continue }
    $currentSection = $line.ToLowerInvariant()
}

$required = @('CATALOGO', 'COMPRAS', 'INVENTARIOS', 'VENTAS', 'IDENTIDAD', 'REPORTES')
$envLines = @(
    '# Generado localmente desde claves_neon.txt por scripts/New-NeonEnv.ps1.'
    '# No compartir ni subir Backend/.env a GitHub.'
    ''
)

foreach ($name in $required) {
    if (-not $urls.ContainsKey($name)) {
        throw "Falta la URL directa de Neon para $name en claves_neon.txt."
    }

    $uri = [System.Uri]::new($urls[$name])
    $userInfo = $uri.UserInfo
    $separator = $userInfo.IndexOf(':')
    if ($separator -lt 1) {
        throw "La URL de $name no contiene usuario y contraseña."
    }

    $dbUser = [System.Uri]::UnescapeDataString($userInfo.Substring(0, $separator))
    $dbPassword = [System.Uri]::UnescapeDataString($userInfo.Substring($separator + 1))
    $dbName = [System.Uri]::UnescapeDataString($uri.AbsolutePath.Trim('/'))
    $port = $uri.Port
    if ($port -lt 1) { $port = 5432 }

    # Reportes tiene una base cloud separada y su cuenta de aplicación de solo lectura.
    if ($name -eq 'REPORTES') {
        $dbName = 'reportes'
        $dbUser = 'usr_reportes_app'
        $dbPassword = 'Reportes#App_2026'
    }
    if (-not $dbName) { throw "La URL de $name no indica el nombre de la base." }
    if ($dbPassword.Contains("'")) {
        throw "La contraseña de $name contiene una comilla simple; configura ese valor manualmente en Backend/.env."
    }

    $jdbcUrl = "jdbc:postgresql://$($uri.Host):$port/${dbName}?sslmode=require"
    $envLines += "${name}_DB_URL=$jdbcUrl"
    $envLines += "${name}_DB_USER=$dbUser"
    $envLines += "${name}_DB_PASSWORD='$dbPassword'"
    $envLines += ''
}

$encoding = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::WriteAllLines($backendEnv, [string[]]$envLines, $encoding)
Write-Host 'Backend/.env generado desde Neon. Las credenciales no se muestran.'
