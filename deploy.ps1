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

# 1. Local Build
Write-Host "`n[1/4] Building Next.js app locally..." -ForegroundColor Cyan
npx prisma generate
if ($LASTEXITCODE -ne 0) { throw "Prisma generate failed" }

pnpm run build
if ($LASTEXITCODE -ne 0) { throw "Build failed" }

# 2. Prepare deployment package
Write-Host "`n[2/4] Preparing deployment package..." -ForegroundColor Cyan
if (Test-Path "dist") {
    Write-Host "Removing existing dist directory..." -ForegroundColor Yellow
    Remove-Item -Recurse -Force "dist"
}
Write-Host "Creating dist directory..." -ForegroundColor Yellow
New-Item -ItemType Directory -Path "dist" -Force | Out-Null
if (-not (Test-Path "dist")) {
    throw "Failed to create dist directory"
}

# Copy standalone build
Write-Host "Copying standalone build..." -ForegroundColor Yellow
Copy-Item ".next/standalone" "dist" -Recurse -Force
# Move everything from dist/standalone to dist root
Get-ChildItem "dist/standalone" | Move-Item -Destination "dist" -Force
Remove-Item "dist/standalone" -Recurse -Force

# Copy Prisma Linux engines
Write-Host "Copying Prisma Linux engines..." -ForegroundColor Yellow
if (-not (Test-Path "dist/node_modules/.prisma")) {
    New-Item -ItemType Directory -Path "dist/node_modules/.prisma/client" -Force | Out-Null
}
$prismaDir = Get-ChildItem -Recurse -Directory -Path "node_modules" -Filter "client" |
    Where-Object { $_.FullName -like "*\.prisma\client" } |
    Select-Object -First 1
if ($prismaDir) {
    Copy-Item "$($prismaDir.FullName)/libquery_engine-debian-openssl-*.so.node" "dist/node_modules/.prisma/client/" -ErrorAction SilentlyContinue
    Copy-Item "$($prismaDir.FullName)/schema.prisma" "dist/node_modules/.prisma/client/" -ErrorAction SilentlyContinue
} else {
    Write-Host "Warning: Could not find .prisma/client directory" -ForegroundColor Red
}

# Copy public assets & static files
Copy-Item -Recurse "public" "dist/public" -Force
if (-not (Test-Path "dist/.next")) {
    New-Item -ItemType Directory -Path "dist/.next" -Force | Out-Null
}
Copy-Item -Recurse ".next/static" "dist/.next/static" -Force

# Copy ecosystem.config.js
Copy-Item "ecosystem.config.js" "dist/"

# Copy .env
if (Test-Path ".env") {
    Copy-Item ".env" "dist/.env"
    Write-Host "Copied .env to dist/" -ForegroundColor Green
} else {
    Write-Host "Warning: .env file not found." -ForegroundColor Red
}

Write-Host "`nBuild preparation complete! Files are in 'dist/' directory.`n" -ForegroundColor Green

# 3. Database Migration (Optional)
$hintMsg = ""
if ($env:DATABASE_URL -match "localhost|127\.0\.0\.1") {
    $hintMsg = " (Detected localhost/tunnel in .env)"
}
$pushDb = Read-Host "Do you want to push database schema to REMOTE PostgreSQL? (y/N)$hintMsg"
if ($pushDb -match "^[Yy]$") {
    Write-Host "`nWARNING: This will apply migrations to the remote database." -ForegroundColor Red
    $defaultDbUrl = $env:DATABASE_URL
    $inputDbUrl = Read-Host "Enter Remote DATABASE_URL [Default: $defaultDbUrl]"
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
$uploadFiles = Read-Host "`nDo you want to upload 'dist' to REMOTE Server? (Y/n)"
if ($uploadFiles -notmatch "^[Nn]$") {

    if (-not $REMOTE_USER) { $REMOTE_USER = Read-Host "Enter Remote User (e.g., root)" }
    if (-not $REMOTE_HOST) { $REMOTE_HOST = Read-Host "Enter Remote Host (IP, Domain, or SSH Alias)" }
    if (-not $REMOTE_DIR)  { $REMOTE_DIR  = Read-Host "Enter Remote Target Directory (e.g., /var/www/honest-website)" }

    if ($REMOTE_HOST -and $REMOTE_DIR) {
        $SSH_TARGET = if ($REMOTE_USER) { "$REMOTE_USER@$REMOTE_HOST" } else { $REMOTE_HOST }

        Write-Host "`nUploading files via scp to $SSH_TARGET..." -ForegroundColor Cyan
        ssh $SSH_TARGET "mkdir -p $REMOTE_DIR"

        # Use scp to upload (Windows has built-in scp)
        scp -r dist/* "${SSH_TARGET}:${REMOTE_DIR}/"
        scp -r dist/.next "${SSH_TARGET}:${REMOTE_DIR}/"
        scp dist/.env "${SSH_TARGET}:${REMOTE_DIR}/.env"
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
