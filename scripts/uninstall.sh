#!/usr/bin/env bash
set -euo pipefail
systemctl --user disable --now iron-man-desk.service
rm -f "$HOME/.config/systemd/user/iron-man-desk.service"
systemctl --user daemon-reload
rm -rf "$HOME/.local/share/iron-man-desk/venv"
echo 'Removed service and application. Settings preserved in ~/.local/state/iron-man-desk.'
