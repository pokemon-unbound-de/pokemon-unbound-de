#!/usr/bin/env python3
"""Lokaler 3DS QR-Helfer fuer macOS und Linux (nur Heim-WLAN, kein Internet-Upload)."""
import http.server
import ipaddress
import json
import os
import re
import socket
import tempfile
import urllib.parse
from pathlib import Path

PORT = 18765
TEMP_CIA = Path(tempfile.gettempdir()) / "unbound_3ds_qr_current.cia"
STATE = {"name": "", "size": 0}


def lan_ip() -> str:
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("192.168.1.1", 80))
        return s.getsockname()[0]
    except OSError:
        return socket.gethostbyname(socket.gethostname())
    finally:
        s.close()


def safe_name(raw: str) -> str:
    base = os.path.basename(raw or "")
    return base if re.fullmatch(r"[A-Za-z0-9._-]+\.cia", base) else "Pokemon_Unbound_DE.cia"


class Handler(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def _cors(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, HEAD, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Connection", "close")

    def _json(self, status: int, obj: dict, head: bool = False) -> None:
        body = json.dumps(obj).encode("utf-8")
        self.send_response(status)
        self._cors()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if not head:
            self.wfile.write(body)

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self._cors()
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_POST(self) -> None:
        parsed = urllib.parse.urlsplit(self.path)
        if parsed.path != "/upload":
            self._json(404, {"ok": False, "error": "Unbekannter Pfad"})
            return
        ip = self.client_address[0]
        if not ipaddress.ip_address(ip).is_loopback:
            self._json(403, {"ok": False, "error": "Upload nur lokal erlaubt"})
            return
        cl = int(self.headers.get("Content-Length", "0") or "0")
        if cl <= 0 or cl > 67108864:
            self._json(400, {"ok": False, "error": "Ungueltige Dateigroesse"})
            return
        qs = urllib.parse.parse_qs(parsed.query)
        name = safe_name(qs.get("name", [""])[0])
        part = TEMP_CIA.with_suffix(".part")
        remaining = cl
        with part.open("wb") as f:
            while remaining > 0:
                chunk = self.rfile.read(min(65536, remaining))
                if not chunk:
                    raise ConnectionError("Upload abgebrochen")
                f.write(chunk)
                remaining -= len(chunk)
        part.replace(TEMP_CIA)
        STATE["name"] = name
        STATE["size"] = cl
        host_ip = lan_ip()
        url = f"http://{host_ip}:{PORT}/{name}"
        print(f"  Bereitgestellt: {name} ({cl / (1024*1024):.1f} MB) -> {url}", flush=True)
        self._json(200, {"ok": True, "ip": host_ip, "port": PORT, "file": name, "size": cl, "url": url})

    def _serve(self, head: bool) -> None:
        parsed = urllib.parse.urlsplit(self.path)
        if parsed.path == "/status":
            host_ip = lan_ip()
            url = f"http://{host_ip}:{PORT}/{STATE['name']}" if STATE["name"] and TEMP_CIA.is_file() else ""
            self._json(200, {"ok": True, "ip": host_ip, "port": PORT, "file": STATE["name"], "size": STATE["size"], "url": url}, head)
            return
        req_file = parsed.path.lstrip("/")
        if req_file and req_file == STATE["name"] and TEMP_CIA.is_file():
            total = TEMP_CIA.stat().st_size
            start, end, status = 0, total - 1, 200
            rng = self.headers.get("Range", "")
            m = re.fullmatch(r"bytes=(\d*)-(\d*)", rng.strip())
            if m:
                if m.group(1):
                    start = int(m.group(1))
                if m.group(2):
                    end = min(int(m.group(2)), total - 1)
                if start > end or start >= total:
                    self.send_response(416)
                    self._cors()
                    self.send_header("Content-Range", f"bytes */{total}")
                    self.end_headers()
                    return
                status = 206
            length = end - start + 1
            self.send_response(status)
            self._cors()
            self.send_header("Content-Type", "application/octet-stream")
            self.send_header("Content-Disposition", f'attachment; filename="{STATE["name"]}"')
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Length", str(length))
            if status == 206:
                self.send_header("Content-Range", f"bytes {start}-{end}/{total}")
            self.end_headers()
            if not head:
                with TEMP_CIA.open("rb") as f:
                    f.seek(start)
                    rem = length
                    while rem > 0:
                        chunk = f.read(min(65536, rem))
                        if not chunk:
                            break
                        self.wfile.write(chunk)
                        rem -= len(chunk)
            return
        self.send_response(404)
        self._cors()
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self) -> None:
        self._serve(False)

    def do_HEAD(self) -> None:
        self._serve(True)


def main() -> None:
    ip = lan_ip()
    print(f"\n  Pokemon Unbound DE - 3DS QR-Helfer laeuft auf http://{ip}:{PORT}/")
    print("  Lass dieses Fenster offen, waehrend du den QR-Code scannst. Beenden mit Strg+C.\n", flush=True)
    srv = http.server.ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        srv.server_close()
        if TEMP_CIA.exists():
            TEMP_CIA.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
