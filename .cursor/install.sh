#!/usr/bin/env bash
# Idempotent repository bootstrap for the nodejs-goof Cloud Agent environment.
# Installs Docker (used to run the pinned mongo:3 / mysql:5 images the old
# mongoose/typeorm drivers require), installs Node dependencies, and pre-pulls
# the database images so they are baked into the environment snapshot.
set -euo pipefail

cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# 1. Docker engine (only if missing) for the pinned database images.
if ! command -v dockerd >/dev/null 2>&1; then
  sudo apt-get update -qq
  sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq docker.io >/dev/null
fi

# 2. Configure Docker for the nested Cloud Agent VM: the overlayfs snapshotter
#    cannot extract image layers here, so use the vfs storage driver.
sudo mkdir -p /etc/docker
echo '{"storage-driver":"vfs","features":{"containerd-snapshotter":false}}' \
  | sudo tee /etc/docker/daemon.json >/dev/null

# 3. Node dependencies.
npm install

# 4. Pre-pull the pinned database images so a fresh boot does not download them.
if ! sudo docker info >/dev/null 2>&1; then
  sudo nohup dockerd >/tmp/dockerd-install.log 2>&1 &
  for _ in $(seq 1 60); do
    sudo docker info >/dev/null 2>&1 && break
    sleep 1
  done
fi
sudo docker pull mongo:3
sudo docker pull mysql:5

echo "install.sh complete"
