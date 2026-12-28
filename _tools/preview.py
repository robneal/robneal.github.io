#!/usr/bin/env python3
"""
See the site on your computer, link previews included.

    python3 _tools/preview.py

The page tells other apps to fetch its share picture from www.robneal.me. A new
picture isn't there until the site is live, so a link to localhost shows the
wrong preview or none. This serves the site as it is, except that those
addresses point at this computer instead. Nothing on disk changes.

Only your own computer can open the link, so the preview has to be made there:
paste it into Messages on a Mac, where the sender's machine builds the preview.
"""
import http.server
import os
import sys

LIVE = b'https://www.robneal.me/'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
HERE = 'http://localhost:%d/' % PORT


class Preview(http.server.SimpleHTTPRequestHandler):
	def __init__(self, *args, **kwargs):
		super().__init__(*args, directory=ROOT, **kwargs)

	def end_headers(self):
		self.send_header('Cache-Control', 'no-store')
		super().end_headers()

	def page(self):
		path = self.translate_path(self.path)
		if os.path.isdir(path):
			path = os.path.join(path, 'index.html')
		if not path.endswith('.html') or not os.path.isfile(path):
			return None
		with open(path, 'rb') as f:
			return f.read().replace(LIVE, HERE.encode())

	def send_page(self, with_body):
		body = self.page()
		if body is None:
			return False
		self.send_response(200)
		self.send_header('Content-Type', 'text/html; charset=utf-8')
		self.send_header('Content-Length', str(len(body)))
		self.end_headers()
		if with_body:
			self.wfile.write(body)
		return True

	def do_GET(self):
		if not self.send_page(True):
			super().do_GET()

	def do_HEAD(self):
		if not self.send_page(False):
			super().do_HEAD()


if __name__ == '__main__':
	print('Open ' + HERE)
	try:
		http.server.ThreadingHTTPServer(('127.0.0.1', PORT), Preview).serve_forever()
	except KeyboardInterrupt:
		pass
