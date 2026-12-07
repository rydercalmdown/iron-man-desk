"""Small single-device server, bound to loopback by default."""
import argparse
import json
import os
from pathlib import Path
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
from .config import DEFAULT, validate_config

WEB = Path(__file__).parent / "web"


class DeskServer(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, address, state_dir):
        super().__init__(address, partial(Handler, directory=str(WEB)))
        self.state_dir = Path(state_dir)
        self.state_dir.mkdir(parents=True, exist_ok=True, mode=0o700)
        self.state_lock = threading.Lock()


class Handler(SimpleHTTPRequestHandler):
    def log_request(self, code="-", size="-"):
        # Projector polling should not fill the Pi's journal.
        if isinstance(code, int) and code >= 400:
            super().log_request(code, size)

    def end_headers(self):
        self.send_header("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def json_response(self, status, value):
        body = json.dumps(value, allow_nan=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == "/api/config":
            with self.server.state_lock:
                try:
                    config = validate_config(json.loads((self.server.state_dir / "config.json").read_text()))
                except (OSError, ValueError):
                    config = DEFAULT
            return self.json_response(200, config)
        if path == "/settings":
            self.path = "/settings.html"
        if path == "/api/status":
            return self.json_response(200, {"version": "0.1.0", "camera": "not configured"})
        return super().do_GET()

    def do_PUT(self):
        if self.path != "/api/config":
            return self.json_response(404, {"error": "not found"})
        # Only our same-origin JSON frontend may persist state; no CORS support.
        origin = self.headers.get("Origin")
        if origin and origin != "http://" + self.headers.get("Host", ""):
            return self.json_response(403, {"error": "origin rejected"})
        if self.headers.get_content_type() != "application/json":
            return self.json_response(415, {"error": "application/json required"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 16384:
                raise ValueError("invalid body size")
            config = validate_config(json.loads(self.rfile.read(length)))
        except (ValueError, UnicodeError) as exc:
            return self.json_response(400, {"error": str(exc)})
        try:
            with self.server.state_lock:
                target = self.server.state_dir / "config.json"
                pending = target.with_suffix(".tmp")
                pending.write_text(json.dumps(config))
                pending.replace(target)
        except OSError:
            return self.json_response(500, {"error": "could not save settings"})
        self.json_response(200, {"saved": True})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--state-dir", default=str(Path(os.environ.get("XDG_STATE_HOME", Path.home() / ".local/state")) / "iron-man-desk"))
    args = parser.parse_args()
    server = DeskServer((args.host, args.port), args.state_dir)
    print(f"Iron Man Desk: http://{args.host}:{args.port}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
