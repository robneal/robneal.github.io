#!/usr/bin/env python3
"""
See the site on your computer, link previews included.

    python3 _tools/preview.py

The page tells other apps to fetch its share picture from www.robneal.me. A new
picture isn't there until the site is live, so a link to localhost shows the
wrong preview or none. This serves the site as it is, except that those
addresses point at this computer instead. Nothing on disk changes. It also lets
you skip around in the recording, which python3 -m http.server doesn't.

Only your own computer can open the link, so the preview has to be made there:
paste it into Messages on a Mac, where the sender's machine builds the preview.
"""
import http.server
import os
import re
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
		self.send_header('Accept-Ranges', 'bytes')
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

	def send_part(self):
		# Browsers ask for part of a file when you skip around in a recording.
		wanted = re.match(r'bytes=(\d+)-(\d*)$', self.headers.get('Range', ''))
		path = self.translate_path(self.path)
		if not wanted or not os.path.isfile(path):
			return False
		size = os.path.getsize(path)
		first = int(wanted[1])
		last = min(int(wanted[2] or size - 1), size - 1)
		if first > last:
			self.send_error(416)
			return True
		self.send_response(206)
		self.send_header('Content-Type', self.guess_type(path))
		self.send_header('Content-Range', 'bytes %d-%d/%d' % (first, last, size))
		self.send_header('Content-Length', str(last - first + 1))
		self.end_headers()
		with open(path, 'rb') as f:
			f.seek(first)
			self.wfile.write(f.read(last - first + 1))
		return True

	def send_error(self, code, message=None, explain=None):
		# The page for an address that doesn't exist, the way GitHub Pages sends it.
		if code != 404:
			return super().send_error(code, message, explain)
		with open(os.path.join(ROOT, '404.html'), 'rb') as f:
			body = f.read().replace(LIVE, HERE.encode())
		self.send_response(404)
		self.send_header('Content-Type', 'text/html; charset=utf-8')
		self.send_header('Content-Length', str(len(body)))
		self.end_headers()
		if self.command != 'HEAD':
			self.wfile.write(body)

	def do_GET(self):
		try:
			if not self.send_page(True) and not self.send_part():
				super().do_GET()
		except (BrokenPipeError, ConnectionResetError):
			pass # the browser changed its mind

	def do_HEAD(self):
		if not self.send_page(False):
			super().do_HEAD()


if __name__ == '__main__':
	print('Open ' + HERE)
	try:
		http.server.ThreadingHTTPServer(('127.0.0.1', PORT), Preview).serve_forever()
	except KeyboardInterrupt:
		pass
