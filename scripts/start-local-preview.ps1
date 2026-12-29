# Manual helper for the existing isolated Windows preview. Never initialize, seed or migrate here.
$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
$preview = Join-Path $env:LOCALAPPDATA 'HONEST-Dagon\preview'
$data = Join-Path $preview 'pgdata'
$pgBin = Join-Path $env:ProgramFiles 'PostgreSQL\16\bin'
$pgCtl = Join-Path $pgBin 'pg_ctl.exe'
$envFile = Join-Path $project '.env.local'
$next = Join-Path $project 'node_modules\next\dist\bin\next'
$node = (Get-Command node.exe).Source

if (!(Test-Path -LiteralPath $envFile) -or !(Test-Path -LiteralPath $next) -or
    !(Test-Path -LiteralPath $pgCtl) -or !(Test-Path -LiteralPath (Join-Path $data 'PG_VERSION'))) {
    throw 'This helper requires the existing HONEST-Dagon preview, PostgreSQL 16 and project dependencies.'
}
$line = [IO.File]::ReadAllLines($envFile) | Where-Object { $_ -match '^DATABASE_URL=' }
if (@($line).Count -ne 1 -or $line -notmatch '@127\.0\.0\.1:55473/dagon_preview(?:\?|["'']?$)') {
    throw 'Expected the local preview database on 127.0.0.1 port 55473.'
}
if ($env:DATABASE_URL -and $env:DATABASE_URL -ne $line.Substring(13).Trim('"', "'")) {
    throw 'A different DATABASE_URL is already present in this shell. Use a new local terminal.'
}
$listener = Get-NetTCPConnection -State Listen -LocalPort 3000 -ErrorAction SilentlyContinue
if ($listener) {
    $owner = Get-CimInstance Win32_Process -Filter "ProcessId=$($listener[0].OwningProcess)"
    if ($listener[0].LocalAddress -ne '127.0.0.1' -or $owner.Name -ne 'node.exe' -or
        !$owner.CommandLine.Contains($project)) {
        throw 'Port 3000 is in use by another service.'
    }
}

& $pgCtl -D $data status *> $null
if ($LASTEXITCODE -ne 0) {
    $log = Join-Path $preview 'postgres.log'
    $arguments = @('-D', ('"' + $data + '"'), '-l', ('"' + $log + '"'), '-w', 'start')
    $process = Start-Process -FilePath $pgCtl -ArgumentList $arguments -WindowStyle Hidden -PassThru
    $process.WaitForExit()
    if ($process.ExitCode -ne 0) { throw 'Could not start the preview database. See postgres.log.' }
}
& (Join-Path $pgBin 'pg_isready.exe') -h 127.0.0.1 -p 55473 -d dagon_preview -U honest_local -q
if ($LASTEXITCODE) { throw 'The preview database did not become ready.' }
if ($listener) {
    Write-Output 'Preview is already running at http://127.0.0.1:3000/zh'
    return
}

Push-Location -LiteralPath $project
$previous = @{}
try {
    $options = @{
        NEXT_TELEMETRY_DISABLED = '1'
        NODE_OPTIONS = '--max-old-space-size=1152'
        RAYON_NUM_THREADS = '2'
        TOKIO_WORKER_THREADS = '2'
        UV_THREADPOOL_SIZE = '2'
    }
    foreach ($key in $options.Keys) {
        $previous[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
        [Environment]::SetEnvironmentVariable($key, $options[$key], 'Process')
    }
    & $node $next dev --turbopack --hostname 127.0.0.1 --port 3000
} finally {
    foreach ($key in $previous.Keys) {
        [Environment]::SetEnvironmentVariable($key, $previous[$key], 'Process')
    }
    Pop-Location
}
