param(
    [Parameter(Mandatory = $true)]
    [ValidateSet('iniciar', 'detener')]
    [string]$Accion
)

$ErrorActionPreference = 'Stop'
$proyecto = Split-Path -Parent $PSScriptRoot
$directorio = Join-Path $proyecto '.run'
$estado = Join-Path $directorio 'servidor.json'

function Get-ServidorLocal {
    if (!(Test-Path -LiteralPath $estado)) { return }
    $registro = Get-Content -LiteralPath $estado -Raw | ConvertFrom-Json
    $proceso = Get-Process -Id $registro.id -ErrorAction SilentlyContinue
    if ($proceso -and $proceso.ProcessName -eq 'node' -and
        $proceso.StartTime.ToUniversalTime().Ticks.ToString() -eq $registro.inicio) {
        return $proceso
    }
    Remove-Item -LiteralPath $estado
}

try {
    $servidor = Get-ServidorLocal
    if ($Accion -eq 'detener') {
        if (!$servidor) {
            Write-Host 'El servidor local ya estaba detenido.'
            exit 0
        }
        Stop-Process -InputObject $servidor
        if (!$servidor.WaitForExit(5000)) { throw 'El servidor sigue en ejecucion.' }
        Remove-Item -LiteralPath $estado
        Write-Host 'Servidor local detenido.'
        exit 0
    }

    if ($servidor) {
        $registro = Get-Content -LiteralPath $estado -Raw | ConvertFrom-Json
        Write-Host "El servidor ya esta en ejecucion en http://127.0.0.1:$($registro.puerto)/"
        exit 0
    }

    $puerto = 4173
    if ($env:PORT -and (!( [int]::TryParse($env:PORT, [ref]$puerto)) -or $puerto -lt 1 -or $puerto -gt 65535)) {
        throw 'PORT debe ser un numero entre 1 y 65535.'
    }
    $node = Get-Command node.exe -CommandType Application
    New-Item -ItemType Directory -Path $directorio -Force | Out-Null
    $salida = Join-Path $directorio 'servidor.log'
    $errores = Join-Path $directorio 'servidor-error.log'
    $servidor = Start-Process -FilePath $node.Source -ArgumentList 'server.mjs' -WorkingDirectory $proyecto `
        -WindowStyle Hidden -RedirectStandardOutput $salida -RedirectStandardError $errores -PassThru

    try {
        @{
            id = $servidor.Id
            inicio = $servidor.StartTime.ToUniversalTime().Ticks.ToString()
            puerto = $puerto
        } | ConvertTo-Json | Set-Content -LiteralPath $estado -Encoding ASCII

        for ($intento = 0; $intento -lt 50; $intento++) {
            if ($servidor.HasExited) { break }
            if (Select-String -LiteralPath $salida -SimpleMatch 'Fortuna.Bet disponible' -Quiet) {
                Write-Host "Servidor en ejecucion en http://127.0.0.1:$puerto/"
                exit 0
            }
            Start-Sleep -Milliseconds 100
        }
        throw "El servidor no pudo arrancar. Revisa $errores"
    } catch {
        if (!$servidor.HasExited) { Stop-Process -InputObject $servidor }
        if (Test-Path -LiteralPath $estado) { Remove-Item -LiteralPath $estado }
        throw
    }
} catch {
    [Console]::Error.WriteLine($_.Exception.Message)
    exit 1
}
