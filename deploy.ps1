$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot

function Get-DeploymentSetting([string]$Name) {
    $value = node --env-file-if-exists=.env -e "process.stdout.write(process.env[process.argv[1]] || '')" $Name
    if ($LASTEXITCODE -ne 0) { throw 'Could not read deployment settings' }
    return [string]$value
}

$remoteUser = Get-DeploymentSetting DEPLOY_USER
$remoteHost = Get-DeploymentSetting DEPLOY_HOST
$remoteDir = Get-DeploymentSetting DEPLOY_DIR

Write-Host 'Building the standalone release...'
npm.cmd exec --offline -- prisma generate
if ($LASTEXITCODE -ne 0) { throw 'Prisma generate failed' }
npm.cmd run build
if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath '.next/release/server.js')) { throw 'Build failed' }
Write-Host 'Runtime credentials and MEDIA_ROOT must be configured on the server.'

if ((Read-Host 'Apply Prisma migrations to a remote database? (y/N)') -match '^y$') {
    $original = $env:DATABASE_URL
    $password = Read-Host -AsSecureString 'Remote DATABASE_URL (blank to use the configured URL)'
    try {
        if ($password.Length) {
            $env:DATABASE_URL = [System.Management.Automation.PSCredential]::new('db', $password).GetNetworkCredential().Password
        }
        npm.cmd exec --offline -- prisma migrate deploy
        if ($LASTEXITCODE -ne 0) { throw 'Migration failed' }
    } finally {
        $env:DATABASE_URL = $original
        $password.Dispose()
    }
}

if ((Read-Host 'Upload the release to the remote server? (y/N)') -notmatch '^y$') { return }
if (!$remoteUser) { $remoteUser = Read-Host 'Remote user (optional)' }
if (!$remoteHost) { $remoteHost = Read-Host 'Remote host' }
if (!$remoteDir)  { $remoteDir = Read-Host 'Absolute deployment directory' }
if ($remoteHost -notmatch '\A[a-zA-Z0-9][a-zA-Z0-9_.-]*\z' -or
    $remoteUser -notmatch '\A([a-zA-Z_][a-zA-Z0-9_-]*)?\z' -or
    $remoteDir -notmatch '\A(/[a-zA-Z0-9_][a-zA-Z0-9_.-]*)+/?\z') {
    throw 'Invalid deployment target'
}
$target = if ($remoteUser) { "$remoteUser@$remoteHost" } else { $remoteHost }
ssh $target "mkdir -p -- '$remoteDir'"
if ($LASTEXITCODE -ne 0) { throw 'Cannot create remote directory' }
$destination = $target + ':' + $remoteDir + '/'
scp -r .next/release/. $destination
if ($LASTEXITCODE -ne 0) { throw 'Upload failed' }

if ((Read-Host 'Restart the remote PM2 application? (y/N)') -match '^y$') {
    ssh $target "cd -- '$remoteDir' && pm2 startOrReload ecosystem.config.js --update-env"
    if ($LASTEXITCODE -ne 0) { throw 'Restart failed' }
}
if ((Read-Host 'Upload the Nginx configuration for review? (y/N)') -match '^y$') {
    scp nginx.conf $destination
    if ($LASTEXITCODE -ne 0) { throw 'Nginx configuration upload failed' }
    Write-Host 'Check hostname, TLS certificates and nginx -t before enabling this configuration.'
}
