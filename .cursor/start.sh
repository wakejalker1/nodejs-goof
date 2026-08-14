#!/usr/bin/env bash
# Per-boot service reconciliation for nodejs-goof: bring up the Docker daemon
# and the MongoDB + MySQL containers the app depends on, then wait until they
# are ready. Safe to run repeatedly.
set -euo pipefail

# 1. Docker daemon (vfs storage driver configured in install.sh).
if ! sudo docker info >/dev/null 2>&1; then
  sudo nohup dockerd >/tmp/dockerd.log 2>&1 &
  for _ in $(seq 1 60); do
    sudo docker info >/dev/null 2>&1 && break
    sleep 1
  done
fi

ensure_container() {
  local name="$1"; shift
  if sudo docker ps --format '{{.Names}}' | grep -qx "$name"; then
    return 0
  fi
  if sudo docker ps -a --format '{{.Names}}' | grep -qx "$name"; then
    sudo docker start "$name" >/dev/null
  else
    sudo docker run -d --name "$name" "$@" >/dev/null
  fi
}

# 2. MongoDB (pinned v3: the app's mongoose@4/mongodb@2 driver needs it).
ensure_container goof-mongo -p 27017:27017 mongo:3

# 3. MySQL (pinned v5) used by the typeorm demo seeding.
ensure_container goof-mysql \
  -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=acme -p 3306:3306 mysql:5

# 4. Wait for MongoDB (required by the app before it can start serving).
for _ in $(seq 1 60); do
  sudo docker exec goof-mongo mongo --quiet --eval 'db.runCommand({ping:1})' \
    >/dev/null 2>&1 && break
  sleep 2
done

# 5. Best-effort wait for MySQL (typeorm seeding tolerates it being late).
for _ in $(seq 1 60); do
  sudo docker exec goof-mysql mysqladmin -uroot -proot ping >/dev/null 2>&1 && break
  sleep 2
done

echo "start.sh complete: mongo + mysql ready"
