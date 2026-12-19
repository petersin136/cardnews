#!/bin/bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LABEL="com.cardnews.studio"
PLIST="$HOME/Library/LaunchAgents/${LABEL}.plist"
LOG_DIR="$ROOT/logs"
NODE_BIN="$(command -v node)"
NPM_BIN="$(command -v npm)"

mkdir -p "$LOG_DIR" "$HOME/Library/LaunchAgents"

# studio.localhost → 127.0.0.1 (이미 있으면 건너뜀)
if ! grep -q 'studio.localhost' /etc/hosts 2>/dev/null; then
  echo "hosts에 studio.localhost 추가 (관리자 암호 필요할 수 있음)"
  echo "127.0.0.1 studio.localhost" | sudo tee -a /etc/hosts >/dev/null
fi

cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${LABEL}</string>
  <key>WorkingDirectory</key>
  <string>${ROOT}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${NPM_BIN}</string>
    <string>run</string>
    <string>studio</string>
  </array>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <true/>
  <key>StandardOutPath</key>
  <string>${LOG_DIR}/studio.log</string>
  <key>StandardErrorPath</key>
  <string>${LOG_DIR}/studio.log</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key>
    <string>/usr/local/bin:/opt/homebrew/bin:${PATH}</string>
    <key>NODE</key>
    <string>${NODE_BIN}</string>
  </dict>
</dict>
</plist>
EOF

launchctl unload "$PLIST" 2>/dev/null || true
launchctl load "$PLIST"
echo "설치됨: $PLIST"
echo "로그: $LOG_DIR/studio.log"
echo "주소: http://127.0.0.1:4321  /  http://studio.localhost:4321"
