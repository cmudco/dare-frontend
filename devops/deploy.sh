#!/bin/bash

# Exit immediately if a command fails
set -e

echo "Using Node.js 22 for the frontend/docs build..."
NODE_VERSION="22.16.0"
NODE_DIR="$HOME/.local/node-v${NODE_VERSION}-linux-x64"
if [ ! -x "$NODE_DIR/bin/node" ]; then
  mkdir -p "$HOME/.local"
  curl -fsSL "https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-x64.tar.xz" -o /tmp/node-v${NODE_VERSION}-linux-x64.tar.xz
  tar -xJf /tmp/node-v${NODE_VERSION}-linux-x64.tar.xz -C "$HOME/.local"
fi
export PATH="$NODE_DIR/bin:$PATH"
node -v
npm -v

echo "Navigating to frontend directory..."
cd ~/dare-frontend

# An untracked lockfile left by older npm-install deploys would block the pull
for f in package-lock.json docs-site/package-lock.json; do
  git ls-files --error-unmatch "$f" >/dev/null 2>&1 || rm -f "$f"
done

echo "Pulling latest changes..."
git pull origin main

echo "Installing dependencies..."
npm ci --no-audit --no-fund

echo "Building the project..."
npm run build

# Open tabs still request the previous build's hashed files, so builds overlap
# for two weeks. Assets go first: index.html must never point at a missing file.
echo "Publishing the build next to the previous ones..."
sudo mkdir -p /var/www/dare-frontend/assets
sudo cp -R ~/dare-frontend/dist/assets/. /var/www/dare-frontend/assets/
sudo cp -R ~/dare-frontend/dist/. /var/www/dare-frontend/

echo "Removing files no build has shipped for two weeks..."
sudo find /var/www/dare-frontend -not -path '*/.*' -type f -mtime +14 -delete

echo "Setting correct ownership and permissions..."
sudo chown -R www-data:www-data /var/www/dare-frontend
sudo chmod -R 755 /var/www/dare-frontend

echo "Restarting Nginx..."
sudo systemctl restart nginx

echo "Frontend deployment successful!"
