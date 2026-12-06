#!/usr/bin/env python3
"""Servidor local del juego. No necesita instalar nada."""
import argparse
import functools
import http.server
import pathlib
import threading
import webbrowser

parser = argparse.ArgumentParser(description='Escape del lab')
parser.add_argument('--port', type=int, default=8090)
parser.add_argument('--no-browser', action='store_true', help='No abrir el navegador')
parser.add_argument('--lan', action='store_true', help='Permitir entrar desde otros equipos de la red (por ejemplo, un móvil)')
args = parser.parse_args()

root = pathlib.Path(__file__).resolve().parent


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Sin caché: al editar un archivo basta con recargar la página.
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, *_):
        pass


host = '0.0.0.0' if args.lan else '127.0.0.1'
try:
    server = http.server.ThreadingHTTPServer((host, args.port), functools.partial(Handler, directory=str(root)))
except OSError as exc:
    parser.exit(1, f'No se pudo abrir el puerto {args.port}: {exc}\nPrueba con --port 8091.\n')

url = f'http://127.0.0.1:{args.port}'
print(f'\nESCAPE DEL LAB\n\nAbre {url}\nCtrl+C para cerrar.\n', flush=True)
if args.lan:
    print(f'Desde el móvil (misma wifi): http://<IP de este equipo>:{args.port}\n', flush=True)
if not args.no_browser:
    threading.Timer(0.5, lambda: webbrowser.open(url)).start()
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
finally:
    server.server_close()
