#!/bin/bash
set -e

# ==========================================
# Honest Website Deployment Script
# ==========================================

# 0. Load Environment Variables
if [ -f .env ]; then
  export $(grep -v '^#' .env | xargs)
fi

# Defaults from env or manual input
REMOTE_USER=${DEPLOY_USER:-""}
REMOTE_HOST=${DEPLOY_HOST:-""}
REMOTE_DIR=${DEPLOY_DIR:-""}

# Package through the same checked standalone path as npm run build.
npm run build:dist
echo "Runtime secrets and local data are not included. Set the production environment on the server."

# 2. Remote Database Migration (Optional)
# Check if DATABASE_URL is pointing to a localhost tunnel (common for SSH tunnels)
if [[ "$DATABASE_URL" == *"localhost"* ]] || [[ "$DATABASE_URL" == *"127.0.0.1"* ]]; then
  HINT_MSG="(Detected localhost/tunnel in .env)"
else
  HINT_MSG=""
fi

read -p "🗄️  Do you want to push database schema to REMOTE PostgreSQL? (y/N) $HINT_MSG " push_db
if [[ "$push_db" =~ ^[Yy]$ ]]; then
  echo ""
  echo "⚠️  WARNING: This will apply migrations to the remote database."
  
  # Use current DATABASE_URL as default if available
  DEFAULT_DB_URL=${DATABASE_URL:-""}
  read -rsp "Remote DATABASE_URL (leave blank to use configured value): " input_db_url
  echo
  remote_db_url=${input_db_url:-$DEFAULT_DB_URL}
  
  if [ -n "$remote_db_url" ]; then
    echo "🚀 Migrating remote database..."
    DATABASE_URL="$remote_db_url" npx prisma migrate deploy
    echo "✅ Database migration complete."
  else
    echo "❌ Skipped: No DATABASE_URL provided."
  fi
fi

echo ""

# 3. Upload to Remote Server
read -p "☁️  Do you want to upload 'build/release' to REMOTE Server? (Y/n) " upload_files
# Default to Yes if not explicitly 'n'
if [[ ! "$upload_files" =~ ^[Nn]$ ]]; then
  echo ""
  
  if [ -z "$REMOTE_USER" ]; then
    read -p "Enter Remote User (e.g., root): " REMOTE_USER
  fi
  
  if [ -z "$REMOTE_HOST" ]; then
    read -p "Enter Remote Host (IP, Domain, or SSH Alias): " REMOTE_HOST
  fi
  
  if [ -z "$REMOTE_DIR" ]; then
    read -p "Enter Remote Target Directory (e.g., /var/www/honest-website): " REMOTE_DIR
  fi
  
  if [[ ! "$REMOTE_HOST" =~ ^[A-Za-z0-9][A-Za-z0-9.-]*$ || ! "$REMOTE_DIR" =~ ^/[A-Za-z0-9_./-]+$ || "$REMOTE_DIR" == *..* || ! "$REMOTE_USER" =~ ^[A-Za-z0-9_]*$ ]]; then
    echo "Invalid deployment target" >&2
    exit 1
  fi
  if [ -n "$REMOTE_HOST" ] && [ -n "$REMOTE_DIR" ]; then
    # Construct SSH target string (handle alias vs user@host)
    if [ -n "$REMOTE_USER" ]; then
      SSH_TARGET="$REMOTE_USER@$REMOTE_HOST"
    else
      SSH_TARGET="$REMOTE_HOST"
    fi

    echo "🚀 Uploading files via scp/rsync to $SSH_TARGET..."
    # Ensure remote dir exists
    ssh "$SSH_TARGET" "mkdir -p $REMOTE_DIR"
    
    # Upload contents of dist to remote dir
    if command -v rsync >/dev/null 2>&1; then
      rsync -avz --progress build/release/ "$SSH_TARGET:$REMOTE_DIR/"
    else
      # SCP fallback: explicitly copy normal files AND .next folder
      scp -r build/release/* "$SSH_TARGET:$REMOTE_DIR/"
      scp -r build/release/.next "$SSH_TARGET:$REMOTE_DIR/"
    fi
    
    echo "✅ Upload complete."
    
    # 4. Restart Remote PM2
    read -p "🔄 Do you want to restart PM2 on remote server? (Y/n) " restart_pm2
    if [[ ! "$restart_pm2" =~ ^[Nn]$ ]]; then
      echo "🚀 Restarting PM2..."
      # Use absolute path for PM2 command or ensure environment is correct
      # cd first to ensure CWD exists
      ssh "$SSH_TARGET" "cd ~ && cd $REMOTE_DIR && pm2 reload ecosystem.config.js || pm2 start ecosystem.config.js"
      echo "✅ Remote server restarted."
    fi

    # 5. Nginx Configuration (Optional)
    read -p "🌐 Do you want to upload 'nginx.conf' to REMOTE Server? (y/N) " upload_nginx
    if [[ "$upload_nginx" =~ ^[Yy]$ ]]; then
      echo "🚀 Uploading nginx.conf..."
      if command -v rsync >/dev/null 2>&1; then
        rsync -avz nginx.conf "$SSH_TARGET:$REMOTE_DIR/nginx.conf"
      else
        scp nginx.conf "$SSH_TARGET:$REMOTE_DIR/nginx.conf"
      fi
      
      echo ""
      echo "✅ nginx.conf uploaded to $REMOTE_DIR/nginx.conf"
      echo "👉 To apply Nginx configuration, run the following commands on your server:"
      echo "   sudo cp $REMOTE_DIR/nginx.conf /etc/nginx/sites-available/honest-website"
      echo "   sudo ln -s /etc/nginx/sites-available/honest-website /etc/nginx/sites-enabled/"
      echo "   sudo nginx -t"
      echo "   sudo systemctl reload nginx"
      echo ""
    fi
    
  else
    echo "❌ Skipped: Missing remote details."
  fi
fi

echo ""
echo "🎉 Deployment Process Finished!"
