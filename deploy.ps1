# ==========================================
# Honest Website Deployment Script (Windows)
# ==========================================
$ErrorActionPreference = "Stop"

# 0. Load Environment Variables from .env
if (Test-Path ".env") {
    Get-Content ".env" | ForEach-Object {
        if ($_ -match '^\s*([^#][^=]+?)\s*=\s*"?(.*?)"?\s*$') {
            [System.Environment]::SetEnvironmentVariable($Matches[1], $Matches[2], "Process")
        }
    }
}

$REMOTE_USER = if ($env:DEPLOY_USER) { $env:DEPLOY_USER } else { "" }
$REMOTE_HOST = if ($env:DEPLOY_HOST) { $env:DEPLOY_HOST } else { "" }
$REMOTE_DIR  = if ($env:DEPLOY_DIR)  { $env:DEPLOY_DIR }  else { "" }

# 1-2. Prepare the same checked package on all platforms.
npm run build:dist
if ($LASTEXITCODE -ne 0) { throw "Build failed" }
Write-Host "Configure production secrets on the server. Local environment files stay on this computer."

# 3. Database Migration (Optional)
$hintMsg = ""
if ($env:DATABASE_URL -match "localhost|127\.0\.0\.1") {
    $hintMsg = " (Detected localhost/tunnel in .env)"
}
$pushDb = Read-Host "Do you want to push database schema to REMOTE PostgreSQL? (y/N)$hintMsg"
if ($pushDb -match "^[Yy]$") {
    Write-Host "`nWARNING: This will apply migrations to the remote database." -ForegroundColor Red
    $defaultDbUrl = $env:DATABASE_URL
    $inputDbUrl = Read-Host "Remote DATABASE_URL (leave blank for configured value)" -AsSecureString
    $inputDbUrl = [System.Net.NetworkCredential]::new("", $inputDbUrl).Password
    $remoteDbUrl = if ($inputDbUrl) { $inputDbUrl } else { $defaultDbUrl }

    if ($remoteDbUrl) {
        Write-Host "Migrating remote database..." -ForegroundColor Cyan
        $env:DATABASE_URL = $remoteDbUrl
        npx prisma migrate deploy
        if ($LASTEXITCODE -ne 0) { throw "Database migration failed" }
        Write-Host "Database migration complete." -ForegroundColor Green
    } else {
        Write-Host "Skipped: No DATABASE_URL provided." -ForegroundColor Yellow
    }
}

# 4. Upload to Remote Server
$uploadFiles = Read-Host "`nDo you want to upload 'build/release' to REMOTE Server? (Y/n)"
if ($uploadFiles -notmatch "^[Nn]$") {

    if (-not $REMOTE_USER) { $REMOTE_USER = Read-Host "Enter Remote User (e.g., root)" }
    if (-not $REMOTE_HOST) { $REMOTE_HOST = Read-Host "Enter Remote Host (IP, Domain, or SSH Alias)" }
    if (-not $REMOTE_DIR)  { $REMOTE_DIR  = Read-Host "Enter Remote Target Directory (e.g., /var/www/honest-website)" }

    if ($REMOTE_HOST -notmatch '^[a-z0-9][a-z0-9.-]*$' -or $REMOTE_DIR -notmatch '^/[a-z0-9_./-]+$' -or $REMOTE_DIR.Contains('..') -or $REMOTE_USER -notmatch '^[a-z0-9_]*$') {
        throw "Invalid deployment target"
    }
    if ($REMOTE_HOST -and $REMOTE_DIR) {
        $SSH_TARGET = if ($REMOTE_USER) { "$REMOTE_USER@$REMOTE_HOST" } else { $REMOTE_HOST }

        Write-Host "`nUploading files via scp to $SSH_TARGET..." -ForegroundColor Cyan
        ssh $SSH_TARGET "mkdir -p $REMOTE_DIR"

        # Use scp to upload (Windows has built-in scp)
        scp -r build/release/* "${SSH_TARGET}:${REMOTE_DIR}/"
        scp -r build/release/.next "${SSH_TARGET}:${REMOTE_DIR}/"
        Write-Host "Upload complete." -ForegroundColor Green

        # 5. Restart PM2
        $restartPm2 = Read-Host "`nDo you want to restart PM2 on remote server? (Y/n)"
        if ($restartPm2 -notmatch "^[Nn]$") {
            Write-Host "Restarting PM2..." -ForegroundColor Cyan
            ssh $SSH_TARGET "cd $REMOTE_DIR && pm2 delete honest-website 2>/dev/null; pm2 start ecosystem.config.js"
            Write-Host "Remote server restarted." -ForegroundColor Green
        }

        # 6. Nginx Configuration (Optional)
        $uploadNginx = Read-Host "`nDo you want to upload 'nginx.conf' to REMOTE Server? (y/N)"
        if ($uploadNginx -match "^[Yy]$") {
            scp nginx.conf "${SSH_TARGET}:${REMOTE_DIR}/nginx.conf"
            Write-Host "`nnginx.conf uploaded to $REMOTE_DIR/nginx.conf" -ForegroundColor Green
            Write-Host "To apply Nginx configuration, run on your server:"
            Write-Host "   sudo cp $REMOTE_DIR/nginx.conf /etc/nginx/sites-available/honest-website"
            Write-Host "   sudo ln -sf /etc/nginx/sites-available/honest-website /etc/nginx/sites-enabled/"
            Write-Host "   sudo nginx -t"
            Write-Host "   sudo systemctl reload nginx"
        }
    } else {
        Write-Host "Skipped: Missing remote details." -ForegroundColor Yellow
    }
}

Write-Host "`nDeployment Process Finished!`n" -ForegroundColor Green
