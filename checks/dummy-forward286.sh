#!/bin/bash
set -eu
# Dedicated virtual display only. Requires the Xorg dummy driver configuration.
grep -Eq 'Driver[[:space:]]+"dummy"' /etc/X11/xorg.conf || exit 1
export JARVIS_DUMMY=yes DISPLAY=127.0.0.1:92 XAUTHORITY=$(mktemp)
xauth add "$DISPLAY" . "$(mcookie)"
/usr/lib/xorg/Xorg :92 -auth "$XAUTHORITY" -noreset -nolisten local -nolisten unix -listen tcp -logfile "$XAUTHORITY.log" >/dev/null 2>&1 & pid=$!
trap 'kill "$pid" 2>/dev/null || true; rm -f "$XAUTHORITY" "$XAUTHORITY.log"' EXIT
sleep 1
kill -0 "$pid"
node checks/forward-proof286.cjs
