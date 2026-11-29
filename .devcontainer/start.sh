#!/usr/bin/env bash
# Runs every time the Codespace starts: launches the server in the background.
LOG=/tmp/canteenq.log
pkill -f "node src/index.js" 2>/dev/null || true
cd server && setsid nohup node src/index.js > "$LOG" 2>&1 < /dev/null &

# Try to make the link public so anyone can open it (needs the Codespace's gh login)
if [ -n "$CODESPACE_NAME" ]; then
  gh codespace ports visibility 5000:public -c "$CODESPACE_NAME" >/dev/null 2>&1 \
    && echo "Port 5000 set to public" \
    || echo "Set port 5000 to Public manually: Ports tab -> right-click 5000 -> Port Visibility -> Public"
  echo "CanteenQ link: https://${CODESPACE_NAME}-5000.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}"
fi
echo "Server log: $LOG"
