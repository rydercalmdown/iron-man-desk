#!/usr/bin/env bash
set -euo pipefail
if [[ $(id -u) == 0 ]]; then echo 'Run as your normal desktop user, not root.' >&2; exit 1; fi
source_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
app_dir="$HOME/.local/share/iron-man-desk"
state_dir="$HOME/.local/state/iron-man-desk"
command -v systemctl >/dev/null || { echo 'systemd is required.' >&2; exit 1; }
sudo apt-get update
sudo apt-get install -y python3-venv
mkdir -p "$app_dir" "$state_dir" "$HOME/.config/systemd/user"
python3 -m venv "$app_dir/venv"
"$app_dir/venv/bin/pip" install --disable-pip-version-check "$source_dir"
cat > "$HOME/.config/systemd/user/iron-man-desk.service" <<UNIT
[Unit]
Description=Iron Man Desk
After=network.target

[Service]
ExecStart="$app_dir/venv/bin/iron-man-desk" --host 0.0.0.0 --state-dir "$state_dir"
Restart=on-failure
RestartSec=3
NoNewPrivileges=yes
UMask=0077

[Install]
WantedBy=default.target
UNIT
sudo loginctl enable-linger "$(id -un)"
systemctl --user daemon-reload
systemctl --user enable iron-man-desk.service
systemctl --user restart iron-man-desk.service
for attempt in {1..30}; do
  if python3 -c 'import urllib.request; urllib.request.urlopen("http://127.0.0.1:8765/api/status", timeout=1)' 2>/dev/null; then
    echo "Settings: http://$(hostname).local:8765/settings"
    exit 0
  fi
  sleep 1
done
systemctl --user status iron-man-desk.service --no-pager
exit 1
