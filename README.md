# Iron Man Desk

A projected desk interface built for a Raspberry Pi, projector, and camera.

First version: configure a projected surface from another computer. Drag four corners or edges to adjust size, placement, and perspective. Changes appear live on the projector and survive restarts.

## Install

Raspberry Pi OS / Debian 12 or newer, Python 3.11+, systemd. Raspberry Pi 5 recommended. The backend works without a desktop; the projector needs a graphical session and browser.

```sh
sudo apt-get update
sudo apt-get install -y git
git clone https://github.com/rydercalmdown/iron-man-desk.git
cd iron-man-desk
./scripts/install.sh
```

The installer installs Python's venv package, creates an isolated application environment, and starts a user systemd service at boot using login lingering. It does not install or reconfigure a desktop.

- Settings: `http://<pi-hostname>.local:8765/settings`
- Projector: `http://127.0.0.1:8765/` in a fullscreen browser on the Pi.

Turn on the alignment grid. Drag corners or edges in Settings to match the physical surface. Turn the grid off when finished. The output is currently blank with the grid off; desk widgets come later. Corner handles also support arrow keys.

The mapping is a planar homography (four-corner keystone/perspective correction). It requires a flat desk and cannot correct a curved surface or projector lens distortion.

### Headless Pi

Configure alignment before adding a desktop. To view the output from a computer, open `http://<pi-hostname>.local:8765/` alongside Settings. To run the projector, install a desktop/browser using your OS's supported method, connect HDMI, and open the projector URL fullscreen. On Raspberry Pi OS with desktop and labwc, the [official kiosk guide](https://www.raspberrypi.com/tutorials/how-to-use-a-raspberry-pi-in-kiosk-mode/) covers launching Chromium at login.

## Development

No runtime Python dependencies, frontend framework, CDN, or build step.

```sh
python3 -m venv .venv
. .venv/bin/activate
pip install -e .
iron-man-desk
```

The development server binds to localhost. Use `--host 0.0.0.0` for access from your LAN. Default port: 8765. Override with `--port`.

```sh
PYTHONPATH=src python3 -m unittest discover -s tests
node --test tests/geometry.mjs
```

## Service

```sh
systemctl --user status iron-man-desk
journalctl --user -u iron-man-desk -f
# Update from this checkout:
git pull --ff-only
./scripts/install.sh
# Remove application; retain settings:
./scripts/uninstall.sh
```

Settings are stored outside the checkout in `~/.local/state/iron-man-desk/config.json`, written atomically. A custom `--state-dir` is supported. The API serves `GET /api/status`, `GET /api/config`, and `PUT /api/config`.

## Network and privacy

The installed service listens on the LAN without authentication. Any device that can reach port 8765 can view and change alignment. Use only on a trusted private network; do not port-forward it or expose it publicly. Cross-origin browser writes are rejected. Access remotely through an SSH tunnel instead of opening a public port.

No account, cloud service, telemetry, credentials, or camera uploads. Camera capture is not implemented yet. Never commit personal configuration, recordings, API keys, or network credentials. Local state and common secret file types are ignored by Git.

## Next

- Camera calibration: project dot patterns, detect camera correspondences, map camera coordinates to the corrected desk plane.
- Recognize and track physical objects placed on the desk.
- Desk widgets and interactions, then hand-based dragging.

These features are not implemented in this version. Calibration will need to be repeated when the projector or camera moves.

## License

MIT. Independent project; not affiliated with Marvel or MagicMirror.
