"""Reads a page of the site into a small tree, so the other tools can ask it questions."""
import glob
import html.parser
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://www.robneal.me/'
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}


class Node:
	def __init__(self, tag, attrs=(), parent=None):
		self.tag, self.attrs, self.parent, self.children = tag, {k: v or '' for k, v in attrs}, parent, []

	def __contains__(self, attr):
		return attr in self.attrs

	def get(self, attr, other=''):
		return self.attrs.get(attr, other)

	def classes(self):
		return self.get('class').split()

	def walk(self):
		for child in self.children:
			if isinstance(child, Node):
				yield child
				yield from child.walk()

	def all(self, tag=None, cls=None, **attrs):
		return [n for n in self.walk() if (tag is None or n.tag in tag.split())
			and (cls is None or cls in n.classes())
			and all(n.get(k.replace('_', '-'), None) == v for k, v in attrs.items())]

	def one(self, *args, **kwargs):
		found = self.all(*args, **kwargs)
		return found[0] if found else None

	def inside(self, *tags):
		node = self.parent
		while node:
			if node.tag in tags:
				return node
			node = node.parent
		return None

	def text(self, unseen=True):
		"""The words in it. unseen=False leaves out what only screen readers get."""
		out = []
		for child in self.children:
			if not isinstance(child, Node):
				out.append(child)
			elif child.tag not in ('script', 'style', 'svg') and (unseen or 'unseen' not in child.classes()):
				out.append(child.text(unseen))
				if child.tag in ('p', 'li', 'h1', 'h2', 'h3', 'dt', 'dd', 'div'):
					out.append(' ')
		return re.sub(r'\s+', ' ', ''.join(out)).strip()


class Reader(html.parser.HTMLParser):
	def __init__(self):
		super().__init__()
		self.root = self.here = Node('page')
		self.wrong = []

	def handle_starttag(self, tag, attrs):
		node = Node(tag, attrs, self.here)
		node.line = self.getpos()[0]
		self.here.children.append(node)
		if tag not in VOID:
			self.here = node

	def handle_startendtag(self, tag, attrs):
		self.handle_starttag(tag, attrs)
		if tag not in VOID:
			self.here = self.here.parent

	def handle_endtag(self, tag):
		if tag in VOID:
			return
		if self.here.tag != tag:
			self.wrong.append('line %d closes <%s> while <%s> is open' % (self.getpos()[0], tag, self.here.tag))
			node = self.here
			while node and node.tag != tag:
				node = node.parent
			if not node:
				return
			self.here = node
		self.here = self.here.parent

	def handle_data(self, data):
		self.here.children.append(data)


def source(name):
	with open(os.path.join(ROOT, name), encoding='utf-8') as f:
		return f.read()


def read(name):
	reader = Reader()
	reader.feed(source(name))
	reader.root.wrong = reader.wrong
	return reader.root


def pages():
	"""Every page people can visit. The 404 page isn't one of them."""
	found = [os.path.relpath(p, ROOT).replace(os.sep, '/') for p in glob.glob(ROOT + '/**/*.html', recursive=True)]
	return sorted(p for p in found if p != '404.html' and not re.search(r'(^|/)[_.]|node_modules', p))


def address(name):
	"""index.html is /, resume/index.html is /resume/ and resume.html is /resume.html"""
	return SITE + re.sub(r'(^|/)index\.html$', r'\1', name)
