"""Local Home Lab preview. Run with --snapshot to export just the readings."""
import json
import sys
import time
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
import mimetypes
import psutil

ROOT = Path(__file__).resolve().parent
# Change the label and disk to monitor here. No usernames or network addresses
# are collected. Add extra machines by merging their snapshots into machines.
LABEL = "My computer"
DISK = ROOT.anchor
HOST = "127.0.0.1"
PORT = 8765

def collect():
    machine = dict(name=LABEL, cpu=psutil.cpu_percent(interval=0.25),
                   ram=psutil.virtual_memory().percent, disk=psutil.disk_usage(DISK).percent,
                   uptime=max(0, int(time.time()-psutil.boot_time())))
    # Temperature is optional. Only read known CPU sensor groups when available.
    try:
        sensors = getattr(psutil, 'sensors_temperatures', lambda: {})()
        for key in ('coretemp','k10temp','cpu_thermal'):
            if sensors.get(key):
                machine['temp'] = sensors[key][0].current
                break
    except (OSError, RuntimeError):
        pass
    return json.dumps(dict(capturedAt=datetime.now(timezone.utc).isoformat(),
                           machines=[machine]),allow_nan=False).encode()

# Explicit public site assets only. Never serve Python, snapshots, or a directory listing.
FILES = {'index.html','style.css','servers.js','site.js','announcements.js','reef.css','reef.js','lab.js',
         'Overwatch-BGSU-Stats.html','Minecraft Mod Pack -1.0.zip','cursors/local.js'}
for folder in ('images','icons','aquarium','2000sAds','Conan','cursors'):
    for path in (ROOT/folder).rglob('*'):
        if path.is_file() and path.suffix.lower() not in ('.cmd','.py','.ps1','.json','.env'):
            FILES.add(path.relative_to(ROOT).as_posix())

class Local(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get('Host') != f'{HOST}:{PORT}':
            return self.send_error(403)
        name = unquote(urlsplit(self.path).path).lstrip('/') or 'index.html'
        if name == 'metrics.json':
            data, mime = collect(), 'application/json'
        elif name in FILES and ROOT in (ROOT/name).resolve().parents:
            data = (ROOT/name).read_bytes()
            mime = mimetypes.guess_type(name)[0] or 'application/octet-stream'
        else:
            return self.send_error(404)
        self.send_response(200)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.end_headers()
        self.wfile.write(data)

if __name__ == '__main__':
    if '--snapshot' in sys.argv:
        # Write outside the site so this file cannot accidentally go into a deployment.
        target = Path.home()/'grantsco-snapshot.json'
        target.write_bytes(collect())
        print(target)
    else:
        with HTTPServer((HOST,PORT),Local) as server:
            print(f'Open http://{HOST}:{PORT}/#lab on this computer. Ctrl+C stops the preview.')
            server.serve_forever()
