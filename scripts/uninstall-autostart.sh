#!/bin/bash
set -euo pipefail

LABEL="com.cardnews.studio"
PLIST="$HOME/Library/LaunchAgents/${LABEL}.plist"

if [[ -f "$PLIST" ]]; then
  launchctl unload "$PLIST" 2>/dev/null || true
  rm -f "$PLIST"
  echo "제거됨: $PLIST"
else
  echo "LaunchAgent 없음: $PLIST"
fi

echo "참고: /etc/hosts의 studio.localhost 항목은 수동으로 지우세요 (sudo)."
